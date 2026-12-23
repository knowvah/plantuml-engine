/**
 * `DotPath#muteToRoundOrthogonalPaths` and its private helpers: the corners of an orthogonal path become arcs. Split out
 * of `DotPath.ts` for the 500-line hook; the bezier list goes in and the new one comes out, where upstream mutates its
 * field.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/shape/DotPath.java:515-706
 */
import type { Point2D } from '../UTranslate.js';
import type { Bezier } from './DotPath.js';

/** A segment shorter than this has no direction. @see DotPath.java:568 */
const MIN_SEGMENT = 0.01;
/** `|cos|` under which two segments are perpendicular. @see DotPath.java:579 */
const PERPENDICULAR = 0.1;
/** A segment this far off on both axes is diagonal. @see DotPath.java:702 */
const DIAGONAL = 0.1;
/** The control distance of a quarter circle. @see DotPath.java:671 */
const ARC_CONTROL = 0.55228;

interface Direction {
  readonly x: number;
  readonly y: number;
  readonly length: number;
}

/** The unit vector from `a` to `b`, and the distance. */
function directionOf(a: Point2D, b: Point2D): Direction {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  return { x: dx / length, y: dy / length, length };
}

/** @see DotPath.java:696-706 */
function isOrthogonalPathInternal(beziers: readonly Bezier[]): boolean {
  return beziers.every((c) => Math.abs(c.x2 - c.x1) <= DIAGONAL || Math.abs(c.y2 - c.y1) <= DIAGONAL);
}

/** The points where two segments meet at 90 degrees, by index. @see DotPath.java:552-583 */
function detectCorners(points: readonly Point2D[]): number[] {
  const corners: number[] = [];
  for (let i = 1; i < points.length - 1; i++) {
    const before = directionOf(points[i - 1]!, points[i]!);
    const after = directionOf(points[i]!, points[i + 1]!);
    if (before.length < MIN_SEGMENT || after.length < MIN_SEGMENT) continue;

    if (Math.abs(before.x * after.x + before.y * after.y) < PERPENDICULAR) corners.push(i);
  }
  return corners;
}

/** Each corner between a point before it and a point after it. @see DotPath.java:588-636 */
function buildRoundedPath(points: readonly Point2D[], corners: readonly number[], radius: number): Point2D[] {
  const newPoints = [points[0]!];
  for (let i = 1; i < points.length - 1; i++) {
    const curr = points[i]!;
    if (!corners.includes(i)) {
      newPoints.push(curr);
      continue;
    }
    const before = directionOf(points[i - 1]!, curr);
    const after = directionOf(curr, points[i + 1]!);
    const truncDist1 = Math.min(radius, before.length / 2);
    const truncDist2 = Math.min(radius, after.length / 2);
    newPoints.push({ x: curr.x - before.x * truncDist1, y: curr.y - before.y * truncDist1 }, curr, {
      x: curr.x + after.x * truncDist2,
      y: curr.y + after.y * truncDist2,
    });
  }
  newPoints.push(points.at(-1)!);
  return newPoints;
}

/** The arc from `p1` to `p3` around the corner `p2`. @see DotPath.java:662-682 */
function arcOf(p1: Point2D, p2: Point2D, p3: Point2D): Bezier {
  const into = directionOf(p1, p2);
  const out = directionOf(p2, p3);
  const controlDist = Math.min(into.length, out.length) * ARC_CONTROL;
  return {
    x1: p1.x,
    y1: p1.y,
    ctrlx1: p1.x + into.x * controlDist,
    ctrly1: p1.y + into.y * controlDist,
    ctrlx2: p3.x - out.x * controlDist,
    ctrly2: p3.y - out.y * controlDist,
    x2: p3.x,
    y2: p3.y,
  };
}

/** A point is a corner by value, as upstream's `equals`. @see DotPath.java:641-691 */
function buildBeziersFromPoints(newPoints: readonly Point2D[], corners: readonly Point2D[]): Bezier[] {
  const newBeziers: Bezier[] = [];
  for (let i = 0; i < newPoints.length - 1; i++) {
    const p1 = newPoints[i]!;
    const p2 = newPoints[i + 1]!;
    const p3 = newPoints[i + 2];
    if (p3 !== undefined && corners.some((c) => c.x === p2.x && c.y === p2.y)) {
      newBeziers.push(arcOf(p1, p2, p3));
      i++;
      continue;
    }
    newBeziers.push({ x1: p1.x, y1: p1.y, ctrlx1: p1.x, ctrly1: p1.y, ctrlx2: p2.x, ctrly2: p2.y, x2: p2.x, y2: p2.y });
  }
  return newBeziers;
}

/** `beziers` with its corners rounded; `beziers` itself when it is not orthogonal or has none. @see DotPath.java:515-547 */
export function roundOrthogonalPaths(beziers: readonly Bezier[], radius: number): readonly Bezier[] {
  if (radius <= 0 || beziers.length < 2 || !isOrthogonalPathInternal(beziers)) return beziers;

  const points = [{ x: beziers[0]!.x1, y: beziers[0]!.y1 }, ...beziers.map((b) => ({ x: b.x2, y: b.y2 }))];
  const corners = detectCorners(points);
  if (corners.length === 0) return beziers;

  const newPoints = buildRoundedPath(points, corners, radius);
  return buildBeziersFromPoints(
    newPoints,
    corners.map((i) => points[i]!),
  );
}
