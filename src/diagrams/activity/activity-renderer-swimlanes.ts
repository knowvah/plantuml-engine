/**
 * Swimlane chrome: dividers, the transparent title band, and the floating
 * per-lane titles. Split out of `renderer.ts` (file-length cap); called
 * once from `drawActivityBody` when `geo.swimlanes.length > 1`
 * (`Swimlanes.java:275`'s own `size() > 1` guard -- a single lane draws
 * nothing).
 *
 * Draw order mirrors `Swimlanes#drawWhenSwimlanes` (`:318-356`, D5 of
 * `plans/activity-swimlane-rendering/decisions.md`): the band, then for
 * each lane its own nodes followed by that lane's LEFT divider, then the
 * trailing (rightmost) divider, then every edge (unchanged, drawn by
 * `drawActivityBody` itself), then titles LAST.
 *
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/Swimlanes.java
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/LaneDivider.java
 */

import type { ActivityGeometry, ActivityNodeGeo } from './layout/tile-layout.js';
import type { Theme } from '../../core/theme.js';
import { parseColor } from '../../core/paint.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { drawNode } from './activity-renderer-shapes.js';
import { drawUrlRuns } from './activity-node-urls.js';
import { drawActivityTextBlock, drawLine, drawOwned, drawRect } from './activity-ug.js';
import { swimlaneTitleBlock } from './layout/swimlane-title.js';
import { klimtStringBounder } from './activity-creole-sheet.js';
import { activityMeasurer } from './activity-string-bounder.js';

import { swimlaneBorderColor, swimlaneBorderThickness, swimlaneHeaderBackground } from './activity-style-defaults.js';

/**
 * The transparent (or user-coloured) title-band rect (D3). Emits
 * `fill="none"` when no `SwimlaneTitleBackgroundColor` override resolves,
 * matching `drawEdgeLabel`'s own `stroke: 'none'` "paint nothing"
 * convention rather than a resolved `#00000000`.
 *
 * When a real override IS resolved, upstream's own paint call draws the
 * SAME colour as both fill and stroke: `drawTitlesBackground`
 * (`Swimlanes.java:358-366`) is `ug.apply(UTranslate.dx(5))
 * .apply(color.bg()).apply(color).draw(back)` -- `.apply(color.bg())` sets
 * the rect's background (fill), `.apply(color)` sets its foreground
 * (stroke) to the IDENTICAL `HColor`, at the UGraphic default line
 * thickness (1).
 */
function drawSwimlaneBand(ug: UGraphic, geo: ActivityGeometry, theme: Theme): void {
  if (geo.swimlaneBand === undefined) return;
  const color = swimlaneHeaderBackground(theme);
  const paint = color === 'none' ? { fill: color, stroke: 'none' } : { fill: color, stroke: color, strokeWidth: 1 };
  drawRect(ug, geo.swimlaneBand, paint);
}

/**
 * O (add2 T3i): the `|#color|name|` background rect, drawn BEFORE the
 * lane's own node content (`Swimlanes.java:332-340`, inside the SAME
 * per-lane loop {@link drawSwimlaneChrome} mirrors) -- `lane.x`/
 * `lane.width` already match the jar's `xpos - divider1.getX2()` /
 * `actualWidth + divider1.getX2() + divider2.getX1()` exactly (verified
 * against `cejupe-34-muti621`'s oracle SVG, both divider lines land on
 * this lane's own `x`/`x + width`), and `y1`/`y2` the SAME divider
 * Y-range the lane's own divider line draws at just below.
 */
function drawSwimlaneBackground(
  ug: UGraphic,
  lane: ActivityGeometry['swimlanes'][number],
  y1: number,
  y2: number,
): void {
  if (lane.background === undefined) return;
  const back = parseColor(lane.background); // `HColorSet.java:109-116`: an inline `|#a-b|` is a gradient too.
  const box = { x: lane.x, y: y1, width: lane.width, height: y2 - y1 };
  drawRect(ug, box, { fill: back, stroke: back, strokeWidth: 1 });
}

/** Every lane boundary X, INCLUDING both outer edges -- `n + 1` dividers
 *  for `n` lanes (`Swimlanes.java:318-350`'s own loop over
 *  `swimlanesSpecial()`, which has one more entry than `swimlanes()`). */
/** The span of a geometry whose lanes are not drawn: the layout sets the dividers with the band. */
const NO_SPAN = { y1: 0, y2: 0 };

/** A lane on the page: from the top of the title band to the foot of the dividers. */
export function laneBox(
  lane: ActivityGeometry['swimlanes'][number],
  geo: Pick<ActivityGeometry, 'swimlaneDividerY'>,
): { x: number; y: number; width: number; height: number } {
  const { y1, y2 } = geo.swimlaneDividerY ?? NO_SPAN;
  return { x: lane.x, y: y1, width: lane.width, height: y2 - y1 };
}

