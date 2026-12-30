/**
 * The route of an edge, read from the line a link is drawn with (ADR-004): what the writer states as `pos`.
 * Upstream PlantUML has no such output.
 */
import { lineTo } from '../klimt/drawing/xdot/xdot-geometry.js';
import type { XdotStep } from '../xdot/xdot-types.js';

/** A box in the frame of the drawing. */
export interface RouteEnd {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * How far a point is from a box, squared; 0 inside it. A link that ends at a container ends at its border,
 * which can be far from its centre and near the centre of another element, so the centre is no measure.
 */
function squaredDistance(x: number, y: number, box: RouteEnd): number {
  const dx = Math.max(box.x - x, 0, x - box.x - box.width);
  const dy = Math.max(box.y - y, 0, y - box.y - box.height);
  return dx * dx + dy * dy;
}

/** The points of a spline in the other direction. */
function reversed(points: readonly number[]): number[] {
  const result: number[] = [];
  for (let i = points.length - 2; i >= 0; i -= 2) result.push(points[i]!, points[i + 1]!);
  return result;
}

/** Two points nearer than this are one: a route is read from steps that hold what was drawn. */
export const SAME_POINT = 1e-6;

const isSamePoint = (ax: number, ay: number, bx: number, by: number): boolean =>
  Math.hypot(ax - bx, ay - by) <= SAME_POINT;

/** `next` as it continues `path`, turned if its far end is where `path` ends; undefined when neither end is. */
function continuing(path: readonly number[], next: readonly number[]): readonly number[] | undefined {
  const [x, y] = [path.at(-2)!, path.at(-1)!];
  if (isSamePoint(x, y, next[0]!, next[1]!)) return next;
  return isSamePoint(x, y, next.at(-2)!, next.at(-1)!) ? reversed(next) : undefined;
}

/**
 * Straight lines as one path of corners. A sequence message to itself is drawn as three lines, each from its left
 * end (`ComponentRoseSelfArrow.java:124-126`, `:228-230`), so the path passes them in the order they were drawn
 * and turns each to continue the one before; the first is turned where only that lets the second continue it.
 * The path ends before the first line that does not continue it.
 */
function pathOf(lines: readonly (readonly number[])[]): readonly number[] {
  let path = [...lines[0]!];
  for (const [index, line] of lines.slice(1).entries()) {
    let next = continuing(path, line);
    if (next === undefined && index === 0) {
      const turned = reversed(path);
      next = continuing(turned, line);
      if (next !== undefined) path = turned;
    }
    if (next === undefined) break;
    path.push(...next.slice(2));
  }
  return path;
}

/** The straight lines that are drawn one after the other from step `first` on. */
function straightRun(line: readonly XdotStep[], first: number): (readonly number[])[] {
  const run: (readonly number[])[] = [];
  for (const step of line.slice(first)) {
    if (step.op !== 'polyline') break;
    run.push(step.points);
  }
  return run;
}

/**
 * The first open line of a link, as a curve of `3n + 1` points. A handwritten link, and a sequence message, is
 * drawn as straight lines.
 */
function curveOf(line: readonly XdotStep[]): readonly number[] | undefined {
  const first = line.findIndex((step) => step.op === 'bezier' || step.op === 'polyline');
  const drawn = line[first];
  if (drawn === undefined || drawn.op !== 'polyline') return drawn?.op === 'bezier' ? drawn.points : undefined;
  const path = pathOf(straightRun(line, first));
  const chain = path.slice(0, 2);
  for (let i = 2; i < path.length; i += 2) lineTo(chain, path[i]!, path[i + 1]!);
  return chain;
}

/**
 * The route of an edge: the first curve of its line, from the tail to the head as Graphviz writes `pos`. A link
 * is drawn from whichever end the layout started at, so the curve is turned when its start is nearer the head
 * and its end nearer the tail.
 */
export function routeOf(line: readonly XdotStep[], tail: RouteEnd, head: RouteEnd): readonly number[] {
  const points = curveOf(line);
  return points === undefined ? [] : fromTailToHead(points, tail, head);
}

/** A curve from the tail to the head: turned when its start is nearer the head and its end nearer the tail. */
export function fromTailToHead(points: readonly number[], tail: RouteEnd, head: RouteEnd): readonly number[] {
  const [x0, y0, x1, y1] = [points[0]!, points[1]!, points.at(-2)!, points.at(-1)!];
  const asDrawn = squaredDistance(x0, y0, tail) + squaredDistance(x1, y1, head);
  const turned = squaredDistance(x0, y0, head) + squaredDistance(x1, y1, tail);
  return turned < asDrawn ? reversed(points) : points;
}

/**
 * The routes of the pieces of one link as one route, each from tail to head: where a piece does not start at the
 * end of the one before it, a straight segment joins them. A piece without a route is left out.
 */
export function joinedRoute(routes: readonly (readonly number[])[]): readonly number[] {
  const chain: number[] = [];
  for (const route of routes.filter((points) => points.length > 0)) {
    if (chain.length === 0) {
      chain.push(...route);
      continue;
    }
    const [x, y] = [route[0]!, route[1]!];
    const apart = Math.hypot(x - chain.at(-2)!, y - chain.at(-1)!) > SAME_POINT;
    if (apart) lineTo(chain, x, y);
    chain.push(...route.slice(2));
  }
  return chain;
}
