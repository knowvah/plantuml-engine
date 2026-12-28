/**
 * Geometry for the xdot backend (ADR-004, #419). xdot has one curve, the cubic B-spline, so every outline
 * becomes a chain of cubic curves: a straight line, a quadratic curve, an elliptical arc, a rounded corner.
 *
 * Upstream PlantUML has no xdot output. The arc conversion follows the SVG specification's implementation
 * notes, because the arcs come from the same `UPath` segments that our SVG writes as `A` commands.
 * @see https://www.w3.org/TR/SVG11/implnote.html#ArcImplementationNotes
 */

/** A chain of cubic curves as `x, y` pairs: the start point, then three points for each curve. */
export type CubicChain = number[];

/** A box: its top left corner and its size. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** An SVG arc command without its start point. @see https://www.w3.org/TR/SVG11/paths.html#PathDataEllipticalArcCommands */
export interface EndpointArc {
  readonly rx: number;
  readonly ry: number;
  /** Rotation of the ellipse's x axis, in degrees. */
  readonly rotation: number;
  readonly largeArc: boolean;
  readonly sweep: boolean;
  readonly x: number;
  readonly y: number;
}

const QUARTER_TURN = Math.PI / 2;
const FULL_TURN = 2 * Math.PI;

/** The last point of a chain. */
function endOf(chain: CubicChain): readonly [number, number] {
  return [chain[chain.length - 2]!, chain[chain.length - 1]!];
}

/** Adds a straight line as a cubic curve, its control points a third and two thirds of the way. */
export function lineTo(chain: CubicChain, x: number, y: number): void {
  const [x0, y0] = endOf(chain);
  chain.push(x0 + (x - x0) / 3, y0 + (y - y0) / 3, x0 + ((x - x0) * 2) / 3, y0 + ((y - y0) * 2) / 3, x, y);
}

/** Adds a quadratic curve with control point `qx, qy`, raised to the cubic curve that draws the same line. */
export function quadTo(chain: CubicChain, qx: number, qy: number, x: number, y: number): void {
  const [x0, y0] = endOf(chain);
  chain.push(x0 + ((qx - x0) * 2) / 3, y0 + ((qy - y0) * 2) / 3, x + ((qx - x) * 2) / 3, y + ((qy - y) * 2) / 3, x, y);
}

/** An arc by its centre: the form that can be cut into pieces. Angles are in radians. */
interface CenterArc {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly cos: number;
  readonly sin: number;
  readonly start: number;
  readonly extent: number;
}

/** The angle of the vector `x, y`. */
const angleOf = (x: number, y: number): number => Math.atan2(y, x);

/**
 * From endpoints to centre (implementation notes F.6.5), with radii that are too small scaled up (F.6.6).
 * `rx` and `ry` are not zero and the endpoints differ: {@link arcTo} has handled those cases.
 */
