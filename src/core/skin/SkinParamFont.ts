/**
 * The font a legacy `FontParam` is given by `skinparam` lines (`FontConfiguration.create(skinParam, param, stereotype)`):
 * `<param>fontsize<<label>>`, then `<param>fontsize`, then `defaultfontsize`, and the same for the name, the style and
 * the colour. No `<style>` rule is read. A value no line names is absent, and the caller takes the `FontParam`'s own
 * default.
 *
 * {@link fontOf} and {@link fontColorOf} are `SkinParam#getFont` and `#getFontHtmlColor`, which take it.
 *
 * Upstream: `skin/SkinParam.java:461-575` (`getFontSize`, `getFontFamily`, `getFontHtmlColor`, `getFontFace`,
 * `getFont`), `klimt/font/FontConfiguration.java#create`, `klimt/font/FontParam.java`.
 */
import { FontParam, type FontParams } from '../abel/ISkinParam.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../url/Url.js';
import { colorOrWhite, HColorSet, resolveColorToSvgHex } from '../klimt/color/HColorSet.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { ARROW_LABEL_FONT_SIZE } from '../klimt/font/FontParam.js';
import { UFontFace, type UFont } from '../klimt/font/UFont.js';
import { UFontFactory } from '../klimt/font/UFontFactory.js';
import { FontStyle, type FontConfiguration, type FontFace } from '../klimt/shape/UText.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../stereo/StereotypeDecoration.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import type { StyleBuilder } from '../style/StyleBuilder.js';
import { StyleQueries } from '../style/StyleQueries.js';
import { javaParseInt } from '../style/ValueImpl.js';

/** What the lookup reads of a skin param. */
interface ValueSource {
  getValue(key: string): string | null;
}

export interface SkinParamFont {
  readonly size?: number;
  readonly family?: string;
  /** The raw colour value; {@link skinParamColorHex} resolves it. */
  readonly color?: string;
  readonly styles?: ReadonlySet<FontStyle>;
}

/** `getIHtmlColorSet().getColorOrWhite(value)` as SVG hex: a name no colour has is white (`HColorSet.java:58-63`). */
export function skinParamColorHex(value: string): string {
  return resolveColorToSvgHex(colorOrWhite(value));
}

const DIGITS_RE = /^\d+$/;

function stylesOf(value: string): ReadonlySet<FontStyle> {
  const lower = value.toLowerCase();
  const styles = new Set<FontStyle>();
  if (lower.includes('bold')) styles.add(FontStyle.BOLD);
  if (lower.includes('italic')) styles.add(FontStyle.ITALIC);
  return styles;
}

type TierReader = (suffix: string, accept?: (value: string) => boolean, withDefault?: boolean) => string | undefined;

/** Reads one suffix through each tier in order; `accept` is the size's own `isDigits`. */
function tierReader(skinParam: ValueSource, names: readonly string[], stereotype: Stereotype | undefined): TierReader {
  const label = stereotype === undefined ? undefined : String(stereotype.getLabel(GUILLEMET_DOUBLE_COMPARATOR) ?? null);
  const firstOf = (suffix: string): string | null =>
    names.map((name) => skinParam.getValue(`${name}${suffix}`)).find((value) => value !== null) ?? null;
  return (suffix, accept = () => true, withDefault = true) => {
    const tiers = [firstOf(suffix), withDefault ? skinParam.getValue(`default${suffix}`) : null];
    if (label !== undefined) tiers.unshift(firstOf(`${suffix}${label}`));
    return tiers.find((value) => value !== null && accept(value)) ?? undefined;
  };
}

/**
 * Each tier takes the first of `params` that has a value (`getFirstValueNonNullWithSuffix`, SkinParam.java:527-535), so
 * a size that is not digits falls to the next tier, not to the next param (`:461-478`).
 * @param params the `FontParam`'s name, as `getValue` cleans it: `PACKAGE_STEREOTYPE` is `packagestereotype`.
 */
export function skinParamFont(
  skinParam: ValueSource,
  params: string | readonly string[],
  stereotype: Stereotype | undefined,
): SkinParamFont {
  const names = typeof params === 'string' ? [params] : params;
  const first = tierReader(skinParam, names, stereotype);
  const size = first('fontsize', (value) => DIGITS_RE.test(value));
  // `if (param[0] != FontParam.CIRCLED_CHARACTER) value = getValue("defaultfontname")` (SkinParam.java:494-495).
  const family = first('fontname', undefined, names[0] !== FontParam.CIRCLED_CHARACTER);
  return {
    ...(size === undefined ? {} : { size: javaParseInt(size) }),
    ...(family === undefined ? {} : { family: eventuallyRemoveStartingAndEndingDoubleQuote(family) }),
    ...colorAndStyles(first('fontcolor'), first('fontstyle')),
  };
}

function colorAndStyles(color: string | undefined, style: string | undefined): Pick<SkinParamFont, 'color' | 'styles'> {
  return {
    ...(color === undefined ? {} : { color }),
    ...(style === undefined ? {} : { styles: stylesOf(style) }),
  };
}

/** `FontParam.ARROW`'s family and colour when no line names one. @see FontParam.java:46-47, 56, 155-157 */
const ARROW_FAMILY = 'sans-serif';
const ARROW_COLOR = '#000000';

/**
 * `FontConfiguration.create(skinParam, FontParam.ARROW, null)`: the arrow font of the `skinparam` lines alone, with no
 * `<style>` rule.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/font/FontConfiguration.java:202-206
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:325-331, 1077-1081
 */
