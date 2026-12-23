/**
 * HColorSet — resolves a single color token (a `#RRGGBB`/`#RGB`/`#RRGGBBAA`
 * hex form, or a named color from {@link ColorTrieNode}) to a canonical
 * SVG-ready hex string, mirroring `HColorSet#parseSimpleColor` and
 * `XColor#toSvg`.
 *
 * Ported subset: this module covers `parseSimpleColor` (the single-token
 * hex/name resolver every SVG fill/stroke/stop-color value ultimately
 * needs) plus the `"transparent"`/`"background"` collapse from the front
 * of `parseColor`. G2 N48 additionally ports the `#?light:dark[:transparent]`
 * conditional-color ternary ({@link resolveConditionalColor}, `HColorScheme
 * #getAppropriateColor` -- item 29, `plans/g2-class-svg/ledger.md` N48).
 * Still NOT ported here (out of scope, no fixture exercises it):
 *  - `"automatic"` (`HColorAutomagic`) -- a context-dependent color chosen
 *    at draw time from the current background, not a static hex value.
 *  - the top-level gradient-separator scan (`-`/`\`/`|`/`/`) -- already
 *    ported, independently, as `paint.ts#parseColor`/`isPlainColor`; a
 *    gradient's two color HALVES are each a single token, resolved via
 *    this module's {@link parseSimpleColor}.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/awt/XColor.java
 */

import { COLOR_REGEXP } from './ColorParser.js';
import { getColor, NAMES } from './ColorTrieNode.js';
import type { RgbTriple } from './ColorTrieNode.js';
import type { GradientPolicy, HColorGradient } from './HColorGradient.js';
import { HColors } from './HColors.js';
import { HColorAutomagic } from './HColorAutomagic.js';
import { HColorScheme } from './HColorScheme.js';
import type { HColorSimple } from './HColorSimple.js';
import { NoSuchColorException } from './NoSuchColorException.js';

/** Stand-in for `net.sourceforge.plantuml.klimt.awt.XColor` (RGBA, 8-bit channels). */
export interface ResolvedColor extends RgbTriple {
  /** 0-255, matching `XColor#getAlpha`; 255 = fully opaque. */
  readonly a: number;
}

function hexNibble(c: string): number {
  if (c >= '0' && c <= '9') return c.charCodeAt(0) - 48;
  if (c >= 'a' && c <= 'f') return c.charCodeAt(0) - 87;
  if (c >= 'A' && c <= 'F') return c.charCodeAt(0) - 55;
  return -1;
}

function parseHexByte(s: string, off: number): number {
  const hi = hexNibble(s.charAt(off));
  const lo = hexNibble(s.charAt(off + 1));
  return hi < 0 || lo < 0 ? -1 : (hi << 4) | lo;
}

/** 1-hex-digit form (`F` -> `#FFFFFF`). @see HColorSet#parseSimpleColor:127-133 */
function parseHex1(s: string): ResolvedColor | undefined {
  const d = hexNibble(s.charAt(0));
  if (d < 0) return undefined;
  const v = (d << 4) | d;
  return { r: v, g: v, b: v, a: 255 };
}

/** 3-hex-digit form (`RGB`). @see HColorSet#parseSimpleColor:134-143 */
function parseHex3(s: string): ResolvedColor | undefined {
  const r = hexNibble(s.charAt(0));
  const g = hexNibble(s.charAt(1));
  const b = hexNibble(s.charAt(2));
  if (r < 0 || g < 0 || b < 0) return undefined;
  return { r: (r << 4) | r, g: (g << 4) | g, b: (b << 4) | b, a: 255 };
}

/** 6-hex-digit form (`RRGGBB`). @see HColorSet#parseSimpleColor:144-147 */
function parseHex6(s: string): ResolvedColor | undefined {
  const r = parseHexByte(s, 0);
  const g = parseHexByte(s, 2);
  const b = parseHexByte(s, 4);
  if (r < 0 || g < 0 || b < 0) return undefined;
  return { r, g, b, a: 255 };
}

/** 8-hex-digit form (`RRGGBBAA`, full-opacity alpha compositing).
 * @see HColorSet#parseSimpleColor:148-156 */
