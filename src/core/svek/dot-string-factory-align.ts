/**
 * `DotStringFactory#alignEdgesAtLabelNodes` and its helpers: under `splines=ortho`, the two lines through a
 * `transition_…` label node are rebuilt with right-angle corners so they meet at the node's centre x. State's
 * node-style
 * labels are such nodes; a description's are named `edge_label_…` (`CommandLinkElement.java:459`), so they are not.
 *
 * A path is the solved control-point list (`1 + 3n` points, shared ends): `DotPath#getStartPoint` is its first point,
 * `getEndPoint` its last, and `DotPath.fromBeziers` flattens each cubic's control points after the first start.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/DotStringFactory.java:496-662
 */
import type { Bibliotekon } from './Bibliotekon.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import type { SvekNode } from './SvekNode.js';

type Point = { readonly x: number; readonly y: number };

/** The label-node entity name prefix. @see DotStringFactory.java:504 */
const LABEL_NODE_PREFIX = 'transition_';
/** `xDiff < 5.0`: already aligned. @see DotStringFactory.java:579 */
const ALIGNED_X = 5.0;
/** `yGap > 30.0`: not connected through this label. @see DotStringFactory.java:584 */
const MAX_Y_GAP = 30.0;
/** `Math.abs(... - targetX) < 1.0`: no corner needed. @see DotStringFactory.java:613 */
const NO_CORNER_X = 1.0;
/** The vertical run before (incoming) or after (outgoing) the horizontal jog. @see DotStringFactory.java:626, 641 */
const JOG_OFFSET = 20;

/** `new XCubicCurve2D(x1, y1, x1, y1, x2, y2, x2, y2)`: a straight cubic, as its three control points after the start. */
function straight(from: Point, to: Point): Point[] {
  return [
    { x: from.x, y: from.y },
    { x: to.x, y: to.y },
    { x: to.x, y: to.y },
  ];
}

/**
 * The corner path through `targetX`, or `undefined` when both ends already sit on it.
 * @see DotStringFactory.java:604-662
 */
export function rebuildPathWithCorner(
  start: Point,
  end: Point,
  targetX: number,
  isIncoming: boolean,
): Point[] | undefined {
  if (Math.abs(start.x - targetX) < NO_CORNER_X && Math.abs(end.x - targetX) < NO_CORNER_X) return undefined;

  if (isIncoming) {
    const horizontalY = end.y - JOG_OFFSET;
    const a = { x: start.x, y: horizontalY };
    const b = { x: targetX, y: horizontalY };
    const c = { x: targetX, y: end.y };
    return [{ x: start.x, y: start.y }, ...straight(start, a), ...straight(a, b), ...straight(b, c)];
  }
  const horizontalY = start.y + JOG_OFFSET;
  const s = { x: targetX, y: start.y };
  const a = { x: targetX, y: horizontalY };
  const b = { x: end.x, y: horizontalY };
  const c = { x: end.x, y: end.y };
  return [s, ...straight(s, a), ...straight(a, b), ...straight(b, c)];
}

function pathOf(line: SvekEdgeLine): readonly Point[] | undefined {
  return line.getSolved()?.points;
}

/** @see DotStringFactory.java:560-602 */
function insertCornersForAlignment(edgeIn: SvekEdgeLine, edgeOut: SvekEdgeLine, labelNode: SvekNode): void {
  const pathIn = pathOf(edgeIn);
  const pathOut = pathOf(edgeOut);
  if (pathIn === undefined || pathOut === undefined) return;

  const labelCenterX = labelNode.getMinX() + labelNode.getWidth() / 2.0;
  const inEnd = pathIn[pathIn.length - 1]!;
  const outStart = pathOut[0]!;
  if (Math.abs(inEnd.x - outStart.x) < ALIGNED_X) return;
  if (Math.abs(inEnd.y - outStart.y) > MAX_Y_GAP) return;

  const newPathIn = rebuildPathWithCorner(pathIn[0]!, inEnd, labelCenterX, true);
  if (newPathIn !== undefined) edgeIn.replaceDotPath(newPathIn);

  const newPathOut = rebuildPathWithCorner(outStart, pathOut[pathOut.length - 1]!, labelCenterX, false);
  if (newPathOut !== undefined) edgeOut.replaceDotPath(newPathOut);
}

/** @see DotStringFactory.java:517-555 */
function alignEdgesThroughLabel(bibliotekon: Bibliotekon, labelNode: SvekNode): void {
  const connected = bibliotekon.getAllLineConnectedTo(bibliotekon.getLeaf(labelNode));
  if (connected.length !== 2) return;

  const [edge0, edge1] = connected;
  if (edge0 === undefined || edge1 === undefined) return;
  const path0 = pathOf(edge0);
  if (path0 === undefined || pathOf(edge1) === undefined) return;

  const labelCenterY = labelNode.getMinY() + labelNode.getHeight() / 2.0;
  const edge0EndY = path0[path0.length - 1]!.y;
  const edge0StartY = path0[0]!.y;
  if (Math.abs(edge0EndY - labelCenterY) < Math.abs(edge0StartY - labelCenterY))
    insertCornersForAlignment(edge0, edge1, labelNode);
  else insertCornersForAlignment(edge1, edge0, labelNode);
}

/** @see DotStringFactory.java:496-512 */
export function alignEdgesAtLabelNodes(bibliotekon: Bibliotekon): void {
  const labelNodes = bibliotekon
    .allNodes()
    .filter((node) => bibliotekon.getLeaf(node).getName().startsWith(LABEL_NODE_PREFIX));
  for (const labelNode of labelNodes) alignEdgesThroughLabel(bibliotekon, labelNode);
}
