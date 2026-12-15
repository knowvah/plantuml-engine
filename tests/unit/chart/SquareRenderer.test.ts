/** @see src/diagrams/chart/SquareRenderer.ts */
import { describe, expect, it } from 'vitest';
import type { PieChart } from '../../../src/diagrams/chart/PieChart.js';
import { getCells } from '../../../src/diagrams/chart/SquareRenderer.js';

function pieOf(...values: number[]): PieChart {
  const slices = values.map((value, index) => ({ index, value }));
  return { getSlices: () => slices, getTotal: () => values.reduce((a, b) => a + b, 0) } as unknown as PieChart;
}

describe('getCells: the largest remainder method (SquareRenderer.java:93-114)', () => {
  it.each([
    [
      [50, 30, 20],
      [50, 30, 20],
    ],
    [
      [1, 1, 1],
      [34, 33, 33],
    ],
    [
      [999, 1],
      [100, 0],
    ],
    [
      [1, 2, 4],
      [14, 29, 57],
    ],
    [[7], [100]],
  ])('%j takes %j cells', (values, expected) => {
    expect(getCells(pieOf(...values), 100)).toEqual(expected);
  });
});