function parseHex8(s: string): ResolvedColor | undefined {
  const r = parseHexByte(s, 0);
  const g = parseHexByte(s, 2);
  const b = parseHexByte(s, 4);
  const a = parseHexByte(s, 6);
  if (r < 0 || g < 0 || b < 0 || a < 0) return undefined;
  return { r, g, b, a };
}

const HEX_PARSERS_BY_LENGTH: ReadonlyMap<number, (s: string) => ResolvedColor | undefined> = new Map([
  [1, parseHex1],
  [3, parseHex3],
  [6, parseHex6],
  [8, parseHex8],
]);

/**
 * `HColors.none()`/`HColors.transparent()` -- the ONE `XColor(0, 0, 0, 0)`
 * singleton both static factories return (`HColors.java:129-135`: `none()`
 * literally returns the SAME `TRANSPARENT` field `transparent()` does).
 */
const TRANSPARENT: ResolvedColor = { r: 0, g: 0, b: 0, a: 0 };

/**
 * `HColorSet#parseSimpleColor`: strip an optional leading `#`, try the hex
 * forms by exact length (1/3/6/8 digits), then fall back to the named-color
 * table -- for ANY length, including 1/3/6/8 when the hex parse itself
 * fails (e.g. `"red"` is 3 characters but not valid hex; upstream's
 * if/else-if chain only returns early on a SUCCESSFUL hex parse, so it
 * still falls through to `ColorTrieNode.INSTANCE.getColor(s)` afterward --
 * java:122-157). `undefined` where upstream returns `null`.
 *
 * No `"transparent"`/`"background"` keyword handling here -- upstream's
 * PRIVATE `parseSimpleColor(String s)` (java:122-157) has none either, and
 * `ColorTrieNode` has no `"transparent"` entry, so
 * `HColorSet#parseSimpleColor("transparent")` is `null` upstream too. That
 * keyword collapse belongs one level up, in {@link parseColor} (mirroring
 * the PUBLIC `parseColor(String s)`, java:78-92) -- seeing it here was a
 * structural mismatch (T3h follow-up): `parseColor` also calls this
 * function on each half of a `-`/`\`/`|`/`/`-separated gradient or a `#?`
 * scheme (java:95-117), so a keyword check here would have made
 * `"transparent-red"` parse as a two-stop gradient where the jar returns
 * `null` for the whole token.
 */
export function parseSimpleColor(sIn: string): ResolvedColor | undefined {
  const s = sIn.startsWith('#') ? sIn.slice(1) : sIn;
  const hexResult = HEX_PARSERS_BY_LENGTH.get(s.length)?.(s);
  if (hexResult !== undefined) return hexResult;
  const named = getColor(s);
  return named === undefined ? undefined : { ...named, a: 255 };
}

/**
 * `HColorSet#parseColor` -- ported HEAD ONLY (`HColorSet.java:78-92`):
 * strip a leading `#` unconditionally, collapse the `"transparent"`/
 * `"background"` keywords (case-insensitive) to {@link TRANSPARENT}
 * (`HColors.none()`, java:82-83), otherwise delegate to
 * {@link parseSimpleColor} (java:91-93, `HColors.simple(result)` --
 * this port has no `HColor` wrapper, so the plain `ResolvedColor` IS the
 * return value, matching every other klimt seam). NOT ported: the
 * `"automatic"` `HColorAutomagic` branch (java:85-86 -- out of scope, no
 * fixture exercises it, same as this module's header doc already notes)
 * and its immediately-following SECOND `"transparent"` check (java:88-89,
 * dead code upstream -- unreachable, since java:82-83 above it already
 * returns for that exact condition first), the `#?light:dark[:transparent]`
 * scheme grammar (java:95-107, already
 * ported separately as {@link parseConditionalColor}/
 * {@link resolveConditionalColor}), and the gradient-separator scan
 * (java:109-117, already ported separately as `paint.ts#parseColor`/
 * `isPlainColor`) -- see this module's own header doc comment for why
 * those three are out of scope for this file.
 *
 * `emoji/ColorResolver.java#getTrueColor` reaches this exact function via
 * `HColorSet.instance().getColorOrWhite(code)` -> `parseColor(s)`
 * (java:60-64,71), so `ColorResolver.ts`'s and `svg-nanoparser-shapes.ts`'s
 * own `getColorOrWhite` helpers call this, not {@link parseSimpleColor}
 * directly, to resolve `fill="transparent"`/`stroke="transparent"` the
 * same way.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java:78-92
 */
