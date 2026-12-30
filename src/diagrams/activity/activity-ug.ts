/**
 * The activity engine's drawing calls on a `UGraphic` (#445).
 *
 * Upstream draws an activity diagram through `UGraphic`
 * (`activitydiagram3/ftile/Swimlanes.java:238`, `drawU(UGraphic ug)`); every
 * ftile applies its colours and stroke and draws a shape:
 * `ug.apply(borderColor).apply(backColor.bg()).apply(stroke).draw(shape)`
 * (`FtileBox.java:249-250`, for one). This port lays the diagram out as
 * records (`layout/tile-layout.ts#ActivityGeometry`), so its draw layer reads
 * a record and makes that same call. The helpers here are that call for each
 * shape, so a renderer states what it draws and with which ink.
 *
 * {@link openActivityGraphic} is the one `UGraphicSvg` of the SVG export.
 * Any other `UGraphic` takes the same drawing (`renderer.ts#drawActivityBody`).
 */
import type { Paint } from '../../core/paint.js';
import type { Theme } from '../../core/theme.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { Back } from '../../core/klimt/Back.js';
import { Fore } from '../../core/klimt/Fore.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { UEllipse } from '../../core/klimt/shape/UEllipse.js';
import { ULine } from '../../core/klimt/shape/ULine.js';
import type { UPath } from '../../core/klimt/shape/UPath.js';
import { UPolygon } from '../../core/klimt/shape/UPolygon.js';
import { URectangle } from '../../core/klimt/shape/URectangle.js';
import { closeElement, startElement } from '../../core/klimt/drawing/element-mark.js';
import { stringBounderOf, UGraphicSvg } from '../../core/klimt/drawing/svg/u-graphic-svg.js';
import type { StringBounder as DriverStringBounder } from '../../core/klimt/drawing/svg/driver-text-svg.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { basicSvgOption } from '../../core/klimt/drawing/svg/svg-graphics.js';
import { lengthAdjustOverride } from '../../core/klimt/drawing/svg/svg-option.js';
import {
  extractFlatContent,
  extractViewBoxDims,
  repointMintedShadow,
} from '../../core/klimt/document-shell-fragment.js';
import { VERSION_PLACEHOLDER } from '../../core/klimt/document-shell.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import type { UChange } from '../../core/klimt/UChange.js';
import { ACTIVITY_SHADOW_FILTER_REF } from './activity-shadow.js';
import { activityMeasurer } from './activity-string-bounder.js';
import { withBackColorFilters } from './activity-text-sheet.js';

/** What a shape is drawn with. A field left out leaves the graphic's own value in place, as an `apply` not made. */
export interface ShapeInk {
  /** `ug.apply(back.bg())`. */
  readonly fill?: Paint;
  /** `ug.apply(color)`. */
  readonly stroke?: Paint;
  /** `ug.apply(UStroke.withThickness(n))`. */
  readonly strokeWidth?: number;
  /** The stroke's dash, `visible,space` (`UStroke#getDasharraySvg`). */
  readonly strokeDasharray?: string;
  /** `shape.setDeltaShadow(n)`. */
  readonly deltaShadow?: number;
}

function strokeOf(ink: ShapeInk): UStroke | undefined {
  if (ink.strokeDasharray !== undefined) {
    const [visible, space] = ink.strokeDasharray.split(',').map(Number) as [number, number];
    return new UStroke(visible, space, ink.strokeWidth ?? UStroke.simple().getThickness());
  }
  return ink.strokeWidth === undefined ? undefined : UStroke.withThickness(ink.strokeWidth);
}

/** `ug` with the ink applied. */
export function inked(ug: UGraphic, ink: ShapeInk): UGraphic {
  let out = ug;
  if (ink.stroke !== undefined) out = out.apply(new Fore(ink.stroke));
  if (ink.fill !== undefined) out = out.apply(new Back(ink.fill));
  const stroke = strokeOf(ink);
  return stroke === undefined ? out : out.apply(stroke);
}

/** A `URectangle` at `(x, y)`; `round` is `URectangle#rounded`, the corner's diameter. */
export function drawRect(
  ug: UGraphic,
  box: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  ink: ShapeInk & { readonly round?: number },
): void {
  const shape = URectangle.build(box.width, box.height).rounded(ink.round ?? 0);
  shape.setDeltaShadow(ink.deltaShadow ?? 0);
  inked(ug, ink).apply(new UTranslate(box.x, box.y)).draw(shape);
}

/** A point of the page. */
export interface PagePoint {
  readonly x: number;
  readonly y: number;
}

/** A `ULine` from `from` to `to`. */
export function drawLine(ug: UGraphic, from: PagePoint, to: PagePoint, ink: ShapeInk): void {
  inked(ug, ink)
    .apply(new UTranslate(from.x, from.y))
    .draw(new ULine(to.x - from.x, to.y - from.y));
}

/** A `UPolygon` of `points`, which are the page's. */
export function drawPolygon(ug: UGraphic, points: readonly PagePoint[], ink: ShapeInk): void {
  const shape = new UPolygon(points);
  shape.setDeltaShadow(ink.deltaShadow ?? 0);
  inked(ug, ink).draw(shape);
}

