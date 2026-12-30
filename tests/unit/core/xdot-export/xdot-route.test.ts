import { describe, expect, it } from 'vitest';
import { fromTailToHead, joinedRoute, routeOf } from '../../../../src/core/xdot-export/xdot-route.js';
import { curve } from '../../../helpers/xdot-export.js';
import { THIN_PEN, xdotText } from '../../../helpers/xdot-graph.js';

const A = { x: 0, y: 0, width: 20, height: 10 };
const B = { x: 0, y: 100, width: 20, height: 10 };
/** A container around `INSIDE`, far taller than it. */
const AROUND = { x: 0, y: 200, width: 200, height: 400 };
const INSIDE = { x: 90, y: 380, width: 20, height: 10 };

describe('routeOf', () => {
  it('is the curve as drawn when it starts at the tail', () => {
    expect(routeOf([curve(10, 10, 10, 100)], A, B)).toEqual([10, 10, 10, 10, 10, 100, 10, 100]);
  });

  it('is the curve turned when it was drawn from the head', () => {
    expect(routeOf([curve(10, 100, 10, 10)], A, B)).toEqual([10, 10, 10, 10, 10, 100, 10, 100]);
  });

  it('measures to the box, not to its middle: a link from a container to what it holds starts at the border', () => {
    // The border is 180 from the middle of the container and nearer the middle of the child than its own.
    const fromBorder = curve(100, 200, 100, 380);
    expect(routeOf([fromBorder], AROUND, INSIDE)).toEqual(fromBorder.points);
    expect(routeOf([fromBorder], INSIDE, AROUND)).toEqual([100, 380, 100, 380, 100, 200, 100, 200]);
    const toBorder = curve(100, 380, 100, 200);
    expect(routeOf([toBorder], AROUND, INSIDE)).toEqual([100, 200, 100, 200, 100, 380, 100, 380]);
  });

  it('keeps a loop, and a line that tells nothing, as drawn', () => {
    expect(routeOf([curve(20, 2, 20, 8)], A, A)).toEqual([20, 2, 20, 2, 20, 8, 20, 8]);
  });

  it('makes a curve of a line drawn straight, and takes the first line of several', () => {
    const straight = { op: 'polyline' as const, points: [10, 10, 10, 40, 10, 100], pen: THIN_PEN };
    const route = routeOf([xdotText('x'), straight, curve(0, 0, 1, 1)], A, B);
    expect(route.slice(0, 2)).toEqual([10, 10]);
    expect(route.slice(-2)).toEqual([10, 100]);
    expect(route).toHaveLength(14);
  });

  it('runs through straight lines that continue each other, in the order they were drawn', () => {
    const line = (...points: number[]) => ({ op: 'polyline' as const, points, pen: THIN_PEN });
    const corners = (route: readonly number[]) => route.filter((_, index) => index % 6 < 2);
    // A sequence message to itself, to the right: out, down, and back, the last drawn from its far end.
    const right = [line(5, 0, 20, 0), line(20, 0, 20, 13), line(8, 13, 20, 13)];
    expect(corners(routeOf(right, A, A))).toEqual([5, 0, 20, 0, 20, 13, 8, 13]);
    // To the left, the first is drawn from its far end too: the second says which way it is passed.
    const left = [line(-20, 0, -5, 0), line(-20, 0, -20, 13), line(-20, 13, -8, 13)];
    expect(corners(routeOf(left, A, A))).toEqual([-5, 0, -20, 0, -20, 13, -8, 13]);
  });

  it('ends at a straight line that does not continue the one before, and at a curve', () => {
    const line = (...points: number[]) => ({ op: 'polyline' as const, points, pen: THIN_PEN });
    expect(routeOf([line(10, 10, 10, 100), line(50, 50, 60, 60)], A, B)).toHaveLength(8);
    expect(routeOf([line(10, 10, 10, 100), curve(10, 100, 50, 50), line(50, 50, 60, 60)], A, B)).toHaveLength(8);
  });

  it('is empty when the line has no curve', () => {
    expect(routeOf([xdotText('x')], A, B)).toEqual([]);
    expect(routeOf([], A, B)).toEqual([]);
  });
});

describe('fromTailToHead', () => {
  const PATH = [10, 100, 10, 70, 10, 40, 10, 10];

  it('turns points that start at the head, whole points and not single numbers', () => {
    expect(fromTailToHead(PATH, A, B)).toEqual([10, 10, 10, 40, 10, 70, 10, 100]);
  });

  it('keeps points that start at the tail, and those that tell nothing', () => {
    expect(fromTailToHead(PATH, B, A)).toBe(PATH);
    expect(fromTailToHead(PATH, A, A)).toBe(PATH);
  });
});

describe('joinedRoute', () => {
  const FIRST = [0, 0, 1, 1, 2, 2, 3, 3];

  it('is the one route of a link in one piece, and empty for a link without any', () => {
    expect(joinedRoute([FIRST])).toEqual(FIRST);
    expect(joinedRoute([[], []])).toEqual([]);
    expect(joinedRoute([])).toEqual([]);
  });

  it('runs on where the next piece starts at the end of the one before, and leaves out a piece without a route', () => {
    expect(joinedRoute([FIRST, [], [3, 3, 4, 4, 5, 5, 6, 6]])).toEqual([...FIRST, 4, 4, 5, 5, 6, 6]);
  });

  it('joins two pieces that are apart with a straight segment, so that the points stay 3n + 1', () => {
    const route = joinedRoute([FIRST, [9, 3, 10, 4, 11, 5, 12, 6]]);
    expect(route).toEqual([...FIRST, 5, 3, 7, 3, 9, 3, 10, 4, 11, 5, 12, 6]);
    expect((route.length / 2 - 1) % 3).toBe(0);
  });
});