export function parseColor(sIn: string): ResolvedColor | undefined {
  const s = sIn.startsWith('#') ? sIn.slice(1) : sIn;
  const lower = s.toLowerCase();
  if (lower === 'transparent' || lower === 'background') return TRANSPARENT;
  return parseSimpleColor(s);
}

/**
 * `XColor#toSvg()`: the canonical SVG hex serialization -- `#RRGGBB`
 * uppercase when fully opaque, `#00000000` for full transparency (alpha 0,
 * collapsing red/green/blue to avoid a meaningless-but-distinct id per
 * fully-transparent color), else `#RRGGBBAA` uppercase (alpha LAST, unlike
 * `HColorSimple#asString`'s `#AARRGGBB` -- a different upstream method for
 * a different purpose, ported separately in `tim/builtin/color-utils.ts`).
 */
export function toSvgHex(c: ResolvedColor): string {
  if (c.a === 0) return '#00000000';
  const hex2 = (n: number): string => n.toString(16).padStart(2, '0').toUpperCase();
  if (c.a === 255) return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
  return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${hex2(c.a)}`;
}

/**
 * Resolve one raw color token to its canonical SVG-ready hex string --
 * the single choke point every fill/stroke/stop-color/background value in
 * this port's SVG-emission layer runs through (`paint.ts#paintToSvg`,
 * `svg-graphics-core.ts`'s `fixColor`/`createSvgGradient`/`setupBackcolor`).
 *
 * Mirrors `HColor#toSvg`'s own two-step shape: {@link parseColor} (the
 * `"transparent"`/`"background"` keyword collapse, `HColorSet.java:82-83`,
 * happens BEFORE hex/name resolution there) then {@link toSvgHex}. A token
 * that resolves to neither -- not a recognized keyword, not valid hex, not
 * a registered name -- is returned UNCHANGED rather than falling back to a
 * default color: unlike upstream (whose `getColorOrWhite`/`getColorOrNull`
 * run at the SkinParam/ColorParser parse boundary, well before an `HColor`
 * reaches `SvgGraphics`), this port defers color resolution to the final
 * SVG-emission layer (`paint.ts`'s own "stored verbatim, interpreted late"
 * design), so a WHITE fallback HERE would risk clobbering any
 * not-yet-audited non-color string (a `url(#id)` gradient reference, an
 * `HColorSimple`-adjacent literal) with no way to distinguish "truly
 * unresolvable" from "not actually meant to be resolved at this layer" --
 * see `plans/g1c-hcolorset/decision-journal.md`.
 */
export function resolveColorToSvgHex(raw: string): string {
  const parsed = parseColor(raw);
  if (parsed !== undefined) return toSvgHex(parsed);
  // `HColor#toSvg` on an `HColorGradient` is `toColor(mapper).toSvg()` (`HColor.java:74-79`), and its `toColor` is
  // `color1.toColor(mapper)` (`HColorGradient.java:103-105`): a token that splits as a gradient prints its first colour.
  const gradient = splitGradientToken(raw);
  return gradient === undefined ? raw : resolveColorToSvgHex(gradient.first);
}

/** The two colours and the separator of a gradient token. */
export interface GradientToken {
  readonly first: string;
  readonly second: string;
  readonly separator: GradientPolicy;
}

const GRADIENT_SEPARATORS: ReadonlySet<string> = new Set(['-', '\\', '|', '/']);

/**
 * `HColorSet#parseColor`'s gradient scan (`HColorSet.java:109-116`): the first separator with a simple colour on both
 * sides, in position order. `undefined` for any other token.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java:109-116
 */
export function splitGradientToken(s: string): GradientToken | undefined {
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (!GRADIENT_SEPARATORS.has(c)) continue;
    const first = s.slice(0, i);
    const second = s.slice(i + 1);
    if (
      first !== '' &&
      second !== '' &&
      parseSimpleColor(first) !== undefined &&
      parseSimpleColor(second) !== undefined
    )
      return { first, second, separator: c as GradientPolicy };
  }
  return undefined;
}

