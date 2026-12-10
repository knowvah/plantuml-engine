/**
 * The integers of the interpreter. A Python int is a `number` that is always
 * an int32 (Java `Integer`, D2): an operation whose exact result does not fit
 * raises an OverflowError, it never wraps around. Every operation that can
 * overflow, and every test of the range, is here, so the 32-bit rule is
 * written once. The arguments are the values of two ints, the results are
 * ints (or a `PyFloat` for a true division or a negative power).
 *
 * Arithmetic notes (D5). Java computes `(long) x op y`; here an int32 sum,
 * difference or product is either exact in a `number` or already far outside
 * int32 (a product reaches 2^62, which a double rounds but cannot bring back
 * into range), so the range test gives Java's answer. A `number` result is
 * kept free of `-0` with `| 0` wherever a Java `int` would print `0`.
 *
 * @see sanskrit/PyInt.java:11-171 at b066ee08c
 */
import type { PyError } from './PyError.js';
import { PyFloat } from './PyFloat.js';
import { Op } from './Op.js';
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';
import { INT_MAX } from './int-bounds.js';

/** @see sanskrit/PyInt.java:15 at b066ee08c */
const MIN = -2147483648;
/** @see sanskrit/PyInt.java:16 at b066ee08c */
const MAX = INT_MAX;
/** `(int) d` accepts less than this (PyInt.java:50). */
const DOUBLE_LIMIT_HIGH = 2147483648.0;
/** and more than this (PyInt.java:50). */
const DOUBLE_LIMIT_LOW = -2147483649.0;
/** The largest exponent of a base other than 0, 1, -1 that fits (PyInt.java:113). */
const MAX_POW_EXPONENT = 31;
/** The shift count from which every int shifted left overflows / right is its sign (PyInt.java:129,137). */
const INT_BITS = 32;

export class PyInt {
  private constructor() {}

  /** @see sanskrit/PyInt.java:18-20 at b066ee08c */
  static overflow(): PyError {
    return PyOps.err(Types.OVERFLOW, 'integer overflow (this interpreter has 32-bit integers)');
  }

  /**
   * True if the value is the value of an int. The Java `long` is a `number`
   * below 2^53 here (D5); a larger one is not an int either way.
   *
   * @see sanskrit/PyInt.java:22-25 at b066ee08c
   */
  static fits(v: number): boolean {
    return v === (v | 0);
  }

  /**
   * True if the float is a whole number that fits in an int. Java compares
   * `d == Math.rint(d)`: true for every whole number, for the infinities and
   * false for NaN; the range test removes the infinities, so `Number.isInteger`
   * is the same test.
   *
   * @see sanskrit/PyInt.java:27-30 at b066ee08c
   */
  static isWholeInt(d: number): boolean {
    return Number.isInteger(d) && d >= MIN && d <= MAX;
  }

  /**
   * The value as an int, or an OverflowError. A `-0` becomes 0.
   *
   * @see sanskrit/PyInt.java:32-37 at b066ee08c
   */
  static check(v: number): number {
    if (v !== (v | 0)) throw PyInt.overflow();
    return v | 0;
  }

  /**
   * Java's boxed form of {@link PyInt.check}; here the same number.
   *
   * @see sanskrit/PyInt.java:39-42 at b066ee08c
   */
  static box(v: number): number {
    return PyInt.check(v);
  }

  /**
   * A float truncated towards zero, as `int()`; errors for NaN, the infinities
   * and out of range values.
   *
   * @see sanskrit/PyInt.java:44-53 at b066ee08c
   */
  static fromDouble(d: number): number {
    if (Number.isNaN(d)) throw PyOps.err(Types.VALUE_ERROR, 'cannot convert float NaN to integer');
    if (d === Infinity || d === -Infinity) {
      throw PyOps.err(Types.OVERFLOW, 'cannot convert float infinity to integer');
    }
    if (d >= DOUBLE_LIMIT_HIGH || d <= DOUBLE_LIMIT_LOW) throw PyInt.overflow();
    return Math.trunc(d) | 0;
  }

  /** @see sanskrit/PyInt.java:55-57 at b066ee08c */
  static add(x: number, y: number): number {
    return PyInt.box(x + y);
  }

  /** @see sanskrit/PyInt.java:59-61 at b066ee08c */
  static sub(x: number, y: number): number {
    return PyInt.box(x - y);
  }

  /** @see sanskrit/PyInt.java:63-65 at b066ee08c */
  static mul(x: number, y: number): number {
    return PyInt.box(x * y);
  }

  /** @see sanskrit/PyInt.java:67-71 at b066ee08c */
  static neg(x: number): number {
    if (x === MIN) throw PyInt.overflow();
    return -x | 0;
  }

  /** @see sanskrit/PyInt.java:73-77 at b066ee08c */
  static abs(x: number): number {
    if (x === MIN) throw PyInt.overflow();
    return Math.abs(x);
  }

