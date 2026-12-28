import { describe, expect, it } from 'vitest';
import {
  arcTo,
  chainBounds,
  closed,
  joinOutlines,
  lineTo,
  quadTo,
  roundedRectangle,
  type EndpointArc,
} from '../../../../../../src/core/klimt/drawing/xdot/xdot-geometry.js';

const PRECISION = 9;
/** A cubic curve over a quarter turn leaves the circle by at most this share of the radius. */
const ARC_ERROR = 0.0003;
/** The control point distance of a quarter circle of radius 1: 4/3 * tan(pi/8). */
const KAPPA = 0.5522847498307936;

type Point = readonly [number, number];

/** Points along every curve of a chain, the ends included. */
function sampled(chain: readonly number[], perCurve = 16): Point[] {
  const points: Point[] = [[chain[0]!, chain[1]!]];
  for (let i = 0; i + 7 < chain.length; i += 6) {
    for (let step = 1; step <= perCurve; step++) {
      const t = step / perCurve;
      const u = 1 - t;
      const at = (o: number): number =>
        u * u * u * chain[i + o]! +
        3 * u * u * t * chain[i + 2 + o]! +
        3 * u * t * t * chain[i + 4 + o]! +
        t * t * t * chain[i + 6 + o]!;
      points.push([at(0), at(1)]);
    }
  }
  return points;
}

/** The area a closed chain goes round, positive when it turns clockwise on a page whose y grows downward. */
function signedArea(chain: readonly number[]): number {
  const points = sampled(chain, 64);
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i]!;
    const [x1, y1] = points[(i + 1) % points.length]!;
    twice += x0 * y1 - x1 * y0;
  }
  return twice / 2;
}

interface CentreArc {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  /** Degrees. */
  readonly rotation: number;
  /** Radians. */
  readonly start: number;
  readonly extent: number;
}

/** The point of an ellipse at an angle: the definition the conversion has to agree with. */
function onEllipse(a: CentreArc, angle: number): Point {
  const phi = (a.rotation * Math.PI) / 180;
  const [x, y] = [a.rx * Math.cos(angle), a.ry * Math.sin(angle)];
  return [a.cx + x * Math.cos(phi) - y * Math.sin(phi), a.cy + x * Math.sin(phi) + y * Math.cos(phi)];
}

/** How far a point is from the ellipse, as a share of the radius: 0 on it. */
function offEllipse(a: CentreArc, [px, py]: Point): number {
  const phi = (a.rotation * Math.PI) / 180;
  const [dx, dy] = [px - a.cx, py - a.cy];
  const [x, y] = [dx * Math.cos(phi) + dy * Math.sin(phi), -dx * Math.sin(phi) + dy * Math.cos(phi)];
  return Math.abs(Math.hypot(x / a.rx, y / a.ry) - 1);
}

/** The chain `arcTo` gives for the arc that goes from `start` through `extent` round the centre. */
function chainOf(a: CentreArc): number[] {
  const [x0, y0] = onEllipse(a, a.start);
  const [x, y] = onEllipse(a, a.start + a.extent);
  const arc: EndpointArc = {
    rx: a.rx,
    ry: a.ry,
    rotation: a.rotation,
    largeArc: Math.abs(a.extent) > Math.PI,
    sweep: a.extent > 0,
    x,
    y,
  };
  const chain = [x0, y0];
  arcTo(chain, arc);
  return chain;
}

describe('lineTo and quadTo', () => {
  it('writes a line as a curve whose control points are a third and two thirds of the way', () => {
    const chain = [0, 0];
    lineTo(chain, 9, 3);
    expect(chain).toEqual([0, 0, 3, 1, 6, 2, 9, 3]);
  });

  it('raises a quadratic curve to the cubic curve that draws the same line', () => {
    const chain = [0, 0];
    quadTo(chain, 3, 6, 6, 0);
    expect(chain).toEqual([0, 0, 2, 4, 4, 4, 6, 0]);
    // The middle of the quadratic curve is (P0 + 2Q + P2) / 4 = (3, 3).
    const middle = sampled(chain, 2)[1]!;
    expect(middle[0]).toBeCloseTo(3, PRECISION);
    expect(middle[1]).toBeCloseTo(3, PRECISION);
  });
});

