/**
 * The draws of a class diagram's three shape leaves: the point of an association class (`(A, B) .. C`), the diamond of an
 * association (`<> X`, `diamond X`) and the interface lollipop. Their merged styles are `class-shape-leaf.ts`'s.
 */
import { makeAtomImageResolverFor } from '../../core/creole-atoms-image-resolver.js';
import { renderDrawableToFragment, type DrawableFragment } from '../../core/klimt/document-shell.js';
import { Back } from '../../core/klimt/Back.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Paint } from '../../core/paint.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import { ellipse, path, polygon, PAINT_NONE, resolvePaint } from '../../core/svg.js';
import type { Theme } from '../../core/theme.js';
import { DEFAULT_SVG_DECIMALS, formatDecimal } from '../../core/svg-format.js';
import { dashArrayOf, styledDash, styledNumber } from './class-image-style.js';
import { ASSOC_POINT_SIZE, LOLLIPOP_SIZE } from './class-lollipop.js';
import { classShadowFilterUrl } from './class-shadow.js';
import { drawLollipopDesc, isBranchLeaf, lollipopDesc, lollipopFont, shapePaint } from './class-shape-leaf.js';
import type { ClassifierGeo } from './class-geo-types.js';
import { classifierFill, classBorderLine, classBorderStrokeWidth } from './renderer-classifier-colors.js';
import { classifierCascadeFontColor } from './renderer-classifier-row-font-color.js';
import { leafPortion, wrapEntity } from './renderer-group.js';

/** `UStroke.simple()`: `EntityImageAssociationPoint#drawU` applies no stroke. */
const ASSOC_POINT_STROKE_WIDTH = 1;
/** `getUStroke()` (`EntityImageLollipopInterface.java:73-75`): no style reaches it. */
const LOLLIPOP_STROKE_WIDTH = 1.5;
/** The extent of a half lollipop's arc, in degrees (`:102`). */
const HALF_CIRCLE_EXTENT = 180;

/** `SvgGraphics#addFilterShadowId`: the document's one shadow filter. */
function shadowOf(geo: ClassifierGeo): { filter?: string } {
  return (geo.shadowing ?? 0) > 0 ? { filter: classShadowFilterUrl() } : {};
}

/** A border that paints nothing writes no width (`svg.ts#strokeDecorationOf`). */
function strokeWidthOf(stroke: Paint, width: number): { 'stroke-width'?: number } {
  return resolvePaint(stroke).value === PAINT_NONE ? {} : { 'stroke-width': width };
}

/**
 * `EntityImageAssociationPoint#drawU` (`EntityImageAssociationPoint.java:76-81`): a bare ellipse whose `LineColor` is
 * copied to its background, in no group, with no id and no comment.
 */
export function renderAssocPoint(geo: ClassifierGeo, theme: Theme): string {
  const r = ASSOC_POINT_SIZE / 2;
  const color = shapePaint(geo, 'LineColor', theme.colors.arrow);
  return ellipse(geo.x + geo.width / 2, geo.y + geo.height / 2, r, r, {
    fill: color,
    stroke: color,
    ...strokeWidthOf(color, ASSOC_POINT_STROKE_WIDTH),
  });
}

/**
 * The bare diamond both images draw (`EntityImageAssociation.java:75-88`, `EntityImageBranch.java:70-96`): fill, border,
 * stroke and shadow of the leaf's merged style. The name is never drawn. Before csq the class box's own reads stood in
 * for the style; they stay the answer for a hand-built geometry.
 */
export function renderAssociationDiamond(geo: ClassifierGeo, theme: Theme): string {
  const hw = geo.width / 2;
  const hh = geo.height / 2;
  const points = [
    { x: geo.x + hw, y: geo.y },
    { x: geo.x + geo.width, y: geo.y + hh },
    { x: geo.x + hw, y: geo.y + geo.height },
    { x: geo.x, y: geo.y + hh },
    { x: geo.x + hw, y: geo.y },
  ];
  const styled = geo.shapeStyle?.styled;
  const dash = dashArrayOf(styledDash(styled));
  return polygon(points, {
    fill: shapePaint(geo, 'BackGroundColor', classifierFill(geo, theme)),
    stroke: shapePaint(geo, 'LineColor', classBorderLine(geo, theme)),
    strokeWidth: styledNumber(styled, 'LineThickness', classBorderStrokeWidth(geo, theme)),
    ...(dash === undefined ? {} : { strokeDasharray: dash }),
    ...shadowOf(geo),
  });
}

