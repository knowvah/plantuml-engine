/**
 * Activity diagram SVG renderer.
 *
 * Pure function: ActivityGeometry + Theme → SVG string.
 * No DOM, no async.
 */

import { PAINT_NONE } from '../../core/svg.js';
import { activityShadowFilterDef, anyShadowed } from './activity-shadow.js';
import type { ActivityGeometry, ActivityEdgeGeo } from './layout/tile-layout.js';
import type { Theme } from '../../core/theme.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import type { SvgDimensionStyleFlag } from '../../core/klimt/document-shell.js';
import { polygon } from '../../core/svg.js';
import {} from '../../core/latex.js';
import { orderedLine, renderNodesDispatchingGotos } from './activity-renderer-terminals.js';
import { activityTextFontConfiguration, drawActivityTextBlock } from './activity-text-sheet.js';
import { ASCENT_FRACTION } from './activity-renderer-shapes.js';
import { renderSwimlaneChrome, renderSwimlaneTitles } from './activity-renderer-swimlanes.js';
import { activityArrowHeadColor } from './activity-scoped-colors.js';
import { type LineStroke } from './activity-edge-look.js';
import { planEdgeDraw, withSeparationSpace, type WormCopy } from './activity-rainbow.js';
import { edgeLabelBlock, edgeLabelLayout } from './layout/compress/edge-label-anchor.js';
import { withTitleShapeDeltas } from './activity-title-compress-ug.js';
import { arrowDirection, arrowHeadPointsFor, type ArrowDir } from './arrows-regular.js';
import type { Paint } from '../../core/paint.js';
import {
  applyColorMapperToFragment,
  colorMapperOf,
  mapDocumentBackground,
} from '../../core/klimt/color/fragment-color-mapper.js';
import { edgeDecorationVector } from './layout/compress/shapes-of-terminal.js';
import { SVG_CANVAS_CEIL, activityDocumentMargin } from './activity-layout-constants.js';
import { withActivityMeasurer } from './activity-string-bounder.js';
import { withActivityDrawExtent } from './activity-draw-extent.js';
import { withDeferredFormat } from '../../core/svg-format.js';
import { diagramBorderOf } from '../../core/diagram-border.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The `data-diagram-type` root attribute value the jar stamps on every
 *  exported activity document -- `net.sourceforge.plantuml.core.DiagramType`
 *  (`DiagramType.java:45`), written by `TextBlockExporter
 *  #createUGraphicSVG` (`core/TextBlockExporter.java:293`). Setting it is
 *  what routes this fragment through `core/assemble-svg.ts`'s klimt document
 *  shell instead of the generic `svgRoot`, mirroring the per-engine constant
 *  class/state/description/json each declare for the same purpose. */
const DIAGRAM_TYPE_ACTIVITY = 'ACTIVITY';

// ---------------------------------------------------------------------------
// Label helpers
// ---------------------------------------------------------------------------

/** `UStroke.simple()` -- thickness 1.0 (`klimt/UStroke.java:75-77`), the
 *  stroke every start/end decoration draws through (`Worm.java:159,166`). */
const SIMPLE_STROKE_WIDTH = 1;

/**
 * Draw the `ArrowsRegular`/`ArrowsTriangle` decoration (`arrows-regular.ts`,
 * D4) at `tip`, oriented by the segment direction `vector`. Bundled into
 * two point-shaped params (rather than four numbers) to stay under this
 * file's 5-param complexity limit once `theme` (D4's strictuml selector)
 * joined `color`.
 *
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/Worm.java:154-168
 * (`drawInternalOneColor`'s `startDecoration`/`endDecoration` draw).
 */
