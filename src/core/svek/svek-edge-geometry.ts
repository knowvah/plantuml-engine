import type { Point2D } from '../klimt/UTranslate.js';
import { DotPath } from '../klimt/shape/DotPath.js';

/**
 * svek-edge-geometry.ts — spline/label geometry helpers for
 * `SvekEdge.ts`. Split out to keep that file under this project's
 * 500-line cap (reported split).
 */

/**
 * buildDotPathFromSplinePoints — converts the flat graphviz-spline
 * point list `SvekEdgeInput.points` carries (this port's layout
 * pipeline's own output shape, matching the "start point, then (cp1, cp2,
 * endpoint) triples" convention from `dotgen/dotsplines.c`) into a
 * `DotPath` (`DotPath.fromBeziers`/`addCurve` — T2-ported klimt shape).
 *
 * Not a 1:1 port of any single upstream method — upstream's
 * `SvekEdge#solveLine` builds its `DotPath` by parsing graphviz's
 * RENDERED SVG `<path d="...">` text back out (`SvgResult#toDotPath`,
 * a full SVG-path-string parser this port's layout does not need,
 * since `SvekEdgeInput.points` already carries the same control
 * points as plain numbers — no SVG round-trip). This function is the
 * point-list-to-`DotPath` adapter that role requires here instead.
 *
 * Throws (system-boundary input validation — this is `SvekEdge`'s
 * public constructor input, not an internal invariant) when the point
 * count isn't `1 + 3*n` for some `n >= 1` (start point plus at least
 * one complete bezier triple) — a malformed/degenerate spline this
 * class cannot draw a body for.
 */
export function buildDotPathFromSplinePoints(points: readonly Point2D[]): DotPath {
  if (points.length < 4 || (points.length - 1) % 3 !== 0) {
    throw new Error(`buildDotPathFromSplinePoints: expected 1 + 3*n points (n>=1), got ${points.length}`);
  }
  let path = DotPath.fromBeziers([]);
  const first = points[0]!;
  let prev: Point2D = first;
  for (let i = 1; i < points.length; i += 3) {
    const cp1 = points[i]!;
    const cp2 = points[i + 1]!;
    const end = points[i + 2]!;
    path = path.addCurve(prev, cp1, cp2, end);
    prev = end;
  }
  return path;
}

/**
 * The direction a magic arrow points along `dotPath`: a self link's start angle, any other from start to end.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:208-217
 */
export function arrowDirectionInRadianOf(dotPath: DotPath, autolink: boolean): number {
  if (autolink) return dotPath.getStartAngle();

  const start = dotPath.getStartPoint();
  const end = dotPath.getEndPoint();
  return Math.atan2(end.x - start.x, end.y - start.y);
}