function dividerXs(swimlanes: ActivityGeometry['swimlanes']): number[] {
  const xs = swimlanes.map((s) => s.x);
  const last = swimlanes[swimlanes.length - 1]!;
  xs.push(last.x + last.width);
  return xs;
}

/** Buckets `geo.nodes` by their own `swimlane` field, preserving each
 *  bucket's relative order. A node with no matching lane (should not
 *  occur once lanes exist -- T5 inherits a lane for every AST-derived
 *  tile) is returned separately so it is still drawn, just not
 *  interleaved with a divider. */
function bucketNodesByLane(geo: ActivityGeometry): {
  before: ActivityNodeGeo[];
  byLane: Map<string, ActivityNodeGeo[]>;
} {
  const byLane = new Map<string, ActivityNodeGeo[]>();
  for (const lane of geo.swimlanes) byLane.set(lane.name, []);
  const before: ActivityNodeGeo[] = [];
  for (const node of geo.nodes) {
    const bucket = node.swimlane !== undefined ? byLane.get(node.swimlane) : undefined;
    if (bucket !== undefined) bucket.push(node);
    else before.push(node);
  }
  return { before, byLane };
}

/**
 * Band, then per-lane nodes interleaved with that lane's own LEFT
 * divider, then the trailing divider (`Swimlanes.java:318-350`). Edges and
 * titles are drawn separately by `drawActivityBody` (D5): edges after every
 * divider, titles last.
 */
/** Each node drawn, with `FtileWithUrl` runs inside their link ({@link drawUrlRuns}). */
function drawNodeRuns(ug: UGraphic, nodes: readonly ActivityNodeGeo[], theme: Theme): void {
  drawUrlRuns(ug, nodes, theme, (node) => drawNode(ug, node, theme));
}

export function drawSwimlaneChrome(ug: UGraphic, geo: ActivityGeometry, theme: Theme): void {
  drawSwimlaneBand(ug, geo, theme);
  if (geo.swimlaneDividerY === undefined) return;
  const { y1, y2 } = geo.swimlaneDividerY;
  const ink = { stroke: swimlaneBorderColor(theme), strokeWidth: swimlaneBorderThickness(theme) };
  const { before, byLane } = bucketNodesByLane(geo);

  drawNodeRuns(ug, before, theme);
  for (const lane of geo.swimlanes) {
    drawOwned(ug, lane.xdotOwner, laneBox(lane, geo), () => drawSwimlaneBackground(ug, lane, y1, y2));
    drawNodeRuns(ug, byLane.get(lane.name) ?? [], theme);
    drawLine(ug, { x: lane.x, y: y1 }, { x: lane.x, y: y2 }, ink);
  }
  const xs = dividerXs(geo.swimlanes);
  const last = xs[xs.length - 1]!;
  drawLine(ug, { x: last, y: y1 }, { x: last, y: y2 }, ink);
}

/**
 * Lane titles, drawn LAST (D5) -- `Swimlanes#drawTitles` (`:369-377`) via
 * `CenteredText` (`klimt/compress/UGraphicCompressOnXorY.java:100-112`):
 * LEFT-ALIGNED text at `contentX + (contentWidth - textWidth) / 2`, never
 * `text-anchor="middle"`, not bold (the root `swimlane { }` block declares
 * no `FontStyle`). `contentX`/`contentWidth`/`titleWidth` are T5's own
 * `SwimlaneGeo` fields, already measured at layout time.
 */
/** The lane's raw title creole -- its `|name|LABEL` display, else its name
 *  (`Swimlane.java:60,74-80`). */
function laneTitleSource(lane: ActivityGeometry['swimlanes'][number]): string {
  return lane.display ?? lane.name;
}

export function drawSwimlaneTitles(ug: UGraphic, geo: ActivityGeometry, theme: Theme): void {
  if (geo.swimlaneBand === undefined) return;
  for (const lane of geo.swimlanes) {
    // `Swimlanes#getTitle` (`Swimlanes.java:285-293`): `create9(fc, LEFT,
    // skinParam, wrap)` -- the display's default FULL creole Sheet, where a
    // `[[url label]]` is a real `<a>`-wrapped run in the swimlane style's
    // hyperlink colour (SLURL, add4-T3gates).
    const { tb, fc } = swimlaneTitleBlock(laneTitleSource(lane), theme, lane.actualWidth ?? lane.width);
    const bounder = klimtStringBounder(activityMeasurer(theme), fc);
    // `UGraphicCompressOnXorY.java:100-112` (CenteredText): `pos =
    // (realSpaceWidth - textWidth) / 2` past the lane's content left.
    const contentX = lane.contentX ?? lane.x;
    const contentWidth = lane.contentWidth ?? lane.width;
    const pos = (contentWidth - tb.calculateDimension(bounder).getWidth()) / 2;
    const at = { x: contentX + pos, y: geo.swimlaneBand.y };
    drawOwned(ug, lane.xdotOwner, laneBox(lane, geo), () => drawActivityTextBlock(ug, tb, at, fc.family));
  }
}