/**
 * `#?colorLight:colorDark[:colorTransparent]` -- `HColorScheme`'s
 * conditional-ternary color grammar (G2 N48, item 29). `undefined` for any
 * token that is not `#?`-shaped, so callers can use this as a cheap "is
 * this a conditional spec at all" probe before falling back to their own
 * plain-color resolution.
 * @see ~/git/plantuml/.../klimt/color/HColorScheme.java (the 2/3-arg
 *   constructor this ternary's grammar maps onto)
 */
export interface ConditionalColorSpec {
  readonly light: string;
  readonly dark: string;
  readonly transparent?: string;
}

export function parseConditionalColor(raw: string): ConditionalColorSpec | undefined {
  if (!raw.startsWith('#?')) return undefined;
  const parts = raw.slice(2).split(':');
  if (parts.length < 2 || parts.length > 3) return undefined;
  const [light, dark, transparent] = parts;
  if (light === undefined || light === '' || dark === undefined || dark === '') return undefined;
  return transparent !== undefined && transparent !== '' ? { light, dark, transparent } : { light, dark };
}

/**
 * `value`, with each half of a `?light:dark:transparent` spec that is no colour replaced by white. Upstream accepts the
 * spec on its third colour alone (`HColorSet.java:104-106`) and holds a null colour for such a half, so its text never
 * reaches a drawing; this port stores the token, and its text would. Any other token is returned as it is.
 */
export function withParsableHalves(value: string): string {
  const spec = value.startsWith('#') ? value.slice(1) : value;
  if (!spec.startsWith('?')) return value;
  const halves = spec.slice(1).split(':');
  if (halves.every((half) => parseSimpleColor(half) !== undefined)) return value;
  const mark = value.slice(0, value.indexOf('?') + 1);
  return mark + halves.map((half) => (parseSimpleColor(half) === undefined ? WHITE_COLOR_TOKEN : half)).join(':');
}

/**
 * YIQ grayscale darkness test, matching `tim/builtin/color-utils.ts#isDark`'s
 * own formula exactly (`HColorSimple#isDark` -- both port the SAME upstream
 * method, kept as two small local copies rather than a shared import across
 * the `core/tim/` <-> `core/klimt/` module boundary, mirroring this file's
 * OWN "no cross-boundary dependency for a 2-line pure function" precedent
 * elsewhere in this codebase).
 */
function isDarkResolved(c: ResolvedColor): boolean {
  return Math.trunc((c.r * 299 + c.g * 587 + c.b * 114) / 1000) < 128;
}

/**
 * `HColorScheme#getAppropriateColor(HColor back)`, `back` given as an
 * already-SVG-resolved hex string (`resolveColorToSvgHex`'s own output
 * shape: `#RRGGBB`/`#RRGGBBAA`/`#00000000`, or the literal `"transparent"`
 * keyword). `#00000000` (full alpha-transparent) and the literal
 * `"transparent"` string are the SAME "isTransparent" case upstream's own
 * `HColor#isTransparent` collapses them to.
 *
 * The no-3rd-color transparent branch (`colorLight.withDark(colorDark)`,
 * upstream `HColorScheme.java:55`) defers to whatever ACTUALLY paints the
 * text -- jar-verified (`lelabe-72-zate295`/`vekime-22-buru589`, a
 * `document { BackGroundColor transparent }` diagram with `!assume
 * transparent dark`/`light` respectively) that this further resolution
 * lands on `colorLight` in BOTH directions: `!assume transparent dark/light`
 * is a confirmed, deliberate jar no-op for this path (`CommandAssumeTransparent
 * .java`, already jar-verified N47) -- there is no OTHER ambient surface
 * this port's compute-then-emit renderers could plausibly thread in, so
 * `colorLight` is the correct terminal value here, not a partial
 * approximation.
 *
 * Returns `undefined` when `raw` is not a `#?`-shaped conditional spec at
 * all (mirrors {@link parseConditionalColor}'s own passthrough contract).
 */