describe('arcTo', () => {
  it('draws a quarter circle as one curve with the known control points', () => {
    const chain = [1, 0];
    arcTo(chain, { rx: 1, ry: 1, rotation: 0, largeArc: false, sweep: true, x: 0, y: 1 });
    const expected = [1, 0, 1, KAPPA, KAPPA, 1, 0, 1];
    expect(chain).toHaveLength(expected.length);
    chain.forEach((value, index) => expect(value).toBeCloseTo(expected[index]!, PRECISION));
  });

  const ARCS: readonly (readonly [string, CentreArc])[] = [
    ['a short arc', { cx: 10, cy: 20, rx: 30, ry: 30, rotation: 0, start: 0.2, extent: 0.9 }],
    ['an arc of more than a quarter turn', { cx: 0, cy: 0, rx: 40, ry: 15, rotation: 0, start: -1, extent: 2.5 }],
    ['an arc of more than half a turn', { cx: 5, cy: -5, rx: 12, ry: 30, rotation: 0, start: 1, extent: 4.5 }],
    ['an arc against the clock', { cx: 100, cy: 50, rx: 25, ry: 10, rotation: 0, start: 2, extent: -1.2 }],
    ['a long arc against the clock', { cx: 0, cy: 0, rx: 8, ry: 20, rotation: 0, start: 0, extent: -5 }],
    ['an arc of a turned ellipse', { cx: 30, cy: 40, rx: 50, ry: 20, rotation: 35, start: -2, extent: 3.7 }],
  ];

  it.each(ARCS)('keeps %s on its ellipse, from its start to its end', (_name, a) => {
    const chain = chainOf(a);
    const curves = (chain.length - 2) / 6;
    expect(curves).toBe(Math.ceil(Math.abs(a.extent) / (Math.PI / 2)));
    for (const point of sampled(chain)) expect(offEllipse(a, point)).toBeLessThan(ARC_ERROR);
    // The end is the point asked for, to the last digit, and the middle is on the side the flags name.
    const [endX, endY] = onEllipse(a, a.start + a.extent);
    expect(chain.slice(-2)).toEqual([endX, endY]);
    const points = sampled(chain, 2);
    const middle = points[(points.length - 1) / 2]!;
    const [mx, my] = onEllipse(a, a.start + a.extent / 2);
    expect(Math.hypot(middle[0] - mx, middle[1] - my)).toBeLessThan(ARC_ERROR * Math.max(a.rx, a.ry));
  });

  it('scales radii that are too small until the arc reaches its end, as SVG does', () => {
    const chain = [0, 0];
    arcTo(chain, { rx: 1, ry: 1, rotation: 0, largeArc: false, sweep: true, x: 10, y: 0 });
    // Radius 5 is the least that reaches from (0,0) to (10,0): half a circle round (5,0), over the top.
    const half: CentreArc = { cx: 5, cy: 0, rx: 5, ry: 5, rotation: 0, start: Math.PI, extent: Math.PI };
    for (const point of sampled(chain)) expect(offEllipse(half, point)).toBeLessThan(ARC_ERROR);
    expect(chainBounds([chain]).y).toBeCloseTo(-5, 2);
    expect(chain.slice(-2)).toEqual([10, 0]);
  });

  it('draws a straight line when a radius is zero', () => {
    const chain = [0, 0];
    arcTo(chain, { rx: 0, ry: 5, rotation: 0, largeArc: false, sweep: true, x: 3, y: 3 });
    expect(chain).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });

  it('draws nothing when the arc ends where it starts', () => {
    const chain = [4, 4];
    arcTo(chain, { rx: 5, ry: 5, rotation: 0, largeArc: true, sweep: true, x: 4, y: 4 });
    expect(chain).toEqual([4, 4]);
  });
});

