/**
 * The numeric builtins: `round`, `divmod`, `pow`, `hex`/`oct`/`bin`.
 * Split from `Builtins.ts` (D1, D4).
 *
 * @see sanskrit/Builtins.java:245-327 at b066ee08c
 */
import { BigDecimal } from '../decimal/BigDecimal.js';
import { Op } from './Op.js';
import { copySign, rint } from './PyOps-numbers.js';
import { PyFloat } from './PyFloat.js';
import { PyInt } from './PyInt.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { count } from './Builtins-convert.js';

/** Below this many digits, `round(int, n)` is 0: an int has at most 10 digits. @see Builtins.java:257 */
const ROUND_INT_MIN_DIGITS = -10;
/** Above this many digits, `round(float, n)` is the float itself. @see Builtins.java:271 */
const ROUND_FLOAT_MAX_DIGITS = 400;
/** Below this many digits, `round(float, n)` is a signed zero. @see Builtins.java:273 */
const ROUND_FLOAT_MIN_DIGITS = -400;

/** `round(int, n)` for a negative `n` (Builtins.java:257-260). */
function roundInt(x: number, n: number): number {
  if (n < ROUND_INT_MIN_DIGITS) return 0;
  return PyInt.box(BigDecimal.valueOf(x).setScale(n, 'HALF_EVEN').longValue());
}

/** `round(float)` with no digits (Builtins.java:264-269). */
function roundFloatToInt(d: number): number {
  if (Number.isNaN(d)) throw PyOps.err(Types.VALUE_ERROR, 'cannot convert float NaN to integer');
  if (d === Infinity || d === -Infinity) throw PyOps.err(Types.OVERFLOW, 'cannot convert float infinity to integer');
  return PyInt.fromDouble(rint(d));
}

/** `round(float, n)` (Builtins.java:271-276). */
function roundFloatTo(x: PyFloat, n: number): PyFloat {
  const d = x.v;
  if (Number.isNaN(d) || d === Infinity || d === -Infinity || n > ROUND_FLOAT_MAX_DIGITS) return x;
  if (n < ROUND_FLOAT_MIN_DIGITS) return new PyFloat(copySign(0.0, d));
  const r = BigDecimal.fromDouble(d).setScale(n, 'HALF_EVEN').doubleValue();
  return new PyFloat(r === 0 ? copySign(0.0, d) : r);
}

/**
 * `round(x[, n])`.
 *
 * @see sanskrit/Builtins.java:247-279 at b066ee08c
 */
export function round(a: readonly unknown[]): unknown {
  count('round', a, 1, 2);
  let x = a[0];
  const hasN = a.length === 2 && a[1] !== PyNone.NONE;
  const n = hasN ? PyOps.asIndex(a[1]) : 0;
  if (typeof x === 'boolean') x = PyOps.asInt(x);
  if (typeof x === 'number') return !hasN || n >= 0 ? x : roundInt(x, n);
  if (x instanceof PyFloat) return hasN ? roundFloatTo(x, n) : roundFloatToInt(x.v);
  throw PyOps.err(Types.TYPE_ERROR, `type ${PyOps.typeName(x)} doesn't define __round__ method`);
}

/**
 * `divmod(x, y)`.
 *
 * @see sanskrit/Builtins.java:281-295 at b066ee08c
 */
export function divmod(x: unknown, y: unknown): PyTuple {
  if (PyOps.isIntLike(x) && PyOps.isIntLike(y)) {
    const a = PyOps.asInt(x);
    const b = PyOps.asInt(y);
    return new PyTuple([PyInt.floorDiv(a, b), PyInt.mod(a, b)]);
  }
  if (PyOps.isNum(x) && PyOps.isNum(y)) {
    const a = PyOps.asDouble(x);
    const b = PyOps.asDouble(y);
    if (b === 0) throw PyOps.err(Types.ZERO_DIVISION, 'float divmod()');
    return new PyTuple([new PyFloat(PyOps.floatFloorDiv(a, b)), new PyFloat(PyOps.floatMod(a, b))]);
  }
  throw PyOps.err(
    Types.TYPE_ERROR,
    `unsupported operand type(s) for divmod(): '${PyOps.typeName(x)}' and '${PyOps.typeName(y)}'`,
  );
}

/**
 * The three-argument `pow` on `long`s (Builtins.java:303-319). `r * b` and
 * `b * b` are below `m * m`, up to 2^62 for an int32 modulus, which a
 * `number` cannot hold: `bigint` carries them (D5).
 */
function powMod(base: number, exp: number, mod: number): number {
  const m = BigInt(Math.abs(mod));
  let r = 1n % m;
  // Math.floorMod(base, m)
  let b = ((BigInt(base) % m) + m) % m;
  let e = exp;
  while (e > 0) {
    if ((e & 1) !== 0) r = (r * b) % m;
    b = (b * b) % m;
    e >>= 1;
  }
  if (mod < 0 && r !== 0n) r += BigInt(mod);
  return Number(r);
}

/**
 * `pow(x, y[, mod])`.
 *
 * @see sanskrit/Builtins.java:297-320 at b066ee08c
 */
export function pow(a: readonly unknown[]): unknown {
  count('pow', a, 2, 3);
  if (a.length === 2) return PyOps.binary(Op.BIN_POW, a[0], a[1]);
  if (!PyOps.isIntLike(a[0]) || !PyOps.isIntLike(a[1]) || !PyOps.isIntLike(a[2])) {
    throw PyOps.err(Types.TYPE_ERROR, 'pow() 3rd argument not allowed unless all arguments are integers');
  }
  const mod = PyOps.asInt(a[2]);
  const exp = PyOps.asInt(a[1]);
  if (mod === 0) throw PyOps.err(Types.VALUE_ERROR, 'pow() 3rd argument cannot be 0');
  if (exp < 0) throw PyOps.err(Types.VALUE_ERROR, 'pow() with a negative exponent and a modulus is not supported');
  return powMod(PyOps.asInt(a[0]), exp, mod);
}

/**
 * `hex`, `oct`, `bin`.
 *
 * @see sanskrit/Builtins.java:322-327 at b066ee08c
 */
export function radix(x: unknown, base: number, prefix: string): string {
  if (!PyOps.isIntLike(x)) {
    throw PyOps.notAnInteger(x);
  }
  const v = PyOps.asInt(x);
  return `${v < 0 ? '-' : ''}${prefix}${Math.abs(v).toString(base)}`;
}