function arrowTip(
  tip: { x: number; y: number },
  vector: { dx: number; dy: number },
  color: Paint,
  theme: Theme,
  stroke: LineStroke = { width: SIMPLE_STROKE_WIDTH },
): string {
  const { x, y } = tip;
  const { dx, dy } = vector;
  if (dx === 0 && dy === 0) return '';
  const dir = arrowDirection(dx, dy);
  const points = arrowHeadPointsFor(theme, dir).map((p) => ({ x: x + p.x, y: y + p.y }));
  return polygon(
    points,
    // The arrow DECORATION draws through `.apply(UStroke.simple())`
    // (`ftile/Worm.java:159,166`), which is thickness 1.0
    // (`klimt/UStroke.java:75-77`) -- NOT the `UStroke.withThickness(1.5)`
    // applied to `ug` two lines earlier, which those `.apply` calls
    // override before the draw. Upstream applies `arrowHeadColor` to both
    // the foreground and the background (`Worm.java:153-154`), so the
    // decoration is filled AND stroked in the same colour; this port drew a
    // fill alone.
    // An unstroked (`none`) decoration carries no width, as the jar writes it (aar-T6a `nevavo-98`).
    color === PAINT_NONE
      ? { fill: color, stroke: color }
      : {
          fill: color,
          stroke: color,
          strokeWidth: stroke.width,
          ...(stroke.dash === undefined ? {} : { strokeDasharray: stroke.dash }),
        },
  );
}

/**
 * An edge label, drawn where `compress/edge-label-anchor.ts#edgeLabelLayout`
 * places it: `Snake#getTextBlockPosition` (`Snake.java:244-270`) on the raw
 * worm, mapped through compression (add4-T3a), then
 * `text.textBlock.drawU(ug.apply(UTranslate.point(position)))`
 * (`Snake.java:225-231`). The block is `FtileFactoryDelegator#getTextBlock`'s
 * `display.create7(fc, HorizontalAlignment.LEFT, skinParam,
 * CreoleMode.SIMPLE_LINE)` (`FtileFactoryDelegator.java:103-112`; the
 * branch labels' `Branch#getTextBlock`, `Branch.java:250-258`, is the same
 * LEFT `SIMPLE_LINE` block), with the `activityDiagram { arrow }` font
 * (`style.getFontConfiguration`, plantuml.skin:373).
 *
 * `position` is the block's top-left; the layout carries the first
 * baseline, `position.y + size * ASCENT_FRACTION`
 * (`activity-renderer-shapes.ts#centeredFirstBaselineY`), so the top is
 * recovered from it. A `<back:color>` stays in the creole label
 * (`CommandArrow3.java:61-71`), whose `AtomText` back colour becomes the
 * `<text filter>` flood (`SvgGraphics.java:732-735`).
 */
function renderEdgeLabel(edge: ActivityEdgeGeo, theme: Theme, labelDx = 0): string {
  const layout = edgeLabelLayout(edge, theme);
  if (layout === undefined) return '';
  const { lines, size, x, baselineY } = layout;
  const label = lines.join('\n');
  const fc = activityTextFontConfiguration(theme, size, 'arrow');
  // aae T4: each draw at its own compressed point (`UGraphicCompressOnXorY.java:107-116`).
  const tb = withTitleShapeDeltas(edgeLabelBlock(label, theme, edge.labelWrapped === true), edge.labelShapeDeltas);
  return drawActivityTextBlock(tb, { x: x + labelDx, y: baselineY - size * ASCENT_FRACTION }, theme, fc);
}

