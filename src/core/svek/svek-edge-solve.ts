/**
 * `SvekEdge#solveLine`, as the seam answers it: the spline comes from the `DotLayoutResult` edge (read by
 * `graph-layout-svek-read.ts`, not from SVG text, sdc D2), trimmed by `DotPath#simulateCompound` to the `ltail`/`lhead`
 * cluster box when an end is a group's special point, the tail first. The label and the tail/head label positions
 * are the table centres the layout reports; the drawing half takes their corners from them.
 *
 * The node-distance reversal before `simulateCompound` ({@link orientedLine}) needs two `SvekNode`s, so it never applies
 * to a cluster end. Moved from `activity-legacy/layout-geometry.ts#edgesOf`/`simulateCompound` (sdc T5).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:641-824
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/shape/DotPath.java:418-485
 */
import type { DotLayoutResult } from '../graph-layout-result.types.js';
import { clipSplineEnd, clipSplineStart } from '../spline-clip.js';
import type { ClusterLayout } from './cluster-layout.js';
import type { RectangleArea } from './FrontierCalculator.js';
import { IllegalStateException } from '../real/AbstractReal.js';

type LayoutEdge = DotLayoutResult['edges'][number];

/** The solved spline (control points) and the layout's label and end-label centres. */
export type SolvedLine = Omit<LayoutEdge, 'id'>;

/** The box `simulateCompound` clips against: the cluster's solved `RectangleArea`. */
function boxOf(cluster: ClusterLayout): { x: number; y: number; width: number; height: number } {
  const box = cluster.getRectangleArea();
  if (box === undefined) throw new IllegalStateException('IllegalStateException: the cluster is not solved');
  return { x: box.x, y: box.y, width: box.width, height: box.height };
}

/** @see SvekEdge.java:641-672, DotPath.java:418-485 */
function simulateCompound(
  points: readonly { x: number; y: number }[],
  ltail: ClusterLayout | undefined,
  lhead: ClusterLayout | undefined,
): { x: number; y: number }[] {
  let clipped = [...points];
  if (ltail !== undefined) clipped = clipSplineStart(clipped, boxOf(ltail));
  if (lhead !== undefined) clipped = clipSplineEnd(clipped, boxOf(lhead));
  return clipped;
}

type Point = LayoutEdge['points'][number];

function distance(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function centerOf(area: RectangleArea): Point {
  return { x: (area.minX + area.maxX) / 2, y: (area.minY + area.maxY) / 2 };
}

/** The spline, reversed when its ends are nearer the other way round. @see SvekEdge.java:693-707 */
export function orientedLine(points: LayoutEdge['points'], area1: RectangleArea, area2: RectangleArea): Point[] {
  const [start, end] = [points[0]!, points.at(-1)!];
  const [pos1, pos2] = [centerOf(area1), centerOf(area2)];
  const normal = distance(start, pos1) + distance(end, pos2);
  const inversed = distance(start, pos2) + distance(end, pos1);
  return inversed < normal ? [...points].reverse() : [...points];
}

/** @see SvekEdge.java:675-824 */
export function solveLine(
  edge: LayoutEdge,
  ltail: ClusterLayout | undefined,
  lhead: ClusterLayout | undefined,
): SolvedLine {
  // The optional fields are carried only when the engine reported them (`exactOptionalPropertyTypes`).
  const { id: _id, points, ...rest } = edge;
  return { ...rest, points: simulateCompound(points, ltail, lhead) };
}
