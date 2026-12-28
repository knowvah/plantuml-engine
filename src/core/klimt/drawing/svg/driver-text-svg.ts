/**
 * driver-text-svg.ts — the `UText` → SVG `<text>` driver.
 *
 * Upstream: klimt/drawing/svg/DriverTextSvg.java (~185 ln). Ported: the
 * leading-space-to-x-offset shift, whitespace-only → NBSP substitution,
 * final `String#trim` trim, the BOLD/ITALIC → `font-weight`/
 * `font-style` mapping, the UNDERLINE/STRIKE/WAVE → `text-decoration`
 * accumulation, and the `<text>` emission call itself.
 *
 * `StringBounder` seam (this task's own finding, reported): upstream's
 * constructor takes a real `StringBounder` (AWT-backed text-measurement
 * engine) — a whole subsystem, not part of any batch-1/2/3 write-set
 * (see `UText.ts`'s own deferred-methods note: "measurement is a
 * separate subsystem from shape data, not ported here"). Rather than
 * inventing a font-metrics table (which would silently diverge from the
 * jar's real glyph widths), this driver keeps upstream's own
 * constructor-injection shape: a minimal local `StringBounder` interface
 * (the single method this driver actually calls,
 * `calculateDimension(font, text)`) that callers must supply a real
 * implementation of. Tests inject a stub returning the exact widths
 * recorded in the cached jar fixtures, which validates this driver's
 * attribute-emission logic against real jar values without this task
 * inventing font metrics.
 *
 * FontConfiguration gaps, as of cdd-B7FU-R1 (which added
 * `FontConfiguration.fontFace` and `.extendedColor` — see `UText.ts`):
 * - `font-weight`/`font-style`/`text-decoration`/`ExtraLines`/`BACKCOLOR`:
 *   all ported, in `driver-text-svg-decorations.ts` (the pure half, shared
 *   with class's own string renderers) plus the two emission helpers
 *   below. That includes upstream's two-tier face-weight fallback
 *   (java:97-103) and the `face.isItalic()` override (java:105-107).
 * - `getUnderlineStroke().getThickness() > 0` (java:133-134): ported as
 *   {@link underlineGate} — `getUnderlineStroke()` is the configuration's
 *   `hyperlinkUnderlineStroke` (FontConfiguration.java:386-388).
 * - the `HColorGradient` BACKCOLOR arm (java:161-169) needs the run's
 *   measured HEIGHT; see `drawBackGradient` below for the seam condition.
 * - `fontConfiguration.getAttributes()` (extra literal SVG attributes):
 *   deferred — no such field on this port's `FontConfiguration`; an
 *   empty `Map` is passed to `text()`'s `attributes` param instead.
 * - `font.getFamily(text, UFontContext.SVG)` (content-aware family
 *   resolution, e.g. CJK fallback fonts): deferred — this port's
 *   `FontConfiguration.family` is used as-is, with no `UFontContext`
 *   equivalent.
 *
 * `UClip`/`ClipContainer` — not ported (same as `DriverRectangleSvg`);
 * this driver's constructor takes no `clipContainer` param and never
 * early-returns for an off-clip text origin.
 */

import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import { parseColor, type Gradient } from '../../../paint.js';
import { isBackgroundRelativeColor, resolveBackgroundRelativeColor } from '../../color/background-relative-color.js';
import { resolveColorToSvgHex } from '../../color/HColorSet.js';
import { HColorGradient } from '../../color/HColorGradient.js';
import { HColorSimple } from '../../color/HColorSimple.js';
import { toSvgPaint, toSvgSolid, type ColorMapper, type HColorOrPaint } from '../../color/ColorMapper.js';
import { shortenColor } from '../../../svg-format.js';
import { FontStyle, getFont } from '../../shape/UText.js';
import {
  extraLineStrokeWidth,
  textRenderDecorations,
  type ExtraLine,
  type TextRenderDecorations,
} from './driver-text-svg-decorations.js';
import type { UText, FontConfiguration } from '../../shape/UText.js';
import type { SvgGraphics } from './svg-graphics.js';
import type { RectangleGeometry } from './svg-graphics-elements.js';
import { javaTrim } from '../../../java-number-format.js';

/** See the module doc comment above for why this is a local, injected
 * seam rather than a real font-metrics implementation. Upstream:
 * `klimt.font.StringBounder#calculateDimension(UFont, String)`. */
export interface StringBounder {
  calculateDimension(
    font: { readonly family: string; readonly size: number },
    text: string,
  ): { readonly width: number; readonly height?: number };
}

/**
 * `fontConfiguration.getColor().toSvg(mapper)` (DriverTextSvg.java:177-178):
 * the bridged `HColorSimple` while {@link FontConfiguration.color} is still
 * its light paint (`UText.ts#hColor`), else the colour string, mapped.
 */