/**
 * The edge path, drawn as ONE `<line>` PER SEGMENT -- never one `<polyline>`
 * and never one `<path>`. The matching `emphasize` segment's arrowhead is
 * interleaved INTO this same loop, drawn immediately before that segment's
 * own line -- never before the whole run, never after it.
 *
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/Worm.java:134-183.
 * `Worm#drawInternalOneColor` walks its own points with
 * `for (int i = 0; i < size() - 1; i++)` (`:134`), taking `getPoint(i)` and
 * `getPoint(i + 1)` as one `XLine2D` per iteration. Per iteration (`:138-143`):
 * `if (drawn == false && emphasizeDirection != null &&
 * Direction.fromVector(p1, p2) == emphasizeDirection) { drawLine(ug, line,
 * emphasizeDirection); drawn = true; } else { drawLine(ug, line, null); }`
 * -- `drawn` latches after the FIRST match, so later segments sharing the
 * same direction draw no decoration. `drawLine`'s own body (`:178-184`)
 * draws the passed-`direction` arrowhead at the segment's midpoint BEFORE
 * `ug.draw(new ULine(x2 - x1, y2 - y1))` -- one `ULine` per segment, no
 * aggregate shape anywhere in the call. `DriverLineSvg#draw`
 * (`klimt/drawing/svg/DriverLineSvg.java:54`) renders each one as a single
 * `<line>`.
 *
 * Upstream could not emit a `<polyline>` here even if `Worm` asked it to:
 * `klimt/drawing/svg/` ships `DriverLineSvg`, `DriverPolygonSvg`,
 * `DriverEllipseSvg`, `DriverPathSvg`, `DriverRectangleSvg` and others, and
 * NO `DriverPolylineSvg` -- the only `polyline` tokens under
 * `src/main/java/net/` are in the sprite-reading SVG parser
 * (`svg/parser/SvgSaxParser.java`), the TeaVM backend, graphviz's
 * `splines=polyline` attribute (`dot/DotSplines.java`) and the
 * `linetype polyline` skinparam. There is no polyline in the SVG driver set
 * at all.
 *
 * `<path>` is equally wrong: `DriverPathSvg` exists, but `Worm` never
 * constructs a `UPath` (D1).
 *
 * This makes activity SVGs LARGER, deliberately (D9). Upstream ships two
 * "reduce SVG output size" commits inside the current pin range
 * (`ba68279df92`, `4f3a0dcc63b`, both on `SvgGraphics.java`) and STILL emits
 * one `ULine` per segment -- per-segment lines are what an output-size-
 * conscious upstream chose. Do not re-introduce a polyline "optimisation".
 *
 * Direction classification (including the diagonal/zero-length cases
 * upstream's `Worm` cannot produce) reuses {@link arrowDirection}'s ported
 * `Direction.fromVector` (`utils/Direction.java:110-128`).
 *
 * `colors.line`/`colors.head` are bundled into one param (rather than two
 * strings) to stay under this file's 5-param complexity limit now that
 * T2c's `ArrowHeadColor` split the line's `LineColor` from the decoration's
 * own `HeadColor` (`Worm.java:126-127` vs `:153-154` -- two DIFFERENT
 * `ug.apply` colors, never the same variable upstream either).
 */
/**
 * b3/T3a (family C/EMMID): `emphasis.at` -- when present -- is the
 * PRE-compression segment midpoint, already mapped through `ct()` on
 * each axis by `compress-geometry.ts#withEmphasizeAnchor`/`transformEdge`
 * (`ActivityEdgeGeo.emphasizeAt`'s own doc). Drawn via {@link DIR_VECTOR}
 * rather than the segment's own (possibly-compressed) `dx, dy` -- the
 * direction is already known (`emphasis.dir`), and `arrowTip`'s own
 * `arrowDirection(dx, dy)` call only ever needs to recover that SAME
 * `dir` back out of whatever vector it is given.
 */
function renderEdgeSegments(
  pts: ReadonlyArray<{ x: number; y: number }>,
  colors: { line: Paint; head: Paint },
  stroke: LineStroke,
  emphasis: { dir: ArrowDir; at: { x: number; y: number } | undefined } | undefined,
  theme: Theme,
): string {
  let out = '';
  let emphasisDrawn = false;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    if (!emphasisDrawn && emphasis !== undefined && arrowDirection(dx, dy) === emphasis.dir) {
      const anchor = emphasis.at ?? { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      // EMPH-STROKE (add4-T2e): `drawLine(ug, line, emphasizeDirection)`
      // (`Worm.java:139,177-181`) draws `arrows.asTo(direction)` through the
      // SAME `ug` the segment lines use -- `arrowColor` fore + back
      // (`:126-127`) and the worm's own stroke (`:128-131`). The
      // `arrowHeadColor` / `UStroke.simple()` re-applies (`:152-166`) come
      // AFTER the loop and reach the start/end decorations only.
      out += arrowTip(anchor, DIR_VECTOR[emphasis.dir], colors.line, theme, stroke);
      emphasisDrawn = true;
    }
    const dash = stroke.dash === undefined ? {} : { strokeDasharray: stroke.dash };
    out +=
      colors.line === PAINT_NONE
        ? orderedLine(p1.x, p1.y, p2.x, p2.y, { stroke: colors.line })
        : orderedLine(p1.x, p1.y, p2.x, p2.y, { stroke: colors.line, strokeWidth: stroke.width, ...dash });
  }
  return out;
}