function centerArc(x0: number, y0: number, arc: EndpointArc): CenterArc {
  const phi = (arc.rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const [dx, dy] = [(x0 - arc.x) / 2, (y0 - arc.y) / 2];
  const [x1, y1] = [cos * dx + sin * dy, -sin * dx + cos * dy];
  const lambda = (x1 * x1) / (arc.rx * arc.rx) + (y1 * y1) / (arc.ry * arc.ry);
  const scale = lambda > 1 ? Math.sqrt(lambda) : 1;
  const [rx, ry] = [Math.abs(arc.rx) * scale, Math.abs(arc.ry) * scale];
  const under = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const over = Math.max(0, rx * rx * ry * ry - under);
  const factor = (arc.largeArc === arc.sweep ? -1 : 1) * Math.sqrt(over / under);
  const [cx1, cy1] = [(factor * rx * y1) / ry, (-factor * ry * x1) / rx];
  const start = angleOf((x1 - cx1) / rx, (y1 - cy1) / ry);
  const end = angleOf((-x1 - cx1) / rx, (-y1 - cy1) / ry);
  return {
    cx: cos * cx1 - sin * cy1 + (x0 + arc.x) / 2,
    cy: sin * cx1 + cos * cy1 + (y0 + arc.y) / 2,
    rx,
    ry,
    cos,
    sin,
    start,
    extent: sweptAngle(end - start, arc.sweep),
  };
}

/** The angle travelled, positive if `sweep` and negative if not. */
function sweptAngle(difference: number, sweep: boolean): number {
  if (sweep && difference < 0) return difference + FULL_TURN;
  if (!sweep && difference > 0) return difference - FULL_TURN;
  return difference;
}

/** The point of the arc at `angle`, and its derivative there. */
function arcPoint(arc: CenterArc, angle: number): { x: number; y: number; dx: number; dy: number } {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return {
    x: arc.cx + arc.rx * c * arc.cos - arc.ry * s * arc.sin,
    y: arc.cy + arc.rx * c * arc.sin + arc.ry * s * arc.cos,
    dx: -arc.rx * s * arc.cos - arc.ry * c * arc.sin,
    dy: -arc.rx * s * arc.sin + arc.ry * c * arc.cos,
  };
}

/**
 * Adds an elliptical arc as cubic curves, one for each quarter turn or part of one. A cubic curve over a
 * quarter turn is off the circle by less than 0.03% of the radius.
 *
 * As the SVG specification asks, an arc that ends where it starts adds nothing, and one with a radius of
 * zero is a straight line (implementation notes F.6.2).
 */
export function arcTo(chain: CubicChain, arc: EndpointArc): void {
  const [x0, y0] = endOf(chain);
  if (x0 === arc.x && y0 === arc.y) return;
  if (arc.rx === 0 || arc.ry === 0) return lineTo(chain, arc.x, arc.y);
  const centred = centerArc(x0, y0, arc);
  const pieces = Math.max(1, Math.ceil(Math.abs(centred.extent) / QUARTER_TURN - 1e-9));
  const step = centred.extent / pieces;
  const handle = (4 / 3) * Math.tan(step / 4);
  for (let piece = 0; piece < pieces; piece++) {
    const from = arcPoint(centred, centred.start + piece * step);
    const to = arcPoint(centred, centred.start + (piece + 1) * step);
    const last = piece === pieces - 1;
    chain.push(from.x + handle * from.dx, from.y + handle * from.dy, to.x - handle * to.dx, to.y - handle * to.dy);
    chain.push(last ? arc.x : to.x, last ? arc.y : to.y);
  }
}

/**
 * A rectangle with rounded corners, as SVG draws `<rect rx ry>`: from the end of the top left corner,
 * clockwise. A radius is at most half the side, as in SVG.
 * @see https://www.w3.org/TR/SVG11/shapes.html#RectElement
 */
export function roundedRectangle(box: Box, radiusX: number, radiusY: number): CubicChain {
  const { x, y, width, height } = box;
  const [rx, ry] = [Math.min(radiusX, width / 2), Math.min(radiusY, height / 2)];
  const corner = (toX: number, toY: number): EndpointArc => ({
    rx,
    ry,
    rotation: 0,
    largeArc: false,
    sweep: true,
    x: toX,
    y: toY,
  });
  const chain: CubicChain = [x + rx, y];
  lineTo(chain, x + width - rx, y);
  arcTo(chain, corner(x + width, y + ry));
  lineTo(chain, x + width, y + height - ry);
  arcTo(chain, corner(x + width - rx, y + height));
  lineTo(chain, x + rx, y + height);
  arcTo(chain, corner(x, y + height - ry));
  lineTo(chain, x, y + ry);
  arcTo(chain, corner(x + rx, y));
  return chain;
}

/** The values of `t` strictly between 0 and 1 where one coordinate of a cubic curve turns. */
function turningPoints(p0: number, p1: number, p2: number, p3: number): number[] {
  const a = -p0 + 3 * p1 - 3 * p2 + p3;
  const b = 2 * (p0 - 2 * p1 + p2);
  const c = p1 - p0;
  const roots: number[] = [];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) > 1e-12) roots.push(-c / b);
  } else {
    const root = Math.sqrt(Math.max(0, b * b - 4 * a * c));
    if (b * b - 4 * a * c >= 0) roots.push((-b + root) / (2 * a), (-b - root) / (2 * a));
  }
  return roots.filter((t) => t > 0 && t < 1);
}

/** One coordinate of a cubic curve at `t`. */
function cubicAt(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

/** The least and the greatest value of one coordinate (`offset` 0 for x, 1 for y) along a chain. */
function extent(chain: readonly number[], offset: number): readonly [number, number] {
  let [least, greatest] = [chain[offset]!, chain[offset]!];
  for (let index = offset; index + 6 < chain.length; index += 6) {
    const [p0, p1, p2, p3] = [chain[index]!, chain[index + 2]!, chain[index + 4]!, chain[index + 6]!];
    const values = [p3, ...turningPoints(p0, p1, p2, p3).map((t) => cubicAt(p0, p1, p2, p3, t))];
    least = Math.min(least, ...values);
    greatest = Math.max(greatest, ...values);
  }
  return [least, greatest];
}

/** The box that the curves of `chains` fill exactly, which is not always the box of their control points. */
export function chainBounds(chains: readonly (readonly number[])[]): Box {
  const xs = chains.map((chain) => extent(chain, 0));
  const ys = chains.map((chain) => extent(chain, 1));
  const [left, right] = [Math.min(...xs.map(([least]) => least)), Math.max(...xs.map(([, greatest]) => greatest))];
  const [top, bottom] = [Math.min(...ys.map(([least]) => least)), Math.max(...ys.map(([, greatest]) => greatest))];
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Closes a chain with a straight line unless it ends where it starts. */
export function closed(chain: readonly number[]): CubicChain {
  const result = [...chain];
  const [x, y] = endOf(result);
  if (x !== result[0] || y !== result[1]) lineTo(result, result[0]!, result[1]!);
  return result;
}

/**
 * Several closed outlines as one, so that a shape with holes can be filled in one step: xdot fills one
 * outline at a time. Each outline is joined to the next by a straight line, walked again on the way back, so
 * the joins enclose nothing and a hole that turns the other way stays a hole.
 */
export function joinOutlines(outlines: readonly (readonly number[])[]): CubicChain {
  const rings = outlines.map(closed);
  const joined: CubicChain = [...(rings[0] ?? [])];
  for (const ring of rings.slice(1)) {
    lineTo(joined, ring[0]!, ring[1]!);
    joined.push(...ring.slice(2));
  }
  for (const ring of rings.slice(0, -1).reverse()) lineTo(joined, ring[0]!, ring[1]!);
  return joined;
}