export function resolveConditionalColor(raw: string, localBackgroundHex: string): string | undefined {
  const spec = parseConditionalColor(raw);
  if (spec === undefined) return undefined;

  const isTransparent = localBackgroundHex.toLowerCase() === 'transparent' || localBackgroundHex === '#00000000';
  if (isTransparent) return resolveColorToSvgHex(spec.transparent ?? spec.light);

  const bg = parseSimpleColor(localBackgroundHex);
  const dark = bg !== undefined && isDarkResolved(bg);
  return resolveColorToSvgHex(dark ? spec.dark : spec.light);
}

/** The gradient policy characters `HColorSet#parseColor` scans for (HColorSet.java:111). */
const GRADIENT_POLICIES = new Set(['-', '\\', '|', '/']);

/**
 * The `?light:dark[:transparent]` branch of `HColorSet#parseColor` (java:93-104). A 2-part spec with an unparsable half
 * reads `colors[2]`: upstream's `ArrayIndexOutOfBoundsException`, kept. `undefined` falls through to the gradient scan.
 */
function parseScheme(s: string): HColorScheme | undefined {
  const colors = s.substring(1).split(':');
  if (colors.length !== 2 && colors.length !== 3) return undefined;
  const col0 = parseSimpleColor(colors[0] as string);
  const col1 = parseSimpleColor(colors[1] as string);
  if (colors.length === 2 && col0 !== undefined && col1 !== undefined) return new HColorScheme(s.substring(1));
  if (colors.length === 2) throw new Error('ArrayIndexOutOfBoundsException: Index 2 out of bounds for length 2');
  return parseSimpleColor(colors[2] as string) === undefined ? undefined : new HColorScheme(s.substring(1));
}

/**
 * The gradient scan of `HColorSet#parseColor`: the first separator, in
 * position order, whose two halves both parse as simple colours.
 * @see HColorSet.java:109-117
 */
function parseGradient(s: string): HColorGradient | undefined {
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (!GRADIENT_POLICIES.has(c)) continue;
    const col0 = parseSimpleColor(s.substring(0, i));
    const col1 = parseSimpleColor(s.substring(i + 1));
    if (col0 !== undefined && col1 !== undefined)
      return HColors.gradient(HColors.simple(col0), HColors.simple(col1), c as GradientPolicy);
  }
  return undefined;
}

/** What `HColorSet#parseColor` returns (`HColor` subclasses). */
export type ParsedColor = HColorSimple | HColorGradient | HColorAutomagic | HColorScheme;

/**
 * HColorSet — the colour-name/hex resolver as upstream's singleton class,
 * layered over this module's {@link parseSimpleColor} (the private
 * `HColorSet#parseSimpleColor`, java:122-157). Resolves to
 * {@link HColorSimple}, or {@link HColorGradient} for a `c1<policy>c2`
 * token (java:109-117), `HColorAutomagic` for `automatic`, `HColorScheme` for `?light:dark`. Stateless.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java:43-120
 */
/**
 * What an unknown bare colour paints. No library forces this: where the jar raises
 * `NoSuchColorException` and draws an error page, we draw the diagram, and a neutral
 * grey says "unresolved" where a raw invalid `fill` would read as black (maintainer
 * ruling 2026-11-04, DIVERGENCES.md "We draw where the jar errors").
 */
export const UNKNOWN_COLOR_NEUTRAL = '#D3D3D3';

/**
 * `HColorSet#getColor`'s throw (`HColorSet.java:69-76`), as the neutral instead:
 * `token` itself when the jar would accept it, else {@link UNKNOWN_COLOR_NEUTRAL}.
 * Only for a site where the jar calls `getColor`, never `getColorOrNull`, because
 * there the jar draws and the port mirrors it.
 */
export function colorOrNeutral(token: string): string {
  return HColorSet.instance().getColorOrNull(token) === undefined ? UNKNOWN_COLOR_NEUTRAL : token;
}

/** `COLOR_REGEXP` anchored: a capture that is one bare colour (`ColorParser.java:43`). */
const BARE_COLOR = new RegExp(`^(?:${COLOR_REGEXP})$`);