function fontColorOf(font: FontConfiguration, color: string, mapper: ColorMapper): string {
  if (font.hColor !== undefined && font.hColor.asPaint() === color) return font.hColor.toSvg(mapper);
  return toSvgSolid(color, mapper);
}

/** A gradient's first colour, as a solid string. */
function paintFirstColor(paint: Exclude<HColorOrPaint, string | HColorSimple>): string {
  return paint instanceof HColorGradient ? paintFirstColor(paint.asPaint()) : paint.color1;
}

const TRANSPARENT = 'transparent';

/** The back `param` draws on as a hex, or {@link TRANSPARENT}; a gradient is its first colour. */
function solidBackOf(param: UParam): string {
  const back = param.getBackcolor();
  const paint = back instanceof HColorSimple ? back.asPaint() : back;
  const solid = typeof paint === 'string' ? paint : paintFirstColor(paint);
  return solid === 'none' ? TRANSPARENT : (resolveColorToSvgHex(solid) ?? TRANSPARENT);
}

/**
 * `FontConfiguration#adjustColorForBackground` (`FontConfiguration.java:361-368`): a `#?light:dark` or `automatic` text
 * colour against the back it draws on. A gradient back is its first colour (`HColorGradient#toColor`). `automatic` on a
 * transparent back is left to the diagram background (`resolveDocumentColors`).
 */
function adjustColorForParam(color: string, param: UParam): string {
  if (!isBackgroundRelativeColor(color)) return color;
  const hex = solidBackOf(param);
  if (hex === TRANSPARENT && !color.includes('?')) return color;
  return resolveBackgroundRelativeColor(color, hex) ?? color;
}

// Upstream: `text.replace(' ', (char) 160)` — regular space -> NBSP.
const NBSP = '\u00A0';

function measuredFont(font: FontConfiguration): { family: string; size: number; weight?: 'bold'; style?: 'italic' } {
  const { family, size } = getFont(font);
  return {
    family,
    size,
    ...(font.styles.has(FontStyle.BOLD) ? { weight: 'bold' as const } : {}),
    ...(font.styles.has(FontStyle.ITALIC) ? { style: 'italic' as const } : {}),
  };
}

// Upstream: the whitespace-only NBSP substitution + leading-space →
// x-offset loop at the top of `draw`. Factored out to keep `draw`
// under this port's per-function NLOC budget.
function leadingSpaceAdjust(
  stringBounder: StringBounder,
  rawText: string,
  x0: number,
  font: FontConfiguration,
): { readonly text: string; readonly x: number } {
  let text = /^\s*$/.test(rawText) ? rawText.split(' ').join(NBSP) : rawText;
  let x = x0;
  if (text.startsWith(' ')) {
    const space = stringBounder.calculateDimension(measuredFont(font), ' ').width;
    while (text.startsWith(' ')) {
      x += space;
      text = text.slice(1);
    }
  }
  return { text, x };
}

/** What `DriverTextSvg#draw` works out before it writes anything: the run as every backend draws it. */
export interface PreparedText {
  /** The text drawn: leading spaces moved into `x`, then trimmed. */
  readonly text: string;
  readonly x: number;
  /** The baseline. */
  readonly y: number;
  readonly font: { readonly family: string; readonly size: number };
  readonly dim: { readonly width: number; readonly height?: number };
  readonly deco: TextRenderDecorations;
  /** The fill, as `SvgGraphics#setFillColor` takes it. */
  readonly color: string;
  readonly attributes: ReadonlyMap<string, string>;
}

/**
 * The part of `DriverTextSvg#draw` that decides, without the part that writes (`DriverTextSvg.java:96-160`).
 * Undefined for a transparent font colour, which draws nothing. Port-only seam: the xdot backend
 * (`drawing/xdot/driver-text-xdot.ts`) draws the same run from it.
 */
export function prepareText(
  shape: UText,
  param: UParam,
  mapper: ColorMapper,
  stringBounder: StringBounder,
): PreparedText | undefined {
  const font = shape.getFontConfiguration();
  if (font.color === null) return undefined; // Upstream: fontConfiguration.getColor().isTransparent().

  const y = param.getTranslate().getDy();
  const { text, x } = leadingSpaceAdjust(stringBounder, shape.getText(), param.getTranslate().getDx(), font);
  // Upstream: `text.trim()`, deliberately not `StringUtils.trin`, which strips U+00A0 too: the
  // NBSPs a blank-only text was just turned into must survive (DriverTextSvg.java:120-122).
  const trimmed = javaTrim(text);
  // SI30: every read of the drawing font goes through `getFont`
  // (upstream: `fontConfiguration.getFont()`, FontConfiguration.java:98-104
  // — DriverTextSvg.java:96 binds ONE `font` local from it and uses that
  // same local for the leading-space measure (java:118), the dimension
  // measure (java:126) and the emitted `font.getSize()` (java:179)), so a
  // `<sup>`/`<sub>` run measures AND renders at the muted size. Identical to
  // `font` for a NORMAL run.
  const drawFont = getFont(font);
  return {
    text: trimmed,
    x,
    y,
    font: drawFont,
    dim: stringBounder.calculateDimension(measuredFont(font), trimmed),
    deco: textRenderDecorations(font, drawFont.size),
    color: fontColorOf(font, adjustColorForParam(font.color, param), mapper),
    attributes: font.svgAttributes?.attributes() ?? new Map<string, string>(),
  };
}

