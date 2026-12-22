/**
 * The draws of a class diagram's three shape leaves: the point of an association class (`(A, B) .. C`), the diamond of an
 * association (`<> X`, `diamond X`) and the interface lollipop. Their merged styles are `class-shape-leaf.ts`'s, read
 * under the caller tier (D4); the geometry reaching here is already scaled, the style values are not.
 */
import { makeAtomImageResolverFor } from '../../core/creole-atoms-image-resolver.js';
import { renderDrawableToFragment, type DrawableFragment } from '../../core/klimt/document-shell.js';
import { Back } from '../../core/klimt/Back.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Paint } from '../../core/paint.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import { ellipse, path, polygon, PAINT_NONE, resolvePaint } from '../../core/svg.js';
import { DEFAULT_SVG_DECIMALS, formatDecimal } from '../../core/svg-format.js';
import { styledDash, styledNumber } from './class-image-style.js';
import { ASSOC_POINT_SIZE, LOLLIPOP_SIZE } from './class-lollipop.js';
import { splineStartAngle } from './class-magic-arrow.js';
import { scaleDashArrayString } from './class-scale-geo-row.js';
import type { ScaledTheme } from './class-scale-geo.js';
import { classShadowFilterUrl } from './class-shadow.js';
import { drawLollipopDesc, isBranchLeaf, lollipopDesc, lollipopFont, shapePaint } from './class-shape-leaf.js';
import type { ClassifierGeo, EdgeGeo } from './layout.js';
import { classifierFill, classBorderLine, classBorderStrokeWidth } from './renderer-classifier-colors.js';
import { classifierCascadeFontColor } from './renderer-classifier-row-font-color.js';
import { leafPortion, wrapEntity } from './renderer-group.js';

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
export function renderAssocPoint(geo: ClassifierGeo, theme: ScaledTheme): string {
  const r = (ASSOC_POINT_SIZE / 2) * theme.scaleK;
  const color = shapePaint(geo, 'LineColor', theme, theme.colors.arrow);
  return ellipse(geo.x + geo.width / 2, geo.y + geo.height / 2, r, r, {
    fill: color,
    stroke: color,
    ...strokeWidthOf(color, theme.scaleK),
  });
}

/**
 * The bare diamond both images draw (`EntityImageAssociation.java:75-88`, `EntityImageBranch.java:70-96`): fill, border,
 * stroke and shadow of the leaf's merged style. The name is never drawn. Before csq the class box's own reads stood in
 * for the style; they stay what a caller's theme reaches.
 */
export function renderAssociationDiamond(geo: ClassifierGeo, theme: ScaledTheme): string {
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
  const k = theme.scaleK;
  const dash = styledDash(styled, theme);
  return polygon(points, {
    fill: shapePaint(geo, 'BackGroundColor', theme, classifierFill(geo, theme)),
    stroke: shapePaint(geo, 'LineColor', theme, classBorderLine(geo, theme)),
    strokeWidth: styledNumber(styled, 'LineThickness', theme, classBorderStrokeWidth(geo, theme) / k) * k,
    ...(dash === undefined ? {} : { strokeDasharray: scaleDashArrayString(`${dash[0]},${dash[1]}`, k) }),
    ...shadowOf(geo),
  });
}

/**
 * The `kind: 'association'` leaf as drawn: `<> X` bare, `diamond X` inside the entity group `EntityImageBranch` opens
 * (`EntityImageBranch.java:87-94`), with no `<!--class-->` comment.
 */
export function renderAssociationLeaf(geo: ClassifierGeo, theme: ScaledTheme, uid: string | undefined): string {
  const diamond = renderAssociationDiamond(geo, theme);
  if (!isBranchLeaf(geo)) return diamond;
  return wrapEntity(leafPortion(geo.id), uid ?? '', geo.id, false, diamond);
}

/**
 * The angle of a half lollipop: `addImpact` takes the direction its link arrives in (`SvekEdge.java:766-770`: the start
 * angle plus pi for the first end, the end angle for the second, which is the same thing read from the lollipop's side),
 * and turns it to degrees (`EntityImageLollipopInterface.java:141-143`). With no link drawn yet, as under ELK, 0.
 */
function lollipopImpactAngle(id: string, edges: readonly EdgeGeo[]): number {
  let angle = 0;
  for (const edge of edges) {
    if (edge.points.length < 2) continue;
    // The path runs from `svekNode1` to `svekNode2` (`SvekEdge.java:644-655`), whichever end the arrowhead is on.
    const [first, second] = [edge.sourceContactId ?? edge.from, edge.targetContactId ?? edge.to];
    if (first !== id && second !== id) continue;
    const outward = second === id ? [...edge.points].reverse() : edge.points;
    angle = 180 - ((splineStartAngle(outward) + Math.PI) * 180) / Math.PI;
  }
  return angle;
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

function lollipopFill(geo: ClassifierGeo, theme: ScaledTheme): Paint {
  return shapePaint(geo, 'BackGroundColor', theme, theme.colors.graph.classBackground);
}

/**
 * The circle of `EntityImageLollipopInterface#drawU` (`EntityImageLollipopInterface.java:94-122`): full for a provided
 * interface, the half that faces the link for a required one, which casts no shadow.
 */
export function renderLollipopCircle(geo: ClassifierGeo, theme: ScaledTheme, edges: readonly EdgeGeo[]): string {
  const k = theme.scaleK;
  const r = (LOLLIPOP_SIZE / 2) * k;
  const [cx, cy] = [geo.x + geo.width / 2, geo.y + geo.height / 2];
  const fill = lollipopFill(geo, theme);
  const stroke = shapePaint(geo, 'LineColor', theme, theme.colors.border);
  const strokeWidth = LOLLIPOP_STROKE_WIDTH * k;
  if (geo.lollipopKind === 'half')
    return path(halfCirclePath(cx, cy, r, lollipopImpactAngle(geo.id, edges)), { fill, stroke, strokeWidth });
  return ellipse(cx, cy, r, r, {
    fill,
    stroke,
    ...strokeWidthOf(stroke, strokeWidth),
    ...shadowOf(geo),
  });
}

/**
 * The label under the circle, drawn after the group closes (`EntityImageLollipopInterface.java:123-133`). It is drawn in
 * layout units and scaled once at export (`SvgGraphics.java:467-474`).
 */
export function renderLollipopLabel(
  geo: ClassifierGeo,
  theme: ScaledTheme,
  measurer: StringMeasurer,
  sprites: SpriteRegistry | undefined,
): DrawableFragment {
  const k = theme.scaleK;
  const unscaled = { ...theme, fontSize: theme.fontSize / k, scaleK: 1 };
  const font = lollipopFont(geo, unscaled, classifierCascadeFontColor(geo, theme, false, false));
  const text = geo.rows[0]?.text ?? '';
  // The label inherits `ug.apply(backgroundColor.bg())` (`:110`), which a background-relative colour reads.
  const back = new Back(lollipopFill(geo, theme));
  const desc = lollipopDesc(text, font, unscaled, makeAtomImageResolverFor(sprites)(font));
  return renderDrawableToFragment(
    { drawU: (ug) => drawLollipopDesc(desc, ug.apply(back).apply(new UTranslate(geo.x / k, geo.y / k))) },
    { width: 0, height: 0, measurer, uid: `lollipop-${geo.id}`, ...(k === 1 ? {} : { scale: k }) },
  );
}