  /**
   * `x // y`: Java's `Math.floorDiv` on longs, then the range test (only
   * `MIN // -1` leaves the range). `%` is exact on int32, so the quotient is
   * truncated and lowered by one when the signs differ and a remainder is left.
   *
   * @see sanskrit/PyInt.java:79-84 at b066ee08c
   */
  static floorDiv(x: number, y: number): number {
    if (y === 0) throw PyOps.err(Types.ZERO_DIVISION, 'integer division or modulo by zero');
    let q = Math.trunc(x / y);
    if (x % y !== 0 && x < 0 !== y < 0) q -= 1;
    return PyInt.box(q);
  }

  /**
   * `x % y`: the sign of the result is the sign of y (`Math.floorMod`).
   *
   * @see sanskrit/PyInt.java:86-91 at b066ee08c
   */
  static mod(x: number, y: number): number {
    if (y === 0) throw PyOps.err(Types.ZERO_DIVISION, 'integer modulo by zero');
    const m = x % y;
    return (m !== 0 && m < 0 !== y < 0 ? m + y : m) | 0;
  }

  /**
   * `x / y`, always a float.
   *
   * @see sanskrit/PyInt.java:93-98 at b066ee08c
   */
  static trueDiv(x: number, y: number): PyFloat {
    if (y === 0) throw PyOps.err(Types.ZERO_DIVISION, 'division by zero');
    return new PyFloat(x / y);
  }

  /**
   * `x ** y`: a float when y is negative. `Math.pow` here is V8's, Java's is
   * the JDK's; they may differ in the last ulp for some inputs (the task
   * contract's pitfall list).
   *
   * @see sanskrit/PyInt.java:100-122 at b066ee08c
   */
  static pow(x: number, y: number): number | PyFloat {
    if (y < 0) {
      if (x === 0) throw PyOps.err(Types.ZERO_DIVISION, '0.0 cannot be raised to a negative power');
      return new PyFloat(Math.pow(x, y));
    }
    if (x === 0) return y === 0 ? 1 : 0;
    if (x === 1) return 1;
    if (x === -1) return (y & 1) === 0 ? 1 : -1;
    return PyInt.pow_loop(x, y);
  }

  /** The exponent check and the multiplication loop of `pow` (PyInt.java:112-121). */
  private static pow_loop(x: number, y: number): number {
    if (y > MAX_POW_EXPONENT) throw PyInt.overflow();
    let r = 1;
    for (let i = 0; i < y; i++) {
      r *= x;
      if (r !== (r | 0)) throw PyInt.overflow();
    }
    return r | 0;
  }

  /** @see sanskrit/PyInt.java:124-132 at b066ee08c */
  static lshift(x: number, y: number): number {
    if (y < 0) throw PyOps.err(Types.VALUE_ERROR, 'negative shift count');
    if (x === 0) return 0;
    if (y >= INT_BITS) throw PyInt.overflow();
    // `(long) x << y` with y < 32: x * 2^y, below 2^62; a double cannot round it back into int range.
    return PyInt.box(x * 2 ** y);
  }

  /** @see sanskrit/PyInt.java:134-140 at b066ee08c */
  static rshift(x: number, y: number): number {
    if (y < 0) throw PyOps.err(Types.VALUE_ERROR, 'negative shift count');
    if (y >= INT_BITS) return x < 0 ? -1 : 0;
    return x >> y;
  }

  /**
   * The binary operator `op` (an `Op.BIN_*` code) applied to two ints.
   *
   * @see sanskrit/PyInt.java:142-170 at b066ee08c
   */
  static binary(op: number, x: number, y: number): number | PyFloat {
    switch (op) {
      case Op.BIN_ADD:
        return PyInt.add(x, y);
      case Op.BIN_SUB:
        return PyInt.sub(x, y);
      case Op.BIN_MUL:
        return PyInt.mul(x, y);
      case Op.BIN_DIV:
        return PyInt.trueDiv(x, y);
      case Op.BIN_FLOORDIV:
        return PyInt.floorDiv(x, y);
      case Op.BIN_MOD:
        return PyInt.mod(x, y);
      case Op.BIN_POW:
        return PyInt.pow(x, y);
      default:
        return PyInt.binary_bits(op, x, y);
    }
  }

  /** The shift and bit arms of `binary`, with its `default` (PyInt.java:159-168). */
  private static binary_bits(op: number, x: number, y: number): number {
    switch (op) {
      case Op.BIN_LSHIFT:
        return PyInt.lshift(x, y);
      case Op.BIN_RSHIFT:
        return PyInt.rshift(x, y);
      case Op.BIN_AND:
        return x & y;
      case Op.BIN_OR:
        return x | y;
      default:
        return x ^ y;
    }
  }
}