/**
 * The `kind: 'association'` leaf as drawn: `<> X` bare, `diamond X` inside the entity group `EntityImageBranch` opens
 * (`EntityImageBranch.java:87-94`), with no `<!--class-->` comment.
 */
export function renderAssociationLeaf(geo: ClassifierGeo, theme: Theme, uid: string): string {
  const diamond = renderAssociationDiamond(geo, theme);
  if (!isBranchLeaf(geo)) return diamond;
  return wrapEntity(leafPortion(geo.id), uid, geo.id, false, diamond);
}

/** Where the half circle starts, in degrees. No line reported an angle: Java's field default, 0.
 *  @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageLollipopInterface.java:100-140 */
function halfCircleStart({ lollipopImpact }: ClassifierGeo): number {
  return lollipopImpact === undefined ? 0 : 180 - (lollipopImpact * 180) / Math.PI;
}

/** `DriverEllipseSvg#draw` for `new UEllipse(SIZE, SIZE, angle - 90, 180)` (`EntityImageLollipopInterface.java:102`):
 *  it adds the 90 back and joins the two ends of the extent (`DriverEllipseSvg.java:71-80`, `SvgGraphics.java:423-435`). */
function halfCirclePath(cx: number, cy: number, r: number, angle: number): string {
  const [x1, y1] = circlePoint(cx, cy, r, angle);
  const [x2, y2] = circlePoint(cx, cy, r, angle + HALF_CIRCLE_EXTENT);
  const radius = formatDecimal(r, DEFAULT_SVG_DECIMALS);
  return `M${x1},${y1} A${radius},${radius} 0 0 0 ${x2} ${y2}`;
}

function circlePoint(cx: number, cy: number, r: number, degrees: number): [string, string] {
  const radians = (degrees * Math.PI) / 180;
  const print = (value: number): string => formatDecimal(value, DEFAULT_SVG_DECIMALS);
  return [print(cx + Math.sin(radians) * r), print(cy + Math.cos(radians) * r)];
}

function lollipopFill(geo: ClassifierGeo, theme: Theme): Paint {
  return shapePaint(geo, 'BackGroundColor', theme.colors.graph.classBackground);
}

/**
 * The circle of `EntityImageLollipopInterface#drawU` (`EntityImageLollipopInterface.java:94-122`): full for a provided
 * interface, the half that faces the link for a required one, which casts no shadow.
 */
export function renderLollipopCircle(geo: ClassifierGeo, theme: Theme): string {
  const r = LOLLIPOP_SIZE / 2;
  const [cx, cy] = [geo.x + geo.width / 2, geo.y + geo.height / 2];
  const fill = lollipopFill(geo, theme);
  const stroke = shapePaint(geo, 'LineColor', theme.colors.border);
  if (geo.lollipopKind === 'half')
    return path(halfCirclePath(cx, cy, r, halfCircleStart(geo)), { fill, stroke, strokeWidth: LOLLIPOP_STROKE_WIDTH });
  return ellipse(cx, cy, r, r, {
    fill,
    stroke,
    ...strokeWidthOf(stroke, LOLLIPOP_STROKE_WIDTH),
    ...shadowOf(geo),
  });
}

/**
 * The label under the circle, drawn after the group closes (`EntityImageLollipopInterface.java:123-133`).
 */
export function renderLollipopLabel(
  geo: ClassifierGeo,
  theme: Theme,
  measurer: StringMeasurer,
  sprites: SpriteRegistry | undefined,
): DrawableFragment {
  const font = lollipopFont(geo, theme, classifierCascadeFontColor(geo, theme, false, false));
  const text = geo.rows[0]?.text ?? '';
  // The label inherits `ug.apply(backgroundColor.bg())` (`:110`), which a background-relative colour reads.
  const back = new Back(lollipopFill(geo, theme));
  const desc = lollipopDesc(text, font, theme, makeAtomImageResolverFor(sprites)(font));
  return renderDrawableToFragment(
    { drawU: (ug) => drawLollipopDesc(desc, ug.apply(back).apply(new UTranslate(geo.x, geo.y))) },
    { width: 0, height: 0, measurer, uid: `lollipop-${geo.id}` },
  );
}
