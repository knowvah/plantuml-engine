/**
 * `SvekEdge#solveLine`, as the seam answers it: the spline comes from the `DotLayoutResult` edge (read by
 * `graph-layout-svek-read.ts`, not from SVG text, sdc D2), trimmed by `DotPath#simulateCompound` to the `ltail`/`lhead`
 * cluster box when an end is a group's special point, the tail first. The label and the tail/head label positions
 * are the table centres the layout reports; the drawing half takes their corners from them.
 *
 * The node-distance reversal before `simulateCompound` needs two `SvekNode`s (`:693-705`), so it never applies to a
 * cluster end; between two nodes it is not ported either (the comment on `solveLine`). Moved from `activity-legacy/layout-geometry.ts#edgesOf`/`simulateCompound` (sdc T5).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:641-824
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/shape/DotPath.java:418-485
 */
import type { DotLayoutResult } from '../graph-layout-result.types.js';
import { clipSplineEnd, clipSplineStart } from '../spline-clip.js';
import type { ClusterLayout } from './cluster-layout.js';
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

// Code review: solveLine omits SvekEdge#solveLine's node-distance reversal
// (SvekEdge.java:693-705) and trusts dot-engine's spline orientation;
// DotLayoutResult edge.reversed is declared but never populated or read.
// Revisit if an edge between two nodes draws with its arrowhead at the tail,
// or if dot-engine starts reporting reversed splines.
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
