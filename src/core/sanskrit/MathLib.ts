/**
 * The `math` module.
 *
 * Java's `Math.*` become the JDK's fdlibm where JDK 21's `Math` delegates to `StrictMath` (`hypot` in `FdLibm.ts`;
 * `asin`, `acos`, `atan`, `sinh`, `cosh`, `tanh`, `expm1`, `log1p` in `FdLibm-*.ts`, maintainer ruling 2026-12-11,
 * PR #346): there the jar's value is the same on every JVM and V8's is not on every platform. The intrinsic
 * candidates (`sin`, `cos`, `tan`, `exp`, `log`, `log10`, `atan2`, `pow`; Math.java:184-750) stay JS `Math.*`; the
 * JDK's and V8's agree to the last digit only most of the time (task T17: journaled with its input, not rounded).
 * Maintainer ruling 2026-12-10 (#214 review): recorded in DIVERGENCES.md as forced by the JS runtime.
 *
 * @see sanskrit/MathLib.java:3-250 at b066ee08c
 */
import { BigDecimal } from '../decimal/BigDecimal.js';
import { Builtin, type BuiltinFn } from './Builtin.js';
import { cosh, sinh, tanh } from './FdLibm-hyperbolic.js';
import { expm1, log1p as fdlibmLog1p } from './FdLibm-log1p-expm1.js';
import { acos, asin, atan } from './FdLibm-trig.js';
import { getExponent, hypot, scalbOne } from './FdLibm.js';
import { Methods } from './Methods.js';
import { Op } from './Op.js';
import { PyFloat } from './PyFloat.js';
import { PyInt } from './PyInt.js';
import { PyModule } from './PyModule.js';
import { copySign, rint } from './PyOps-numbers.js';
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';

/** `Math.toDegrees` and `Math.toRadians` of JDK 21 (Math.java:163,169): a multiplication, not `x * 180 / PI`. */
const RADIANS_TO_DEGREES = 57.29577951308232;
const DEGREES_TO_RADIANS = 0.017453292519943295;
const DOMAIN_ERROR = 'math domain error';

type D1 = (x: number) => number;
type D2 = (x: number, y: number) => number;

/**
 * Argument counting shared by the module functions (`Fmt0.count`).
 *
 * @see sanskrit/MathLib.java:242-249 at b066ee08c
 */
function count(name: string, a: readonly unknown[], n: number): void {
  if (a.length !== n) {
    throw PyOps.err(Types.TYPE_ERROR, `${name}() takes exactly ${n} argument${n === 1 ? '' : 's'} (${a.length} given)`);
  }
}

/** @see sanskrit/MathLib.java:16-18 at b066ee08c */
function put(m: PyModule, name: string, fn: BuiltinFn): void {
  m.members.set(name, new Builtin(name, fn));
}

/** @see sanskrit/MathLib.java:20-22 at b066ee08c */
function arg(a: readonly unknown[], i: number): number {
  return PyOps.asDouble(a[i]);
}

/** @see sanskrit/MathLib.java:24-35 at b066ee08c */
function one(m: PyModule, name: string, f: D1, checkDomain: boolean): void {
  put(m, name, (_in, a) => {
    count(name, a, 1);
    const x = arg(a, 0);
    const r = f(x);
    if (checkDomain && Number.isNaN(r) && !Number.isNaN(x)) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
    if (Math.abs(r) === Infinity && Math.abs(x) !== Infinity) throw PyOps.err(Types.OVERFLOW, 'math range error');
    return new PyFloat(r);
  });
}

/** @see sanskrit/MathLib.java:37-46 at b066ee08c */
function two(m: PyModule, name: string, f: D2): void {
  put(m, name, (_in, a) => {
    count(name, a, 2);
    const x = arg(a, 0);
    const y = arg(a, 1);
    const r = f(x, y);
    if (Number.isNaN(r) && !Number.isNaN(x) && !Number.isNaN(y)) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
    return new PyFloat(r);
  });
}

/** @see sanskrit/MathLib.java:48-55 at b066ee08c */
function isClose(a: number, b: number, rel: number, abs: number): boolean {
  if (a === b) return true;
  if (Math.abs(a) === Infinity || Math.abs(b) === Infinity) return false;
  const diff = Math.abs(b - a);
  return diff <= Math.abs(rel * b) || diff <= Math.abs(rel * a) || diff <= abs;
}

/** @see sanskrit/MathLib.java:70-76 at b066ee08c */
function log1p(a: unknown[]): PyFloat {
  count('log1p', a, 1);
  const x = arg(a, 0);
  if (x <= -1) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
  return new PyFloat(fdlibmLog1p(x));
}

