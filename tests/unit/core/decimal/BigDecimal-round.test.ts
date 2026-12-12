import { describe, expect, it } from 'vitest';

import { BigDecimal, MathContext } from '../../../../src/core/decimal/BigDecimal.js';
import { FROM_DOUBLE_ROWS, INT_SET_SCALE_ROWS, ROUND_ROWS, SET_SCALE_ROWS } from './jdk-rows.js';

const ABBREVIATE_OVER = 60;
const ABBREVIATE_EDGE = 12;
const IAE = 'java.lang.IllegalArgumentException';
const NFE = 'java.lang.NumberFormatException';

/** The `<length>:<first 12>:<last 12>` form `jdk-rows.ts` uses for a long digit string. */
function abbr(s: string): string {
  if (s.length <= ABBREVIATE_OVER) return s;
  return `${s.length}:${s.slice(0, ABBREVIATE_EDGE)}:${s.slice(-ABBREVIATE_EDGE)}`;
}

describe('BigDecimal.fromDouble (new BigDecimal(double))', () => {
  it('0.1 is the 55-digit exact binary value', () => {
    expect(BigDecimal.fromDouble(0.1).toPlainString()).toBe(
      '0.1000000000000000055511151231257827021181583404541015625',
    );
  });

  it.each(FROM_DOUBLE_ROWS)('%s -> plain %s, scale %i, unscaled %s', (d, plain, scale, unscaled) => {
    const bd = BigDecimal.fromDouble(d);
    expect(abbr(bd.toPlainString())).toBe(plain);
    expect(bd.scale()).toBe(scale);
    expect(abbr(bd.unscaledValue().toString())).toBe(unscaled);
    expect(bd.doubleValue()).toBe(d === 0 ? 0 : d);
  });

  it('NaN and both infinities throw the JDK message', () => {
    for (const d of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => BigDecimal.fromDouble(d)).toThrow(`${NFE}: Infinite or NaN`);
    }
  });
});

describe('MathContext', () => {
  it('keeps its precision and rounding mode', () => {
    const mc = new MathContext(3, 'HALF_EVEN');
    expect(mc.precision).toBe(3);
    expect(mc.roundingMode).toBe('HALF_EVEN');
  });

  it('rejects a negative precision like the JDK ("Digits < 0")', () => {
    expect(() => new MathContext(-1, 'UP')).toThrow(`${IAE}: Digits < 0`);
  });
});

describe('BigDecimal#round(MathContext)', () => {
  it('2.675 to 3 digits HALF_EVEN is 2.67 (the double is below 2.675)', () => {
    expect(BigDecimal.fromDouble(2.675).round(new MathContext(3, 'HALF_EVEN')).toPlainString()).toBe('2.67');
  });

  it.each(ROUND_ROWS)('%s to %i digits %s -> %s (scale %i, unscaled %s)', (d, p, mode, plain, scale, unscaled) => {
    const r = BigDecimal.fromDouble(d).round(new MathContext(p, mode));
    expect(abbr(r.toPlainString())).toBe(plain);
    expect(r.scale()).toBe(scale);
    expect(abbr(r.unscaledValue().toString())).toBe(unscaled);
  });

  it('returns the same value when the precision already fits', () => {
    const bd = new BigDecimal('1.50');
    expect(bd.round(new MathContext(5, 'UP')).toString()).toBe('1.50');
  });
});

describe('BigDecimal#setScale(int, RoundingMode)', () => {
  it('1e22 at scale 2 HALF_EVEN pads with zeros', () => {
    expect(BigDecimal.fromDouble(1e22).setScale(2, 'HALF_EVEN').toPlainString()).toBe('10000000000000000000000.00');
  });

  it.each(SET_SCALE_ROWS)('%s at scale %i %s -> %s (unscaled %s)', (d, n, mode, plain, unscaled) => {
    const r = BigDecimal.fromDouble(d).setScale(n, mode);
    expect(abbr(r.toPlainString())).toBe(plain);
    expect(r.scale()).toBe(n);
    expect(abbr(r.unscaledValue().toString())).toBe(unscaled);
  });

  it.each(INT_SET_SCALE_ROWS)('int %i at scale %i HALF_EVEN has longValue %i', (x, n, expected) => {
    expect(BigDecimal.valueOf(x).setScale(n, 'HALF_EVEN').longValue()).toBe(expected);
  });

  it('same scale returns an equal value', () => {
    expect(new BigDecimal('2.50').setScale(2, 'DOWN').toString()).toBe('2.50');
  });
});

describe('fsum shape (MathLib.java:124-134)', () => {
  const fsum = (xs: readonly number[]): number =>
    xs.reduce((sum, x) => sum.add(BigDecimal.fromDouble(x)), BigDecimal.ZERO).doubleValue();

  it('ten 0.1 sum to 1.0, three of 0.1/0.2/0.3 to 0.6, 1e100+1-1e100 to 1.0 (JDK 21.0.1)', () => {
    expect(fsum(Array.from({ length: 10 }, () => 0.1))).toBe(1);
    expect(fsum([0.1, 0.2, 0.3])).toBe(0.6);
    expect(fsum([1e100, 1, -1e100])).toBe(1);
  });
});