export function arrowFontConfiguration(skinParam: ValueSource): FontConfiguration {
  const own = skinParamFont(skinParam, 'arrow', undefined);
  const hyperlink = skinParam.getValue('hyperlinkcolor');
  return {
    family: own.family ?? ARROW_FAMILY,
    size: own.size ?? ARROW_LABEL_FONT_SIZE,
    color: skinParamColorHex(own.color ?? ARROW_COLOR),
    styles: own.styles ?? new Set(),
    ...(hyperlink === null ? {} : { hyperlinkColor: skinParamColorHex(hyperlink) }),
    ...(skinParam.getValue('hyperlinkunderline')?.toLowerCase() === 'false' ? { hyperlinkUnderlineStroke: null } : {}),
  };
}

/** `FontParamConstant`. @see FontParam.java:46-47 */
const DEFAULT_FAMILY = 'SansSerif';
const DEFAULT_COLOR = 'black';

/** `getDefaultSize` of the `FontParam` values the port has. @see FontParam.java:51, 57, 69-70, 101, 134-141, 159-167 */
const DEFAULT_SIZE: Readonly<Record<FontParam, number>> = {
  TIMING: 12,
  PACKAGE: 14,
  PACKAGE_STEREOTYPE: 14,
  STATE: 14,
  DESIGNED_DOMAIN: 12,
  DESIGNED_DOMAIN_STEREOTYPE: 12,
  MACHINE: 12,
  MACHINE_STEREOTYPE: 12,
  REQUIREMENT_STEREOTYPE: 12,
  CIRCLED_CHARACTER: 17,
};

/** Each value's declared `defaultFace`. @see FontParam.java:51, 69-70, 101, 134-141 */
const DEFAULT_FACE: Readonly<Record<FontParam, FontFace>> = {
  TIMING: UFontFace.normal(),
  PACKAGE: UFontFace.normal(),
  PACKAGE_STEREOTYPE: UFontFace.italic(),
  STATE: UFontFace.normal(),
  DESIGNED_DOMAIN: UFontFace.normal(),
  DESIGNED_DOMAIN_STEREOTYPE: UFontFace.italic(),
  MACHINE: UFontFace.normal(),
  MACHINE_STEREOTYPE: UFontFace.italic(),
  REQUIREMENT_STEREOTYPE: UFontFace.italic(),
  CIRCLED_CHARACTER: UFontFace.bold(),
};

/** The values declared with a family of their own. @see FontParam.java:57 */
const DEFAULT_FAMILY_OF: Partial<Record<FontParam, string>> = { CIRCLED_CHARACTER: 'Monospaced' };

/** The declared face, but `PACKAGE`, and any title but `STATE`'s, is bold. @see FontParam.java:169-177 */
function defaultFontFace(param: FontParam, inPackageTitle: boolean): FontFace {
  if (param === FontParam.STATE) return DEFAULT_FACE[param];
  return inPackageTitle || param === FontParam.PACKAGE ? UFontFace.bold() : DEFAULT_FACE[param];
}

/** The face of a `fontstyle` value. @see SkinParam.java:552-562 */
function faceOf(styles: ReadonlySet<FontStyle>): FontFace {
  if (styles.has(FontStyle.BOLD)) return styles.has(FontStyle.ITALIC) ? UFontFace.boldItalic() : UFontFace.bold();
  return styles.has(FontStyle.ITALIC) ? UFontFace.italic() : UFontFace.normal();
}

/** `getFont`: what the lines name, else the defaults of the first of `params`. @see SkinParam.java:565-574 */
export function fontOf(
  skinParam: ValueSource,
  stereotype: Stereotype | undefined,
  inPackageTitle: boolean,
  params: FontParams,
): UFont {
  const own = skinParamFont(skinParam, params, stereotype);
  const face = own.styles === undefined ? defaultFontFace(params[0], inPackageTitle) : faceOf(own.styles);
  const family = own.family ?? DEFAULT_FAMILY_OF[params[0]] ?? DEFAULT_FAMILY;
  return UFontFactory.build(family, face, own.size ?? DEFAULT_SIZE[params[0]]);
}

/** `getFontSize(stereotype, param)`. @see SkinParam.java:461-478 */
export function fontSizeOf(skinParam: ValueSource, stereotype: Stereotype | undefined, params: FontParams): number {
  return skinParamFont(skinParam, params, stereotype).size ?? DEFAULT_SIZE[params[0]];
}

// Code review: fontColorOf resolves size too, so an over-int fontsize throws from a colour-only read. Revisit if a
// caller reads a FontParam colour without its font.
/** `getFontHtmlColor`'s value, before `getColorOrWhite`. @see SkinParam.java:503-525 */
export function fontColorOf(skinParam: ValueSource, stereotype: Stereotype | undefined, params: FontParams): string {
  return skinParamFont(skinParam, params, stereotype).color ?? DEFAULT_COLOR;
}

/** The root style's font, the base configuration the shared `AtomOps` resolves inline sprites against. */
export function rootFont(styleBuilder: StyleBuilder): FontConfiguration {
  const root = styleBuilder.getMergedStyle(StyleQueries.ROOT);
  if (root === undefined) throw new Error('SkinParam: the style builder has no root style');
  return bridgeFontConfiguration(root.getFontConfiguration(HColorSet.instance()));
}