/** Canonical unit vector per {@link ArrowDir}, so {@link arrowTip}'s own
 *  `arrowDirection(dx, dy)` recomputes the SAME `dir` a `midArrowAt` point
 *  already names -- D4, `ActivityEdgeGeo.midArrowAt`. */
const DIR_VECTOR: Record<ArrowDir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

/** D4: the extra arrowhead a translate shape places at its own point,
 *  split out of {@link renderEdge} to keep that function under the file's
 *  NLOC limit. Draws in the decoration's own `HeadColor` (T2c), never the
 *  line's `LineColor` -- there is no line segment at a mid-arrow point to
 *  draw in the other color. */
function renderMidArrow(midArrowAt: { x: number; y: number; dir: ArrowDir }, headColor: Paint, theme: Theme): string {
  const { x, y, dir } = midArrowAt;
  return arrowTip({ x, y }, DIR_VECTOR[dir], headColor, theme);
}

/**
 * One worm copy (`Worm#drawInternalOneColor`, `Worm.java:119-172`): its segments, then its end decoration,
 * both in this copy's own colour and stroke. A rainbow copy's emphasize arrowhead sits at the midpoint of
 * its own (moved) segment, so the pre-compression anchor shifts with it.
 */
function renderEdgeCopy(
  edge: ActivityEdgeGeo,
  copy: WormCopy,
  emphasis: { dir: ArrowDir; at: { x: number; y: number } | undefined } | undefined,
  theme: Theme,
): string {
  const { look } = copy;
  if (look.invisible) return '';
  const shifted = emphasis === undefined ? undefined : shiftEmphasis(emphasis, edge.points, copy.points);
  const segments = renderEdgeSegments(copy.points, look, look.stroke, shifted, theme);

  // Terminal arrowhead, drawn AFTER the full segment loop (`Worm.java:134-171`). Direction is second-to-last
  // point to last, skipping a zero-length last segment: upstream draws the end decoration whatever that
  // segment's length (`:161-168`, no length test; `edgeDecorationVector`'s own doc). `edge.arrowhead === false`
  // mirrors a `null` end decoration.
  const last = copy.points[copy.points.length - 1]!;
  const vector = edgeDecorationVector(edge);
  const arrow = edge.arrowhead === false || vector === undefined ? '' : arrowTip(last, vector, look.head, theme);
  return segments + arrow;
}

/** The emphasize anchor moved by however far the copy's matching segment midpoint moved. */
function shiftEmphasis(
  emphasis: { dir: ArrowDir; at: { x: number; y: number } | undefined },
  base: ReadonlyArray<{ x: number; y: number }>,
  copy: ReadonlyArray<{ x: number; y: number }>,
): { dir: ArrowDir; at: { x: number; y: number } | undefined } {
  if (emphasis.at === undefined || base === copy) return emphasis;
  for (let i = 0; i < base.length - 1; i++) {
    if (arrowDirection(base[i + 1]!.x - base[i]!.x, base[i + 1]!.y - base[i]!.y) !== emphasis.dir) continue;
    const dx = (copy[i]!.x + copy[i + 1]!.x - base[i]!.x - base[i + 1]!.x) / 2;
    const dy = (copy[i]!.y + copy[i + 1]!.y - base[i]!.y - base[i + 1]!.y) / 2;
    return { dir: emphasis.dir, at: { x: emphasis.at.x + dx, y: emphasis.at.y + dy } };
  }
  return emphasis;
}

/**
 * `Snake#drawInternal` (`Snake.java:189-198`): every worm copy of the edge in order (`activity-rainbow.ts`),
 * then the label once, shifted by the rainbow's `getTextTranslate` (`:222-223`). The `emphasize` arrowhead
 * (`Snake#emphasizeDirection`, D6) is interleaved INTO each copy's segment run, immediately before its
 * matching segment's own line -- `renderEdgeSegments`' own doc quotes the `Worm.java:138-143` loop body.
 * D4/T3h: `edge.midArrowAt` is drawn by `renderCrossLaneDecorations`.
 */
