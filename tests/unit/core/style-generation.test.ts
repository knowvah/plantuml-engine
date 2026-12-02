import { describe, expect, it } from 'vitest';
import { countStyleBlocksBefore, styleBlockCounter } from '../../../src/core/style-generation.js';

/** Unsorted, with a merged-brace line that has no tracked position. */
const POSITIONS: readonly (number | undefined)[] = [12, undefined, 3, 7, 7];

describe('styleBlockCounter', () => {
  it('answers countStyleBlocksBefore for every line, whatever the order of the positions', () => {
    const counter = styleBlockCounter(POSITIONS);
    const lines = [undefined, 0, 3, 4, 7, 8, 12, 13, 100];
    expect(lines.map(counter)).toEqual(lines.map((line) => countStyleBlocksBefore(POSITIONS, line)));
    expect(lines.map(counter)).toEqual([0, 0, 0, 1, 1, 3, 3, 4, 4]);
  });

  it('counts nothing over an empty list', () => {
    expect(styleBlockCounter([])(5)).toBe(0);
  });
});
