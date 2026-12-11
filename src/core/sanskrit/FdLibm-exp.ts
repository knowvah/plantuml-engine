/**
 * Port-only: `java.lang.FdLibm.Exp` of JDK 21, the `StrictMath.exp` (StrictMath.java:274) that `FdLibm.Sinh` and
 * `FdLibm.Cosh` call (FdLibm.java:3156,3164,3225,3231,3239). `math.exp` itself stays JS `Math.exp`: `Math.exp` is an
 * intrinsic candidate (Math.java:330), so the jar's own value may vary with the JVM (DIVERGENCES.md, "Python `math`:
 * last-digit differences"). Hex constants are written as the shortest decimal of the same double.
 *
 * @see java.lang.FdLibm.Exp (JDK 21: java.base/java/lang/FdLibm.java:2430-2514)
 */
import { highWord, lowWord, withHighWord } from '../double-bits.js';

/** `EXP_SIGNIF_BITS` (FdLibm.java:76). */
const EXP_SIGNIF_BITS = 0x7fffffff;
/** `half` (FdLibm.java:2433). */
const HALF: readonly number[] = [0.5, -0.5];
/** `huge` (FdLibm.java:2434). */
const HUGE = 1.0e300;
/** `twom1000`, `0x1.0p-1000` (FdLibm.java:2435). */
const TWOM1000 = 9.332636185032189e-302;
/** `o_threshold`, `0x1.62e42fefa39efp9` (FdLibm.java:2436). */
const O_THRESHOLD = 709.782712893384;
/** `u_threshold`, `-0x1.74910d52d3051p9` (FdLibm.java:2437). */
const U_THRESHOLD = -745.1332191019411;
/** `ln2HI`, `+-0x1.62e42feep-1` (FdLibm.java:2438-2439). */
const LN2HI: readonly number[] = [0.6931471803691238, -0.6931471803691238];
/** `ln2LO`, `+-0x1.a39ef35793c76p-33` (FdLibm.java:2440-2441). */
const LN2LO: readonly number[] = [1.9082149292705877e-10, -1.9082149292705877e-10];
/** `invln2`, `0x1.71547652b82fep0` (FdLibm.java:2442). */
const INVLN2 = 1.4426950408889634;
/** `P1` ... `P5` (FdLibm.java:2444-2448): `0x1.555555555553ep-3` ... `0x1.6376972bea4d0p-25`. */
const P1 = 0.16666666666666602;
const P2 = -0.0027777777777015593;
const P3 = 0.00006613756321437934;
const P4 = -0.0000016533902205465252;
const P5 = 4.1381367970572385e-8;

/** `x` in the primary range after the argument reduction, with its parts and the power of two `k`. */
interface Reduced {
  readonly x: number;
  readonly hi: number;
  readonly lo: number;
  readonly k: number;
}

/** The argument reduction of `Exp.compute` (FdLibm.java:2478-2497): the reduced argument, or the result itself. */
function exp_reduce(x: number, hx: number, xsb: number): Reduced | number {
  if (hx > 0x3fd62e42) {
    // if |x| > 0.5 ln2
    let hi: number;
    let lo: number;
    let k: number;
    if (hx < 0x3ff0a2b2) {
      // and |x| < 1.5 ln2
      hi = x - (LN2HI[xsb] as number);
      lo = LN2LO[xsb] as number;
      k = 1 - xsb - xsb;
    } else {
      k = Math.trunc(INVLN2 * x + (HALF[xsb] as number)); // (int), in range: |x| < 746 here
      const t = k;
      hi = x - t * (LN2HI[0] as number); // t*ln2HI is exact here
      lo = t * (LN2LO[0] as number);
    }
    return { x: hi - lo, hi, lo, k };
  } else if (hx < 0x3e300000) {
    // when |x| < 2**-28
    if (HUGE + x > 1.0) return 1.0 + x; // trigger inexact
  }
  return { x, hi: 0.0, lo: 0.0, k: 0 };
}

/** The primary-range polynomial and the scaling by 2^k of `Exp.compute` (FdLibm.java:2498-2512). */
function exp_primary(r: Reduced): number {
  const { x, hi, lo, k } = r;
  const t = x * x;
  const c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k === 0) return 1.0 - ((x * c) / (c - 2.0) - x);
  const y = 1.0 - (lo - (x * c) / (2.0 - c) - hi);
  if (k >= -1021) return withHighWord(y, highWord(y) + (k << 20)); // add k to y's exponent
  return withHighWord(y, highWord(y) + ((k + 1000) << 20)) * TWOM1000;
}

/**
 * `StrictMath.exp(x)`: e^x, as the JDK's fdlibm computes it.
 *
 * @see java.lang.FdLibm.Exp#compute (JDK 21: java.base/java/lang/FdLibm.java:2450-2513)
 */
export function exp(x: number): number {
  const h = highWord(x);
  const xsb = (h >> 31) & 1; // sign bit of x
  const hx = h & EXP_SIGNIF_BITS; // high word of |x|
  if (hx >= 0x40862e42) {
    // if |x| >= 709.78...
    if (hx >= 0x7ff00000) {
      if (((hx & 0xfffff) | lowWord(x)) !== 0) return x + x; // NaN
      return xsb === 0 ? x : 0.0; // exp(+-inf) = {inf, 0}
    }
    if (x > O_THRESHOLD) return HUGE * HUGE; // overflow
    if (x < U_THRESHOLD) return TWOM1000 * TWOM1000; // underflow
  }
  const r = exp_reduce(x, hx, xsb);
  return typeof r === 'number' ? r : exp_primary(r);
}
