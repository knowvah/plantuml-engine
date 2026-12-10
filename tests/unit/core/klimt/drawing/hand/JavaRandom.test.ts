/**
 * `java.util.Random` values pinned from a JDK run (jshell, ufp journal):
 * `new Random(1234).nextLong()` twice, and `new Random(49360).nextLong()`
 * (49360 = `Long.parseLong("1234", 36)`, the `sudoku 1234` seed).
 */
import { describe, expect, it } from 'vitest';
import { JavaRandom } from '../../../../../../src/core/klimt/drawing/hand/JavaRandom.js';

describe('JavaRandom.nextLong (Random.java: ((long) next(32) << 32) + next(32))', () => {
  it('matches the JDK sequence for seed 1234, signed 64-bit', () => {
    const r = new JavaRandom(1234);
    expect(r.nextLong()).toBe(-6519408338692630574n);
    expect(r.nextLong()).toBe(-897291810407650440n);
  });

  it('matches the JDK for the sudoku 1234 seed', () => {
    expect(new JavaRandom(49360).nextLong()).toBe(6180259845519288173n);
  });
});

describe('JavaRandom.nextInt (Random.java#nextInt(int), JDK 21 run of /tmp java source)', () => {
  const draws = (seed: number, bound: number, n: number): number[] => {
    const r = new JavaRandom(seed);
    return Array.from({ length: n }, () => r.nextInt(bound));
  };

  it('matches the JDK for a bound that is not a power of two', () => {
    expect(draws(42, 10, 6)).toEqual([0, 3, 8, 4, 0, 5]);
    expect(draws(7, 3, 4)).toEqual([1, 2, 0, 1]);
    expect(draws(7, 1000000007, 6)).toEqual([569164229, 371249157, 608829478, 20678044, 747989380, 53566247]);
  });

  it('matches the JDK for a power-of-two bound', () => {
    expect(draws(42, 16, 6)).toEqual([11, 0, 10, 0, 4, 15]);
  });

  it('gives the long arithmetic of the JDK for every power-of-two bound', () => {
    for (let k = 0; k <= 30; k++) {
      const bound = 2 ** k;
      const a = new JavaRandom(99);
      // the same generator, read through the private next(bits) that nextInt draws from once per power-of-two call
      const b = new JavaRandom(99) as unknown as { next(bits: number): number };
      for (let i = 0; i < 20; i++) {
        // (int) ((bound * (long) next(31)) >> 31), as Random.java computes it
        const expected = Number((BigInt(bound) * BigInt(b.next(31))) >> 31n);
        expect(a.nextInt(bound)).toBe(expected);
      }
    }
  });

  it('redraws a value that would bias the modulus (bound 1.5e9 rejects 30% of draws)', () => {
    expect(draws(1, 1500000000, 8)).toEqual([
      215764588, 880641847, 874970313, 446064254, 77814904, 714504434, 1414906606, 13136569,
    ]);
  });

  it('rejects a bound that is not positive, as the JDK does', () => {
    expect(() => new JavaRandom(1).nextInt(0)).toThrow('bound must be positive');
  });
});