function renderEdge(edge: ActivityEdgeGeo, theme: Theme): string {
  if (edge.points.length < 2) return '';
  const plan = planEdgeDraw(edge, theme);
  const emphasis = edge.emphasize === undefined ? undefined : { dir: edge.emphasize, at: edge.emphasizeAt };
  let out = '';
  for (const copy of plan.copies) out += renderEdgeCopy(edge, copy, emphasis, theme);
  return out + renderEdgeLabel(edge, theme, plan.labelDx);
}

/**
 * T3h (row XLANE, `ruzica-16-deli877`/`nikivo-06-kaxa873`/`kijazo-83-
 * kipu485`): the ONE non-`Snake` immediate decoration an activity render
 * can emit outside its own edge's deferred line -- `ActivityEdgeGeo
 * .midArrowAt`, set only by `swimlane-loop-translate-while.ts#routeWhileBack`
 * for a while-loop back edge that crosses swimlanes.
 *
 * `Swimlanes.java:252` wraps the WHOLE document render in one
 * `UGraphicForSnake`: `draw(UShape)` (`svek/UGraphicForSnake.java:137-144`)
 * queues every `Snake` (`addPendingSnake`) and draws every OTHER shape
 * immediately; `drawWhenSwimlanes` (`:318-356`) then runs the per-lane
 * content pass for every lane (`:328-347`), THEN the single cross-lane
 * `Cross` pass (`:350-351`), THEN `cross.flushUg()` (`:352`, draining every
 * queued `Snake` -- same-lane AND cross-lane -- in queue order), THEN
 * `drawTitles` (`:354`) last. `FtileWhile.ConnectionBackSimple
 * #drawTranslate` (`:277-308`, reached ONLY via `ConnectionCross
 * .java:63`, itself constructed ONLY inside `Swimlanes$Cross`, which exists
 * ONLY when `swimlanes().size() > 1`) queues its own line
 * (`ug.draw(snake)`, `:302`) and THEN draws the loop's up-arrow decoration
 * immediately (`ug.apply(...).draw(skinParam().arrows().asToUp())`,
 * `:307`) -- a plain `UPolygon` draw, never wrapped in a `Snake`, so it
 * emits right there in the Cross pass, well before the final flush drains
 * ITS OWN edge's line. No other `drawTranslate` override in the codebase
 * (`FtileRepeat`, `FtileIfWithLinks`, `FtileSwitchWithManyLinks`, the
 * `Parallel*` builders) draws a shape outside its `Snake.create(...)`
 * call -- confirmed by reading each one; their own `UPolygon`s are only
 * ever the `Snake`'s end-decoration argument, so they stay deferred with
 * everything else. That makes this the ONLY port-side carrier
 * (`ActivityEdgeGeo.midArrowAt`) of a decoration needing this split.
 *
 * Verified against `kijazo-83-kipu485`'s own element dump: jar's up-arrow
 * polygon sits at index `[17]`, immediately after the per-lane content
 * (`renderSwimlaneChrome`'s own output) and before the first deferred
 * `<line>` of the edges batch; our pre-fix render placed the same polygon
 * at `[38]`, inside its own edge's atomic `renderEdge` unit, bundled with
 * (and after) that edge's own terminal arrow. This function reproduces the
 * jar's placement: called once, between `renderSwimlaneChrome`'s per-lane
 * content and the edges loop below -- the exact position the Cross pass's
 * immediate draws occupy, before `cross.flushUg()`'s batch. A no-op
 * (returns `''`) in a diagram with no cross-lane while-loop back edge,
 * which is the only producer of `midArrowAt` (`routeWhileBack`'s own doc);
 * harmless to call unconditionally, incl. the zero/one-lane case where
 * `midArrowAt` structurally never appears (`routeWhileBack` is only
 * reachable through swimlane-translate routing).
 */
function renderCrossLaneDecorations(geo: ActivityGeometry, theme: Theme): string {
  const headColor = activityArrowHeadColor(theme);
  let out = '';
  for (const edge of geo.edges) {
    if (edge.midArrowAt !== undefined) {
      out += renderMidArrow(edge.midArrowAt, headColor, theme);
    }
  }
  return out;
}