describe('roundedRectangle', () => {
  const BOX = { x: 10, y: 20, width: 100, height: 40 };

  it('goes round the box clockwise from the end of the top left corner: four sides and four corners', () => {
    const chain = roundedRectangle(BOX, 5, 5);
    expect(chain).toHaveLength(2 + 8 * 6);
    expect(chain.slice(0, 2)).toEqual([15, 20]);
    expect(chain.slice(-2)).toEqual([15, 20]);
    const bounds = chainBounds([chain]);
    expect(bounds.x).toBeCloseTo(10, PRECISION);
    expect(bounds.y).toBeCloseTo(20, PRECISION);
    expect(bounds.width).toBeCloseTo(100, PRECISION);
    expect(bounds.height).toBeCloseTo(40, PRECISION);
    // The box less the four corners that a quarter circle of radius 5 leaves out: 4000 - (100 - 25 pi).
    expect(signedArea(chain)).toBeCloseTo(4000 - (100 - 25 * Math.PI), 1);
  });

  it('takes a radius no longer than half the side, as an SVG rect does', () => {
    const chain = roundedRectangle(BOX, 500, 500);
    // Both radii are cut to half a side, 50 and 20, which makes the box an ellipse.
    expect(signedArea(chain) / (Math.PI * 50 * 20)).toBeCloseTo(1, 3);
    expect(chain.slice(0, 2)).toEqual([60, 20]);
  });
});

describe('chainBounds', () => {
  it('measures the curve and not its control points', () => {
    // An arch from (0,0) to (10,0) with both control points 10 below: the curve reaches y 7.5.
    const bounds = chainBounds([[0, 0, 0, 10, 10, 10, 10, 0]]);
    expect(bounds).toEqual({ x: 0, y: 0, width: 10, height: 7.5 });
  });

  it('covers every chain', () => {
    const bounds = chainBounds([
      [0, 0, 1, 1, 2, 2, 3, 3],
      [-5, 8, -5, 8, -5, 9, -5, 9],
    ]);
    expect(bounds).toEqual({ x: -5, y: 0, width: 8, height: 9 });
  });

  it('measures a curve that turns once in a coordinate with no cubic term', () => {
    // x(t) = 6t(1-t) ... a curve out to x 3 and back: control points at 4 and 4 give 3 at t 1/2.
    const bounds = chainBounds([[0, 0, 4, 1, 4, 2, 0, 3]]);
    expect(bounds.x).toBe(0);
    expect(bounds.width).toBeCloseTo(3, PRECISION);
    expect(bounds.height).toBe(3);
  });
});

describe('closed and joinOutlines', () => {
  const SQUARE = [0, 0];
  for (const [x, y] of [
    [10, 0],
    [10, 10],
    [0, 10],
  ] as const)
    lineTo(SQUARE, x, y);
  // A hole, going round the other way.
  const HOLE = [2, 2];
  for (const [x, y] of [
    [2, 8],
    [8, 8],
    [8, 2],
  ] as const)
    lineTo(HOLE, x, y);

  it('closes an open chain with a line and leaves a closed one alone', () => {
    const ring = closed(SQUARE);
    expect(ring.slice(-2)).toEqual([0, 0]);
    expect(ring).toHaveLength(SQUARE.length + 6);
    expect(closed(ring)).toEqual(ring);
  });

  it('joins outlines into one that encloses the same area, a hole still a hole', () => {
    const joined = joinOutlines([SQUARE, HOLE]);
    expect((joined.length - 2) % 6).toBe(0);
    expect(joined.slice(0, 2)).toEqual([0, 0]);
    expect(joined.slice(-2)).toEqual([0, 0]);
    // 100 for the square less 36 for the hole: the way out to the hole and the way back cancel.
    expect(Math.abs(signedArea(joined))).toBeCloseTo(100 - 36, PRECISION);
  });

  it('gives one outline back closed, and nothing for none', () => {
    expect(joinOutlines([SQUARE])).toEqual(closed(SQUARE));
    expect(joinOutlines([])).toEqual([]);
  });
});