/**
 * Whether `HColorSet#getColor` would throw on a whole `ColorParser.exp1()` capture that cannot be a bare colour
 * (decisions D2, issue #190): `getColorOrNull` finds no colour (`HColorSet.java:69-76`) AND `s` is not
 * `COLOR_REGEXP` anchored (`ColorParser.java:43`). An unresolvable capture that IS bare (`#zzblue`) answers `false`:
 * the 2026-11-04 neutral ruling draws it ({@link colorOrNeutral}). What answers `true` are the `PART2` shapes
 * (`#line:red`, `#pink;line:blue`, `#line.dashed`), which `CommandCreateEntityObject.java:145-147` and
 * `CommandCreateJson.java:223-225` hand to `getColor` whole, so the jar refuses them with `No such color`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java:69-76
 */
export function refusesAsBareColor(s: string): boolean {
  return HColorSet.instance().getColorOrNull(s) === undefined && !BARE_COLOR.test(s);
}

/** `HColors.WHITE` (`HColors.java:85`, `getColorOrWhite("#FFFFFF")`), as the stored colour token it resolves from. */
export const WHITE_COLOR_TOKEN = '#FFFFFF';

/**
 * `HColorSet#getColorOrWhite` (`HColorSet.java:58-63`) for a site that stores the token and resolves it at emission:
 * `token` itself when `parseColor` accepts it (so a resolvable token keeps its representation), else
 * {@link WHITE_COLOR_TOKEN}.
 */
export function colorOrWhite(token: string): string {
  return HColorSet.instance().getColorOrNull(token) === undefined ? WHITE_COLOR_TOKEN : withParsableHalves(token);
}

/** `ValueImpl.asColor`'s two keywords (`ValueImpl.java:94-98`), read before `getColorOrWhite`. */
const STYLE_TRANSPARENT_VALUES: ReadonlySet<string> = new Set(['none', 'transparent']);

/**
 * `ValueImpl#asColor` (`ValueImpl.java:92-108`) for a site that stores a `<style>` value and resolves it at emission:
 * `none` and `transparent` stay as written (both are `HColors.transparent()` there), anything else is
 * {@link colorOrWhite}. A `value2` (dark) half never reaches a stored token: callers read `asString()`, `value1`.
 */
export function asColorToken(value1: string): string {
  return STYLE_TRANSPARENT_VALUES.has(value1.toLowerCase()) ? value1 : colorOrWhite(value1);
}

export class HColorSet {
  /** @see HColorSet.java:45 */
  private static readonly singleton = new HColorSet();

  /** @see HColorSet.java:47-49 */
  static instance(): HColorSet {
    return HColorSet.singleton;
  }

  /** @see HColorSet.java:55-56 */
  private constructor() {}

  /**
   * Upstream returns an unmodifiable view of `ColorTrieNode.NAMES`, a
   * `TreeSet<String>` (ColorTrieNode.java:50): sorted by `String.compareTo`
   * (UTF-16 code units, case-sensitive) and deduplicated. The port's
   * `NAMES` keeps registration order, so sort here.
   *
   * @see HColorSet.java:51-53
   */
  names(): string[] {
    return [...new Set(NAMES)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }

  /** `parseColor(s)`, else `HColors.WHITE`. @see HColorSet.java:58-63 */
  getColorOrWhite(s: string): ParsedColor {
    return this.parseColor(s) ?? HColors.WHITE;
  }

  /** `undefined` where upstream returns `null`. @see HColorSet.java:65-67 */
  getColorOrNull(s: string): ParsedColor | undefined {
    return this.parseColor(s);
  }

  /** @see HColorSet.java:69-76 */
  getColor(s: string): ParsedColor {
    const result = this.parseColor(s);
    if (result === undefined) throw new NoSuchColorException();
    return result;
  }

  /**
   * Upstream's second `equalsIgnoreCase("transparent")` test (java:84-85)
   * is unreachable after the first (java:78-79) and is not repeated.
   *
   * @see HColorSet.java:78-120
   */
  private parseColor(sIn: string): ParsedColor | undefined {
    const s = sIn.startsWith('#') ? sIn.substring(1) : sIn;
    const lower = s.toLowerCase();
    if (lower === 'transparent' || lower === 'background') return HColors.none();
    if (lower === 'automatic') return new HColorAutomagic();

    const result = parseSimpleColor(s);
    if (result !== undefined) return HColors.simple(result);

    if (s.startsWith('?')) {
      const scheme = parseScheme(s);
      if (scheme !== undefined) return scheme;
    }
    return parseGradient(s);
  }
}