/** A `UEllipse` of radius `r` with its centre at `(cx, cy)`: every circle of an activity diagram. */
export function drawCircle(ug: UGraphic, cx: number, cy: number, r: number, ink: ShapeInk): void {
  const shape = UEllipse.build(r * 2, r * 2);
  shape.setDeltaShadow(ink.deltaShadow ?? 0);
  inked(ug, ink)
    .apply(new UTranslate(cx - r, cy - r))
    .draw(shape);
}

/** A `UPath` whose segments are the page's. */
export function drawPath(ug: UGraphic, path: UPath, ink: ShapeInk): void {
  path.setDeltaShadow(ink.deltaShadow ?? 0);
  inked(ug, ink).draw(path);
}

/**
 * The family the SVG driver measures the runs of the block being drawn in. Each block's `textLength` is measured in
 * the block's own family at the run's size, as the layout measured it (`activity-creole-sheet.ts#klimtStringBounder`).
 * Set for the length of one synchronous `drawU` ({@link drawActivityTextBlock}); nothing else writes it.
 */
let blockFamily: string | undefined;

/**
 * `tb.drawU(ug.apply(new UTranslate(x, y)))` with the owner's ambient `ug.apply(...)` chain (`changes`).
 * `family` is the block's font family (see {@link blockFamily}).
 */
export function drawActivityTextBlock(
  ug: UGraphic,
  tb: TextBlock,
  at: PagePoint,
  family: string,
  changes: readonly UChange[] = [],
): void {
  const outer = blockFamily;
  blockFamily = family;
  try {
    tb.drawU(changes.reduce<UGraphic>((g, c) => g.apply(c), ug.apply(new UTranslate(at.x, at.y))));
  } finally {
    blockFamily = outer;
  }
}

/**
 * Draws inside the scope of the xdot element `uid`, whose box on the page is `box`, where the export named one
 * (`activity-xdot.ts`); just draws otherwise. Port-only: the SVG graphic has no such scope (`element-mark.ts`).
 */
export function drawOwned(
  ug: UGraphic,
  uid: string | undefined,
  box: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  draw: () => void,
): void {
  if (uid === undefined) return draw();
  startElement(ug.apply(new UTranslate(box.x, box.y)), { uid, width: box.width, height: box.height });
  draw();
  closeElement(ug);
}

/** What the SVG export's graphic yields. */
export interface ActivityDrawn {
  /** The flat content markup. Its `<back:>` filters and gradients lead it, content-keyed, for the document's
   *  defs pass to lift (`activity-text-sheet.ts#withBackColorFilters`); a shadowed shape names the page's one
   *  filter (`activity-shadow.ts`). */
  readonly body: string;
  /** Whether a shadowed shape was drawn (`SvgGraphics#manageShadow`, `SvgGraphics.java:1137-1157`). */
  readonly shadowed: boolean;
  /** The graphic's `ensureVisible` fold, read from its root `viewBox`. */
  readonly maxX: number;
  readonly maxY: number;
}

export interface ActivityGraphic {
  readonly ug: UGraphic;
  finish(): ActivityDrawn;
}

/** The widths the SVG driver measures: in the family of the block being drawn ({@link blockFamily}). */
function driverBounderOf(measurer: StringMeasurer): DriverStringBounder {
  return {
    calculateDimension: (font, text) => ({
      width: measurer.measure(text, { family: blockFamily ?? font.family, size: font.size }).width,
    }),
  };
}

/** What the activity graphic answers for its string bounder, for another graphic that draws the same body. */
export function activityStringBounder(theme: Theme): StringBounder {
  const measurer = activityMeasurer(theme);
  return stringBounderOf(driverBounderOf(measurer), measurer);
}

/**
 * The `UGraphicSvg` an activity body is drawn on. `SvgOption.linkTarget`
 * carries `skinparam svgLinkTarget` (`UGraphicSvg.java:161`), and
 * `lengthAdjust` is the document's (`TextBlockExporter.java:306-307`).
 */
export function openActivityGraphic(theme: Theme): ActivityGraphic {
  const measurer = activityMeasurer(theme);
  const option = basicSvgOption({
    ...(theme.svgLinkTarget === undefined ? {} : { linkTarget: theme.svgLinkTarget }),
    ...lengthAdjustOverride(theme.lengthAdjust),
  });
  const svg = UGraphicSvg.build(0, option, VERSION_PLACEHOLDER, driverBounderOf(measurer), measurer);
  return {
    ug: svg,
    finish() {
      const document = svg.getSvgString();
      const { width, height } = extractViewBoxDims(document);
      const drawn = repointMintedShadow(extractFlatContent(document), ACTIVITY_SHADOW_FILTER_REF);
      return {
        body: withBackColorFilters(drawn.body, drawn.extraDefs),
        shadowed: drawn.shadowed,
        maxX: width,
        maxY: height,
      };
    },
  };
}
