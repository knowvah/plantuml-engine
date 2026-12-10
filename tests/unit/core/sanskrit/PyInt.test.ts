import { describe, expect, it } from 'vitest';
import { Op } from '../../../../src/core/sanskrit/Op.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyInt } from '../../../../src/core/sanskrit/PyInt.js';
import { PyRange } from '../../../../src/core/sanskrit/PyRange.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

// Every expected value was measured by running the upstream sanskrit.PyInt
// (compiled from b066ee08c) on JDK 21, not taken from this port.
const OVERFLOW_TEXT = 'integer overflow (this interpreter has 32-bit integers)';

/** The Python error a call throws: its type and its one argument. */
function errorOf(call: () => unknown): { type: unknown; text: unknown } {
  try {
    call();
  } catch (e) {
    if (e instanceof PyError) return { type: e.exc.type, text: e.exc.args[0] };
    throw e;
  }
  throw new Error('no PyError thrown');
}

const overflow = { type: Types.OVERFLOW, text: OVERFLOW_TEXT };

describe('PyInt overflow', () => {
  it('add, sub and mul raise OverflowError instead of wrapping', () => {
    expect(errorOf(() => PyInt.add(2147483647, 1))).toEqual(overflow);
    expect(errorOf(() => PyInt.sub(-2147483648, 1))).toEqual(overflow);
    expect(errorOf(() => PyInt.mul(65536, 32768))).toEqual(overflow);
    expect(errorOf(() => PyInt.mul(-2147483648, -1))).toEqual(overflow);
  });

  it('keeps results at the edge of the range', () => {
    expect(PyInt.mul(46340, 46340)).toBe(2147395600);
    expect(PyInt.add(2147483646, 1)).toBe(2147483647);
    expect(PyInt.sub(-2147483647, 1)).toBe(-2147483648);
  });

  it('never yields -0: 0 * -5 is the int 0', () => {
    expect(Object.is(PyInt.mul(0, -5), 0)).toBe(true);
  });

  it('neg and abs refuse MIN', () => {
    expect(errorOf(() => PyInt.neg(-2147483648))).toEqual(overflow);
    expect(errorOf(() => PyInt.abs(-2147483648))).toEqual(overflow);
    expect(PyInt.neg(5)).toBe(-5);
    expect(Object.is(PyInt.neg(0), 0)).toBe(true);
    expect(PyInt.abs(-7)).toBe(7);
  });

  it('overflow() is the error all of them throw', () => {
    expect(PyInt.overflow().exc.args).toEqual([OVERFLOW_TEXT]);
  });
});

describe('PyInt range tests', () => {
  it('fits, check and box know the int32 range', () => {
    expect(PyInt.fits(2147483648)).toBe(false);
    expect(PyInt.fits(-2147483648)).toBe(true);
    expect(errorOf(() => PyInt.check(2147483648))).toEqual(overflow);
    expect(PyInt.check(-2147483648)).toBe(-2147483648);
    expect(PyInt.box(12)).toBe(12);
    expect(Object.is(PyInt.check(-0), 0)).toBe(true);
  });

  it('isWholeInt accepts whole floats inside the range only', () => {
    expect(PyInt.isWholeInt(3.0)).toBe(true);
    expect(PyInt.isWholeInt(3.5)).toBe(false);
    expect(PyInt.isWholeInt(NaN)).toBe(false);
    expect(PyInt.isWholeInt(Infinity)).toBe(false);
    expect(PyInt.isWholeInt(2147483648)).toBe(false);
    expect(PyInt.isWholeInt(-2147483648)).toBe(true);
    expect(PyInt.isWholeInt(-0)).toBe(true);
  });
});

describe('PyInt division', () => {
  it('floorDiv rounds toward negative infinity', () => {
    expect(PyInt.floorDiv(-7, 2)).toBe(-4);
    expect(PyInt.floorDiv(7, -2)).toBe(-4);
    expect(PyInt.floorDiv(-8, 2)).toBe(-4);
    expect(PyInt.floorDiv(-2147483648, 3)).toBe(-715827883);
  });

  it('floorDiv by zero and MIN // -1 are errors', () => {
    expect(errorOf(() => PyInt.floorDiv(1, 0))).toEqual({
      type: Types.ZERO_DIVISION,
      text: 'integer division or modulo by zero',
    });
    expect(errorOf(() => PyInt.floorDiv(-2147483648, -1))).toEqual(overflow);
  });

  it('mod takes the sign of the divisor', () => {
    expect(PyInt.mod(-7, 2)).toBe(1);
    expect(PyInt.mod(7, -2)).toBe(-1);
    expect(PyInt.mod(-7, -2)).toBe(-1);
    expect(Object.is(PyInt.mod(-4, 2), 0)).toBe(true);
    expect(PyInt.mod(-2147483648, -1)).toBe(0);
  });

  it('mod by zero is a ZeroDivisionError with its own message', () => {
    expect(errorOf(() => PyInt.mod(1, 0))).toEqual({ type: Types.ZERO_DIVISION, text: 'integer modulo by zero' });
  });

  it('trueDiv is a float', () => {
    expect(PyInt.trueDiv(7, 2)).toEqual(new PyFloat(3.5));
    expect(PyInt.trueDiv(1, 3)).toEqual(new PyFloat(0.3333333333333333));
    expect(errorOf(() => PyInt.trueDiv(1, 0))).toEqual({ type: Types.ZERO_DIVISION, text: 'division by zero' });
  });
});