/** @see sanskrit/MathLib.java:77-86 at b066ee08c */
function log2(a: unknown[]): PyFloat {
  count('log2', a, 1);
  const x = arg(a, 0);
  if (x <= 0) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
  const e = getExponent(x);
  if (x === scalbOne(e)) return new PyFloat(e);
  return new PyFloat(Math.log(x) / Math.log(2));
}

/** @see sanskrit/MathLib.java:94-107 at b066ee08c */
function gcd(a: unknown[]): unknown {
  // `g` and `x` stay within |int32| (`Math.abs((long) asInt)` is at most 2^31), so `number` is exact
  let g = 0;
  for (const o of a) {
    if (!PyOps.isIntLike(o)) {
      throw PyOps.notAnInteger(o);
    }
    let x = Math.abs(PyOps.asInt(o));
    while (x !== 0) {
      const t = g % x;
      g = x;
      x = t;
    }
  }
  return PyOps.binary(Op.BIN_ADD, 0, PyInt.box(g));
}

/** @see sanskrit/MathLib.java:108-121 at b066ee08c */
function factorial(a: unknown[]): number {
  count('factorial', a, 1);
  const arg0 = a[0];
  if (!PyOps.isIntLike(arg0)) {
    throw PyOps.notAnInteger(arg0);
  }
  const n = PyOps.asInt(arg0);
  if (n < 0) throw PyOps.err(Types.VALUE_ERROR, 'factorial() not defined for negative values');
  // Java `long r`: `r` is checked to be an int after every step, so `r * i` is below 2^31 * 14 and exact
  let r = 1;
  for (let i = 2; i <= n; i++) {
    r *= i;
    PyInt.check(r);
  }
  return PyInt.box(r);
}

/** @see sanskrit/MathLib.java:122-138 at b066ee08c */
function fsum(a: unknown[]): PyFloat {
  count('fsum', a, 1);
  let sum = BigDecimal.ZERO;
  const it = PyOps.getIter(a[0]);
  let special = 0;
  let hasSpecial = false;
  for (let x = it.next(); x !== undefined; x = it.next()) {
    const d = PyOps.asDouble(x);
    if (!Number.isFinite(d)) {
      special += d;
      hasSpecial = true;
    } else sum = sum.add(BigDecimal.fromDouble(d));
  }
  return new PyFloat(hasSpecial ? special : sum.doubleValue());
}

/** The default `rel_tol` of `isclose` (MathLib.java:141,145,149). */
const DEFAULT_REL_TOL = 1e-9;
/** The default `abs_tol` of `isclose` (MathLib.java:141,145,150). */
const DEFAULT_ABS_TOL = 0.0;

/** `isclose` with keywords (MathLib.java:143-152; the plain one at :139-142 is replaced by it, as `put` is a map put). */
function isCloseKw(a: unknown[], kw: Map<string, unknown> | undefined): boolean {
  count('isclose', a, 2);
  if (kw === undefined) return isClose(arg(a, 0), arg(a, 1), DEFAULT_REL_TOL, DEFAULT_ABS_TOL);
  Methods.noKw(kw, 'isclose', 'rel_tol', 'abs_tol');
  const rel = kw.has('rel_tol') ? PyOps.asDouble(kw.get('rel_tol')) : DEFAULT_REL_TOL;
  const abs = kw.has('abs_tol') ? PyOps.asDouble(kw.get('abs_tol')) : DEFAULT_ABS_TOL;
  return isClose(arg(a, 0), arg(a, 1), rel, abs);
}

/** @see sanskrit/MathLib.java:168-185 at b066ee08c */
function log(a: unknown[]): PyFloat {
  if (a.length < 1 || a.length > 2) throw PyOps.err(Types.TYPE_ERROR, `log expected 1 or 2 arguments, got ${a.length}`);
  const x = arg(a, 0);
  if (x <= 0) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
  let r = Math.log(x);
  if (a.length === 2) {
    const b = arg(a, 1);
    if (b <= 0) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
    const lb = Math.log(b);
    if (lb === 0) throw PyOps.err(Types.ZERO_DIVISION, 'float division by zero');
    r /= lb;
  }
  return new PyFloat(r);
}

/** `Math.fmod` of the Java `x % y` after its two domain checks (MathLib.java:194-200). */
function fmod(x: number, y: number): number {
  if (y === 0 && !Number.isNaN(x)) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
  if (Math.abs(x) === Infinity) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
  return x % y;
}

/** @see sanskrit/MathLib.java:201-212 at b066ee08c */
function pow(a: unknown[]): PyFloat {
  count('pow', a, 2);
  const x = arg(a, 0);
  const y = arg(a, 1);
  if (x === 0 && y < 0) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
  if (x < 0 && !Number.isNaN(y) && Math.abs(y) !== Infinity && y !== rint(y)) {
    throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
  }
  const r = PyOps.cPow(x, y);
  if (Math.abs(r) === Infinity && Math.abs(x) !== Infinity && Math.abs(y) !== Infinity) {
    throw PyOps.err(Types.OVERFLOW, 'math range error');
  }
  return new PyFloat(r);
}

