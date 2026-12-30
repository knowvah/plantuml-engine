import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { floatMeasurer } from '../../../src/core/measurer-float.js';
import type { StringMeasurer } from '../../../src/core/measurer.js';

const FONT = { family: 'sans-serif', size: 12 };

/** A measurer with more precision than Java's `float`, as a canvas has. */
const precise: StringMeasurer = {
  measure: (text) => ({ width: (text.length * 7) / 30, height: 14.1 }),
  getDescent: () => 2.7,
};

describe('floatMeasurer', () => {
  it('rounds the width, the height and the descent to the nearest float', () => {
    const rounded = floatMeasurer(precise);
    expect(rounded.measure('abc', FONT)).toEqual({ width: Math.fround(0.7), height: 14.100000381469727 });
    expect(rounded.getDescent(FONT, 'abc')).toBe(2.700000047683716);
  });

  it('makes the sums and halves of a layout exact, which they are not without it', () => {
    const lengths = Array.from({ length: 400 }, (_, i) => i + 1);
    const exact = (measurer: StringMeasurer): number =>
      lengths.filter((n) => {
        const [left, own] = [n + 400, n].map((length) => measurer.measure('a'.repeat(length), FONT).width / 2);
        return left! - own! + own! === left;
      }).length;
    expect(exact(precise)).toBeLessThan(lengths.length);
    expect(exact(floatMeasurer(precise))).toBe(lengths.length);
  });

  it('keeps the deterministic measurer, which rounds by itself and is recognised by its class', () => {
    const deterministic = new DeterministicMeasurer();
    expect(floatMeasurer(deterministic)).toBe(deterministic);
  });

  it('does not wrap twice', () => {
    const rounded = floatMeasurer(precise);
    expect(floatMeasurer(rounded)).toBe(rounded);
  });
});