describe('PyInt pow and shifts', () => {
  it('pow stays an int while it fits', () => {
    expect(PyInt.pow(2, 10)).toBe(1024);
    expect(PyInt.pow(2, 30)).toBe(1073741824);
    expect(PyInt.pow(-2, 31)).toBe(-2147483648);
  });

  it('pow overflows past the range', () => {
    expect(errorOf(() => PyInt.pow(2, 31))).toEqual(overflow);
    expect(errorOf(() => PyInt.pow(3, 32))).toEqual(overflow);
  });

  it('pow of 0, 1 and -1 never loops', () => {
    expect(PyInt.pow(0, 0)).toBe(1);
    expect(PyInt.pow(0, 5)).toBe(0);
    expect(PyInt.pow(1, 1000)).toBe(1);
    expect(PyInt.pow(-1, 7)).toBe(-1);
    expect(PyInt.pow(-1, 8)).toBe(1);
  });

  it('pow with a negative exponent is a float', () => {
    expect(PyInt.pow(2, -2)).toEqual(new PyFloat(0.25));
    expect(PyInt.pow(10, -3)).toEqual(new PyFloat(0.001));
    expect(errorOf(() => PyInt.pow(0, -1))).toEqual({
      type: Types.ZERO_DIVISION,
      text: '0.0 cannot be raised to a negative power',
    });
  });

  it('lshift checks the range, rshift fills with the sign', () => {
    expect(PyInt.lshift(1, 30)).toBe(1073741824);
    expect(PyInt.lshift(-1, 31)).toBe(-2147483648);
    expect(PyInt.lshift(0, 99)).toBe(0);
    expect(errorOf(() => PyInt.lshift(1, 31))).toEqual(overflow);
    expect(errorOf(() => PyInt.lshift(1, 32))).toEqual(overflow);
    expect(PyInt.rshift(-8, 1)).toBe(-4);
    expect(PyInt.rshift(-1, 40)).toBe(-1);
    expect(PyInt.rshift(9, 40)).toBe(0);
  });

  it('a negative shift count is a ValueError', () => {
    const negative = { type: Types.VALUE_ERROR, text: 'negative shift count' };
    expect(errorOf(() => PyInt.lshift(1, -1))).toEqual(negative);
    expect(errorOf(() => PyInt.rshift(9, -1))).toEqual(negative);
  });
});

describe('PyInt.fromDouble', () => {
  it('rejects NaN and the infinities with their own messages', () => {
    expect(errorOf(() => PyInt.fromDouble(NaN))).toEqual({
      type: Types.VALUE_ERROR,
      text: 'cannot convert float NaN to integer',
    });
    const inf = { type: Types.OVERFLOW, text: 'cannot convert float infinity to integer' };
    expect(errorOf(() => PyInt.fromDouble(Infinity))).toEqual(inf);
    expect(errorOf(() => PyInt.fromDouble(-Infinity))).toEqual(inf);
  });

  it('truncates toward zero inside the range and overflows outside', () => {
    expect(PyInt.fromDouble(2147483647.9)).toBe(2147483647);
    expect(PyInt.fromDouble(-2147483648.9)).toBe(-2147483648);
    expect(PyInt.fromDouble(-2.7)).toBe(-2);
    expect(Object.is(PyInt.fromDouble(-0.5), 0)).toBe(true);
    expect(errorOf(() => PyInt.fromDouble(2147483648))).toEqual(overflow);
    expect(errorOf(() => PyInt.fromDouble(-2147483649))).toEqual(overflow);
  });
});

describe('PyInt.binary', () => {
  it('dispatches on the Op.BIN_* code', () => {
    expect(PyInt.binary(Op.BIN_ADD, 2, 3)).toBe(5);
    expect(PyInt.binary(Op.BIN_SUB, 2, 3)).toBe(-1);
    expect(PyInt.binary(Op.BIN_MUL, 2, 3)).toBe(6);
    expect(PyInt.binary(Op.BIN_DIV, 1, 4)).toEqual(new PyFloat(0.25));
    expect(PyInt.binary(Op.BIN_FLOORDIV, -7, 2)).toBe(-4);
    expect(PyInt.binary(Op.BIN_MOD, -7, 2)).toBe(1);
    expect(PyInt.binary(Op.BIN_POW, 2, 10)).toBe(1024);
    expect(PyInt.binary(Op.BIN_LSHIFT, 1, 4)).toBe(16);
    expect(PyInt.binary(Op.BIN_RSHIFT, -8, 1)).toBe(-4);
  });

  it('and, or and xor follow int32 semantics, xor being the default arm', () => {
    expect(PyInt.binary(Op.BIN_AND, 12, 10)).toBe(8);
    expect(PyInt.binary(Op.BIN_AND, -1, 255)).toBe(255);
    expect(PyInt.binary(Op.BIN_OR, 12, 10)).toBe(14);
    expect(PyInt.binary(Op.BIN_XOR, 12, 10)).toBe(6);
  });
});

describe('PyRange.length (needs PyInt.overflow)', () => {
  it('raises OverflowError when the length does not fit an int', () => {
    expect(errorOf(() => new PyRange(-2147483648, 2147483647, 1).length())).toEqual(overflow);
  });

  it('answers the length when it fits', () => {
    expect(new PyRange(0, 10, 3).length()).toBe(4);
  });
});