/** Upstream: `DriverTextSvg`. Ported: the members listed in the module
 * doc comment above. */
export class DriverTextSvg implements UDriver<UText> {
  constructor(
    private readonly svg: SvgGraphics,
    private readonly stringBounder: StringBounder,
  ) {}

  draw(shape: UText, param: UParam, mapper: ColorMapper): void {
    const prepared = prepareText(shape, param, mapper, this.stringBounder);
    if (prepared === undefined) return;
    const { text, x, y, font, dim, deco } = prepared;

    // Upstream java:161-169: a GRADIENT extended colour is painted as a
    // filled rectangle UNDER the run (`deltaPatch = 2`, java:167-168),
    // before the text itself and instead of the `feFlood` filter.
    this.drawBackGradient(deco.backGradient, x, y, dim, mapper);

    this.svg.setFillColor(prepared.color);
    this.svg.text(text, x, y, {
      fontFamily: font.family,
      fontSize: font.size,
      fontWeight: deco.fontWeight,
      fontStyle: deco.fontStyle,
      textDecoration: deco.textDecoration,
      textLength: dim.width,
      attributes: prepared.attributes,
      textBackColor: deco.backColor === null ? null : toSvgSolid(resolveColorToSvgHex(deco.backColor), mapper),
      orientation: shape.getOrientation(),
    });

    // Upstream java:180: `extraLines.drawAll(x, y, width, font, mapper, svg)`
    // — AFTER the `<text>`, so the coloured rule sits above it in document
    // order exactly as the jar emits it.
    this.drawExtraLines(deco.extraLines, { x, y, width: dim.width }, font.size, mapper);
  }

  /** Upstream `ExtraLines#drawAll` (`DriverTextSvg.java:68-75`), each
   *  colour `toSvg(mapper)` (java:72). */
  private drawExtraLines(
    extraLines: readonly ExtraLine[],
    at: { readonly x: number; readonly y: number; readonly width: number },
    drawnFontSize: number,
    mapper: ColorMapper,
  ): void {
    const { x, y, width } = at;
    for (const extra of extraLines) {
      this.svg.setStrokeColor(shortenColor(toSvgSolid(resolveColorToSvgHex(extra.color), mapper)));
      this.svg.setStrokeWidth(extraLineStrokeWidth(drawnFontSize), null);
      this.svg.svgLine(x, y + extra.deltaY, x + width, y + extra.deltaY, 0);
    }
  }

  /** Upstream `DriverTextSvg.java:161-169` — the `HColorGradient` arm of the
   *  BACKCOLOR branch. Needs the run's measured HEIGHT, which this driver's
   *  own narrow `StringBounder` seam only supplies when its implementation
   *  chooses to (the field is optional, see that interface); with no height
   *  there is nothing to size the patch rectangle from and upstream's own
   *  input is simply unavailable, so the rectangle is skipped rather than
   *  invented. No corpus fixture reaches this arm (a `<back:a|b>` gradient
   *  token appears in none of the 27 cached diagram-type corpora). */
  private drawBackGradient(
    backGradient: string | null,
    x: number,
    y: number,
    dim: { readonly width: number; readonly height?: number },
    mapper: ColorMapper,
  ): void {
    const patch = backGradientPatch(backGradient, { x, y }, dim, mapper);
    if (patch === undefined) return;
    const id = this.svg.createSvgGradient(patch.paint.color1, patch.paint.color2, patch.paint.policy);
    this.svg.setFillColor(`url(#${id})`);
    this.svg.setStrokeColor(null);
    this.svg.svgRectangle(patch.geo, 0);
  }
}

/**
 * The rectangle under a run whose back colour is a gradient, and its paint (`DriverTextSvg.java:161-169`).
 * Undefined when there is none to draw. Shared with the xdot backend.
 */
export function backGradientPatch(
  backGradient: string | null,
  at: { readonly x: number; readonly y: number },
  dim: { readonly width: number; readonly height?: number },
  mapper: ColorMapper,
): { readonly paint: Gradient; readonly geo: RectangleGeometry } | undefined {
  if (backGradient === null || dim.height === undefined) return undefined;
  // `gr.getColor1().toRGB(mapper)`, `gr.getColor2().toRGB(mapper)` (java:165).
  const paint = toSvgPaint(parseColor(backGradient), mapper);
  if (typeof paint === 'string') return undefined;
  const deltaPatch = 2;
  const geo = { x: at.x, y: at.y - dim.height + deltaPatch, width: dim.width, height: dim.height, rx: 0, ry: 0 };
  return { paint, geo };
}
