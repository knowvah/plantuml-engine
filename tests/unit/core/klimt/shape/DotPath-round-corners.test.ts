/** `DotPath#muteToRoundOrthogonalPaths` (`DotPath.java:515-706`); the jar's own paths are in `svek-edge-drawing.test.ts`. */
import { describe, expect, it } from 'vitest';
import type { DotPath } from '../../../../../src/core/klimt/shape/DotPath.js';
import { buildDotPathFromSplinePoints } from '../../../../../src/core/svek/svek-edge-geometry.js';

type P = readonly [number, number];

/** A path of straight beziers through `points`. */
function pathOf(...points: P[]): DotPath {
  const [first, ...rest] = points.map(([x, y]) => ({ x, y }));
  const spline = [first!];
  let from = first!;
  for (const to of rest) {
    spline.push(from, to, to);
    from = to;
  }
  return buildDotPathFromSplinePoints(spline);
}

/** Each bezier as start, both controls, end. */
function beziersOf(path: DotPath): number[][] {
  return path
    .getBeziers()
    .map((b) => [b.x1, b.y1, b.ctrlx1, b.ctrly1, b.ctrlx2, b.ctrly2, b.x2, b.y2].map((v) => Number(v.toFixed(4))));
}

function rounded(radius: number, ...points: P[]): number[][] {
  const path = pathOf(...points);
  path.muteToRoundOrthogonalPaths(radius);
  return beziersOf(path);
}

describe('DotPath#muteToRoundOrthogonalPaths', () => {
  it('replaces a right angle by an arc of the radius, its controls 0.55228 along both sides', () => {
    expect(rounded(10, [0, 0], [100, 0], [100, 50])).toEqual([
      [0, 0, 0, 0, 90, 0, 90, 0],
      [90, 0, 95.5228, 0, 100, 4.4772, 100, 10],
      [100, 10, 100, 10, 100, 50, 100, 50],
    ]);
  });

  it('takes at most half of a short segment', () => {
    expect(rounded(10, [0, 0], [8, 0], [8, 50])[1]).toEqual([4, 0, 6.2091, 0, 8, 7.7909, 8, 10]);
  });

  it('keeps a point where the path runs straight on', () => {
    expect(rounded(10, [0, 0], [50, 0], [100, 0], [100, 50])).toEqual([
      [0, 0, 0, 0, 50, 0, 50, 0],
      [50, 0, 50, 0, 90, 0, 90, 0],
      [90, 0, 95.5228, 0, 100, 4.4772, 100, 10],
      [100, 10, 100, 10, 100, 50, 100, 50],
    ]);
  });

  it.each<[string, number, P[]]>([
    ['a radius of 0', 0, [[0, 0], [100, 0], [100, 50]]], // prettier-ignore
    ['one bezier', 10, [[0, 0], [100, 0]]], // prettier-ignore
    ['a diagonal segment', 10, [[0, 0], [100, 0], [150, 50]]], // prettier-ignore
    ['no corner', 10, [[0, 0], [50, 0], [100, 0]]], // prettier-ignore
    ['a corner on a segment without length', 10, [[0, 0], [100, 0], [100, 0.005]]], // prettier-ignore
  ])('leaves the path alone for %s', (_name, radius, points) => {
    expect(rounded(radius, ...points)).toEqual(beziersOf(pathOf(...points)));
  });
});