/**
 * T3j (journal row 36) / b3-T3a (family E): the RAW (pre-margin, pre-floor)
 * dims chrome centres against -- `svek/DecorateEntityImage.java:144-150`'s
 * `getTextX` aligns title/header/footer text against this exact un-floored
 * span, not the floored `totalWidth`/`totalHeight`. `geo.rawWidth`/
 * `rawHeight` (`canvas-origin.ts#computeCanvasOrigin`'s own `ink +
 * RECENTRED_ENLARGE`, the SAME smaller pre-document-margin padding term
 * `activity-layout-constants.ts#RECENTRED_ENLARGE`'s own doc cites) now
 * carries that value exactly (`ActivityGeometry.rawWidth`'s own doc) --
 * T3j's own margin-subtraction fallback (`totalWidth/Height - margin`,
 * which loses the ink span's fractional part whenever it does not already
 * land on the integer grid) is kept only for hand-built `ActivityGeometry`
 * test fixtures that bypass `finalizeGeometry` and so never populate it.
 */
function preChromeDims(geo: ActivityGeometry, theme: Theme): { width: number; height: number } {
  if (geo.rawWidth !== undefined && geo.rawHeight !== undefined) {
    return { width: geo.rawWidth, height: geo.rawHeight };
  }
  const m = activityDocumentMargin(theme);
  return {
    width: geo.totalWidth - (m.left + m.right + SVG_CANVAS_CEIL),
    height: geo.totalHeight - (m.top + m.bottom + SVG_CANVAS_CEIL),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Render an activity diagram geometry into an SVG string.
 *
 * Draw order (D5 of `plans/activity-swimlane-rendering/decisions.md`):
 * with chrome (`swimlanes.length > 1`), the band/per-lane-nodes/dividers
 * come from `renderSwimlaneChrome` (`activity-renderer-swimlanes.ts`),
 * then any cross-lane immediate decoration (T3h, `renderCrossLaneDecorations`
 * -- the Cross pass, before the deferred-`Snake` flush), then every edge,
 * then titles LAST. With zero or one lane there is no chrome to draw
 * (`Swimlanes.java:275`) and the output is the plain node-then-edge order,
 * byte-identical to a diagram with no swimlanes.
 */
export function renderActivity(geo: ActivityGeometry, skinTheme: Theme): RenderFragment & SvgDimensionStyleFlag {
  // unwind2-S11: the layout's `sprite` map (`layoutActivity`), so the draw
  // resolves a label's `<$sprite>` exactly as the sizer did.
  const spriteTheme = geo.sprites === undefined ? skinTheme : { ...skinTheme, sprites: geo.sprites };
  // isw-T2-act F1: draw through the layout's own bounder (`Swimlanes.java:239,246`).
  const measured = geo.measurer === undefined ? spriteTheme : withActivityMeasurer(spriteTheme, geo.measurer);
  const measuredTheme = withSeparationSpace(measured, geo.colorArrowSeparationSpace);
  // ubt-T2a: `SvgGraphics#ensureVisible` over every drawn text block (`activity-draw-extent.ts`).
  const drawExtent = { maxX: 0, maxY: 0 };
  const theme = withActivityDrawExtent(measuredTheme, drawExtent);
  // isw-T2c-scale: scaled => formatted once, by the scale pass (SvgGraphics.java:468-475).
  const deferred = geo.exportScaled === true;
  const body = withDeferredFormat(deferred, () => drawActivityBody(geo, theme));
  const raw = preChromeDims(geo, theme);
  return {
    ...(deferred ? { numbersDeferred: true as const } : {}),
    // add4-T3d: `TitledDiagram#muteColorMapper` maps EVERY drawn colour
    // (`ColorMapper.java:80-91`), applied once to the assembled body.
    body: applyColorMapperToFragment(body, colorMapperOf(theme)),
    width: geo.totalWidth,
    height: geo.totalHeight,
    // ubt-T2a: the fold every composer shifts with the body; `finalizeActivityFragment` canvases on it.
    ...(drawExtent.maxX > 0 ? { drawnMaxX: drawExtent.maxX, drawnMaxY: drawExtent.maxY } : {}),
    // smc-T3a: the root background through the same mapper (`SvgGraphics.java:181-182`).
    background: mapDocumentBackground(theme.colors.background, colorMapperOf(theme)),
    // T2d-a pass 2 (row DOCGRAD): `skinparam backgroundColor <c1>-<c2>` --
    // see `theme.colors.backgroundGradient`'s own doc comment. Omitted
    // entirely (not `undefined`, `exactOptionalPropertyTypes`) for the
    // common case, mirroring `preserveAspectRatio` below.
    ...(theme.colors.backgroundGradient !== undefined ? { backgroundGradient: theme.colors.backgroundGradient } : {}),
    diagramType: DIAGRAM_TYPE_ACTIVITY,
    ...diagramBorderOf(theme),
    // `SvgGraphics#manageShadow`: the one shadow filter, once a shadowed box is drawn (`activity-shadow.ts`).
    ...(anyShadowed(geo.nodes, theme) ? { extraDefs: activityShadowFilterDef() } : {}),
    // lad-T2a: `TextBlockExporter.java:306-307` -- `skinparam lengthAdjust`; spread
    // only when set so unset output stays byte-identical (D4).
    ...(theme.lengthAdjust !== undefined ? { lengthAdjust: theme.lengthAdjust } : {}),
    // sds T2: `TextBlockExporter.java:418-421` -- `skinParam.svgDimensionStyle()` on the `SvgOption`; `false` drops
    // the root `style`/`width`/`height` (`SvgGraphics.java:795-799`). The shell's spread carries it (D1).
    ...(theme.svgDimensionStyle === false ? { svgDimensionStyle: false as const } : {}),
    // T3j: `index.ts#applyAnnotationChrome`'s activity branch undoes the
    // document-margin shift baked into `body` above, composes chrome around
    // the result at these RAW dims, then re-applies the margin to the
    // chrome-decorated whole -- see `preChromeDims`'s own doc comment for
    // the exact inverse this subtracts.
    preChromeWidth: raw.width,
    preChromeHeight: raw.height,
    // add2 T3e (family G): `theme.preserveAspectRatio` (`core/theme-root-
    // fields.ts`) forwarded verbatim -- `RenderFragment.preserveAspectRatio`
    // reaches `document-shell.ts#assembleDocumentShell` unchanged (add2 T2d
    // plumbing; this is the first producer to set it). Omitted entirely
    // (not `undefined`, `exactOptionalPropertyTypes`) when no `skinparam
    // preserveAspectRatio` was declared, which already takes
    // `DEFAULT_PRESERVE_ASPECT_RATIO` ('none') at that consumer.
    ...(theme.preserveAspectRatio !== undefined ? { preserveAspectRatio: theme.preserveAspectRatio } : {}),
  };
}

/** {@link renderActivity}'s draw, in its documented order. */
function drawActivityBody(geo: ActivityGeometry, theme: Theme): string {
  const children: string[] = [];

  // NO background rect here: the jar paints it from `SvgGraphics`'s
  // constructor, guarded (`SvgGraphics.java:186-192`: white, black and
  // transparent paint nothing) and sized to the FINAL canvas -- both in
  // `core/assemble-svg-activity.ts#finalizeActivityFragment`. The colour
  // still reaches the root `style` (`SvgGraphics.java:805-806`).
  const hasChrome = geo.swimlanes.length > 1;

  if (hasChrome) {
    children.push(renderSwimlaneChrome(geo, theme));
  } else {
    // add4-T3d: `TextBlockInterceptorUDrawable` (single lane only,
    // `Swimlanes.java:251-258`) -- goto lines drawn as the nodes are.
    children.push(...renderNodesDispatchingGotos(geo.nodes, theme));
  }

  // T3h: `Swimlanes.java:350-352`'s Cross pass draws a cross-lane
  // connection's own non-`Snake` decoration immediately, BEFORE
  // `cross.flushUg()` drains every deferred `Snake` below -- see
  // `renderCrossLaneDecorations`'s own doc.
  children.push(renderCrossLaneDecorations(geo, theme));

  for (const edge of geo.edges) {
    children.push(renderEdge(edge, theme));
  }

  if (hasChrome) {
    children.push(renderSwimlaneTitles(geo, theme));
  }

  return children.join('');
}