/** `floor`, `ceil` and `trunc`: an int is itself, a float goes through `f` (MathLib.java:213-230). */
function rounding(name: string, f: D1): BuiltinFn {
  return (_in, a) => {
    count(name, a, 1);
    if (PyOps.isIntLike(a[0])) return PyOps.asInt(a[0]);
    return PyInt.fromDouble(f(arg(a, 0)));
  };
}

/** `isnan`, `isinf`, `isfinite` (MathLib.java:89-93,231-238). */
function predicate(name: string, f: (x: number) => boolean): BuiltinFn {
  return (_in, a) => {
    count(name, a, 1);
    return f(arg(a, 0));
  };
}

/** The constants and the first group of functions (MathLib.java:59-93). */
function createConstantsAndBasics(m: PyModule): void {
  m.members.set('pi', new PyFloat(Math.PI));
  m.members.set('e', new PyFloat(Math.E));
  m.members.set('inf', new PyFloat(Infinity));
  m.members.set('nan', new PyFloat(NaN));
  m.members.set('tau', new PyFloat(2 * Math.PI));
  one(m, 'sinh', sinh, false);
  one(m, 'cosh', cosh, false);
  one(m, 'tanh', tanh, false);
  one(m, 'expm1', expm1, false);
  one(m, 'degrees', (x) => x * RADIANS_TO_DEGREES, false);
  one(m, 'radians', (x) => x * DEGREES_TO_RADIANS, false);
  put(m, 'log1p', (_in, a) => log1p(a));
  put(m, 'log2', (_in, a) => log2(a));
  two(m, 'hypot', hypot);
  two(m, 'copysign', copySign);
  put(
    m,
    'isfinite',
    predicate('isfinite', (x) => !Number.isNaN(x) && Math.abs(x) !== Infinity),
  );
}

/** gcd, factorial, fsum, isclose (MathLib.java:94-152). */
function createIntegerAndSums(m: PyModule): void {
  put(m, 'gcd', (_in, a) => gcd(a));
  put(m, 'factorial', (_in, a) => factorial(a));
  put(m, 'fsum', (_in, a) => fsum(a));
  // MathLib.java:139-142 puts a plain `isclose` that :143-152 replaces at once; only the second is reachable
  m.members.set(
    'isclose',
    new Builtin(
      'isclose',
      (_in, a) => isCloseKw(a, undefined),
      (_in, a, kw) => isCloseKw(a, kw ?? new Map<string, unknown>()),
    ),
  );
}

/** The trigonometric, exponential and logarithmic group (MathLib.java:153-200). */
function createTrigExpLog(m: PyModule): void {
  one(m, 'sin', Math.sin, true);
  one(m, 'cos', Math.cos, true);
  one(m, 'tan', Math.tan, true);
  one(m, 'asin', asin, true);
  one(m, 'acos', acos, true);
  one(m, 'atan', atan, false);
  one(m, 'exp', Math.exp, false);
  one(m, 'fabs', Math.abs, false);
  put(m, 'sqrt', (_in, a) => {
    count('sqrt', a, 1);
    const x = arg(a, 0);
    if (x < 0) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
    return new PyFloat(Math.sqrt(x));
  });
  put(m, 'log', (_in, a) => log(a));
  put(m, 'log10', (_in, a) => {
    count('log10', a, 1);
    const x = arg(a, 0);
    if (x <= 0) throw PyOps.err(Types.VALUE_ERROR, DOMAIN_ERROR);
    return new PyFloat(Math.log10(x));
  });
  two(m, 'atan2', Math.atan2);
  two(m, 'fmod', fmod);
}

/** pow, the rounding functions and the float predicates (MathLib.java:201-238). */
function createPowRoundingPredicates(m: PyModule): void {
  put(m, 'pow', (_in, a) => pow(a));
  put(m, 'floor', rounding('floor', Math.floor));
  put(m, 'ceil', rounding('ceil', Math.ceil));
  put(m, 'trunc', rounding('trunc', Math.trunc));
  put(m, 'isnan', predicate('isnan', Number.isNaN));
  put(
    m,
    'isinf',
    predicate('isinf', (x) => Math.abs(x) === Infinity),
  );
}

/**
 * The module.
 *
 * @see sanskrit/MathLib.java:57-240 at b066ee08c
 */
function create(): PyModule {
  const m = new PyModule('math');
  createConstantsAndBasics(m);
  createIntegerAndSums(m);
  createTrigExpLog(m);
  createPowRoundingPredicates(m);
  return m;
}

export class MathLib {
  private constructor() {}

  /**
   * The `math` module.
   *
   * @see sanskrit/MathLib.java:57-240 at b066ee08c
   */
  static readonly create: () => PyModule = create;
}
