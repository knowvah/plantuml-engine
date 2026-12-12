/**
 * Port-only: `java.lang.FdLibm.Sinh`, `Cosh` and `Tanh` of JDK 21, which `Math.sinh`, `Math.cosh` and `Math.tanh`
 * delegate to through `StrictMath` (Math.java:2670,2698,2738; StrictMath.java:2117,2143,2176). Their `StrictMath.exp`
 * and `StrictMath.expm1` are the ported `FdLibm.Exp` and `FdLibm.Expm1`. Statement for statement. Maintainer ruling
 * 2026-12-11 (PR #346).
 *
 * @see java.lang.FdLibm.Sinh (JDK 21: java.base/java/lang/FdLibm.java:3118-3172)
 */
import { highWord, lowWord } from '../double-bits.js';
import { exp } from './FdLibm-exp.js';
import { expm1 } from './FdLibm-log1p-expm1.js';

/** `EXP_SIGNIF_BITS` (FdLibm.java:76). */
const EXP_SIGNIF_BITS = 0x7fffffff;
/** `EXP_BITS` (FdLibm.java:75). */
const EXP_BITS = 0x7ff00000;
/** `shuge` (Sinh, FdLibm.java:3121). */
const SHUGE = 1.0e307;
/** `huge` (Cosh, FdLibm.java:3197). */
const HUGE = 1.0e300;
/** `tiny` (Tanh, FdLibm.java:3275). */
const TINY = 1.0e-300;
/** The low word of the overflow threshold of `sinh` and `cosh` (FdLibm.java:3163,3238), compared unsigned. */
const OVERFLOW_LOW_WORD = 0x8fb9f87d;

/**
 * Whether `|x|` with high word `ix` is at most the overflow threshold `0x408633ce_8fb9f87d` (FdLibm.java:3160-3163,
 * 3235-3238). Sinh compares `Long.compareUnsigned` over the sign-extended ints and Cosh `Integer.compareUnsigned`;
 * both order the 32-bit low words as unsigned.
 */
function belowOverflow(x: number, ix: number): boolean {
  return ix < 0x408633ce || (ix === 0x408633ce && lowWord(x) >>> 0 <= OVERFLOW_LOW_WORD);
}

/** `Sinh.compute` for `|x| < 22` (FdLibm.java:3141-3152). */
function sinh_small(x: number, ix: number, h: number): number {
  // |x| < 2**-28: sinh(tiny) = tiny with inexact
  if (ix < 0x3e300000 && SHUGE + x > 1.0) return x;
  const t = expm1(Math.abs(x));
  if (ix < 0x3ff00000) return h * (2.0 * t - (t * t) / (t + 1.0));
  return h * (t + t / (t + 1.0));
}

/**
 * `Math.sinh(x)`: the hyperbolic sine.
 *
 * @see java.lang.FdLibm.Sinh#compute (JDK 21: java.base/java/lang/FdLibm.java:3123-3171)
 */
export function sinh(x: number): number {
  const jx = highWord(x);
  const ix = jx & EXP_SIGNIF_BITS; // high word of |x|
  if (ix >= EXP_BITS) return x + x; // x is INF or NaN
  const h = jx < 0 ? -0.5 : 0.5;
  if (ix < 0x40360000) return sinh_small(x, ix, h); // |x| in [0,22]: sign(x)*0.5*(E+E/(E+1))
  if (ix < 0x40862e42) return h * exp(Math.abs(x)); // |x| in [22, log(maxdouble)]: 0.5*exp(|x|)
  if (belowOverflow(x, ix)) {
    // |x| in [log(maxdouble), overflowthreshold]
    const w = exp(0.5 * Math.abs(x));
    const t = h * w;
    return t * w;
  }
  return x * SHUGE; // |x| > overflowthreshold, sinh(x) overflow
}

/** `Cosh.compute` for `|x| < 0.5*ln2` (FdLibm.java:3213-3221). */
function cosh_small(x: number, ix: number): number {
  const t = expm1(Math.abs(x));
  const w = 1.0 + t;
  if (ix < 0x3c800000) return w; // cosh(tiny) = 1
  return 1.0 + (t * t) / (w + w);
}

/**
 * `Math.cosh(x)`: the hyperbolic cosine.
 *
 * @see java.lang.FdLibm.Cosh#compute (JDK 21: java.base/java/lang/FdLibm.java:3199-3246)
 */
export function cosh(x: number): number {
  const ix = highWord(x) & EXP_SIGNIF_BITS; // high word of |x|
  if (ix >= EXP_BITS) return x * x; // x is INF or NaN
  if (ix < 0x3fd62e43) return cosh_small(x, ix); // |x| in [0,0.5*ln2]: 1+expm1(|x|)^2/(2*exp(|x|))
  if (ix < 0x40360000) {
    // |x| in [0.5*ln2, 22]: (exp(|x|) + 1/exp(|x|))/2
    const t = exp(Math.abs(x));
    return 0.5 * t + 0.5 / t;
  }
  if (ix < 0x40862e42) return 0.5 * exp(Math.abs(x)); // |x| in [22, log(maxdouble)]: 0.5*exp(|x|)
  if (belowOverflow(x, ix)) {
    // |x| in [log(maxdouble), overflowthreshold]
    const w = exp(0.5 * Math.abs(x));
    const t = 0.5 * w;
    return t * w;
  }
  return HUGE * HUGE; // |x| > overflowthreshold, cosh(x) overflow
}

/**
 * `Math.tanh(x)`: the hyperbolic tangent.
 *
 * @see java.lang.FdLibm.Tanh#compute (JDK 21: java.base/java/lang/FdLibm.java:3277-3309)
 */
export function tanh(x: number): number {
  const jx = highWord(x);
  const ix = jx & EXP_SIGNIF_BITS; // high word of |x|
  if (ix >= EXP_BITS) {
    // x is INF or NaN: tanh(+-inf) = +-1, tanh(NaN) = NaN
    return jx >= 0 ? 1.0 / x + 1.0 : 1.0 / x - 1.0;
  }
  let z: number;
  if (ix < 0x40360000) {
    // |x| < 22
    if (ix < 0x3c800000) return x * (1.0 + x); // |x| < 2**-55: tanh(small) = small
    if (ix >= 0x3ff00000) {
      // |x| >= 1
      const t = expm1(2.0 * Math.abs(x));
      z = 1.0 - 2.0 / (t + 2.0);
    } else {
      const t = expm1(-2.0 * Math.abs(x));
      z = -t / (t + 2.0);
    }
  } else {
    z = 1.0 - TINY; // |x| > 22, return +-1; raised inexact flag
  }
  return jx >= 0 ? z : -z;
}
