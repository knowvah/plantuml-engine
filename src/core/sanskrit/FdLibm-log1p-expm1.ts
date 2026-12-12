/**
 * Port-only: `java.lang.FdLibm.Log1p` and `Expm1` of JDK 21, which `Math.log1p` and `Math.expm1` delegate to through
 * `StrictMath` (Math.java:2806,2843; StrictMath.java:2232,2265). `Expm1` is also what `FdLibm.Sinh`, `Cosh` and `Tanh`
 * call. Statement for statement; hex constants are written as the shortest decimal of the same double. Maintainer
 * ruling 2026-12-11 (PR #346).
 *
 * @see java.lang.FdLibm.Log1p (JDK 21: java.base/java/lang/FdLibm.java:2795-2891)
 * @see java.lang.FdLibm.Expm1 (JDK 21: java.base/java/lang/FdLibm.java:2987-3099)
 */
import { highWord, lowWord, withHighWord } from '../double-bits.js';

/** `EXP_SIGNIF_BITS` (FdLibm.java:76). */
const EXP_SIGNIF_BITS = 0x7fffffff;
/** `EXP_BITS` (FdLibm.java:75). */
const EXP_BITS = 0x7ff00000;
/** `SIGN_BIT` (FdLibm.java:74), as the int32 it is in Java. */
const SIGN_BIT = 0x80000000 | 0;
/** `TWO54`, `0x1.0p54` (FdLibm.java:64). */
const TWO54 = 2 ** 54;
/** `ln2_hi`, `0x1.62e42feep-1` (Log1p and Expm1, FdLibm.java:2796,2991). */
const LN2_HI = 0.6931471803691238;
/** `ln2_lo`, `0x1.a39ef35793c76p-33` (FdLibm.java:2797,2992). */
const LN2_LO = 1.9082149292705877e-10;
/** `Lp1` ... `Lp7` (FdLibm.java:2798-2804): `0x1.5555555555593p-1` ... `0x1.2f112df3e5244p-3`. */
const LP1 = 0.6666666666666735;
const LP2 = 0.3999999999940942;
const LP3 = 0.2857142874366239;
const LP4 = 0.22222198432149784;
const LP5 = 0.1818357216161805;
const LP6 = 0.15313837699209373;
const LP7 = 0.14798198605116586;
/** `0xbfd2_bec3` (FdLibm.java:2830): an int literal, so negative; the high word of -0.2929. */
const HX_MINUS_0_2929 = 0xbfd2bec3 | 0;

/** The state `Log1p.compute` carries from its argument reduction to its polynomial. */
interface Log1pState {
  readonly k: number;
  readonly f: number;
  readonly hu: number;
  readonly c: number;
}

/** The default state of `Log1p.compute` (FdLibm.java:2807-2813): `k = 1`, `f = c = hu = 0`. */
const LOG1P_START: Log1pState = { k: 1, f: 0, hu: 0, c: 0 };

/** `Log1p.compute` for `x < 0.41422` (FdLibm.java:2814-2835): the result, or the state to continue from. */
function log1p_small(x: number, hx: number, ax: number): number | Log1pState {
  if (ax >= 0x3ff00000) {
    // x <= -1.0: log1p(-1) = -inf, log1p(x < -1) = NaN
    return x === -1.0 ? -Infinity : NaN;
  }
  if (ax < 0x3e200000) {
    // |x| < 2**-29; raise inexact; |x| < 2**-54
    if (TWO54 + x > 0.0 && ax < 0x3c900000) return x;
    return x - x * x * 0.5;
  }
  if (hx > 0 || hx <= HX_MINUS_0_2929) return { k: 0, f: x, hu: 1, c: 0 }; // -0.2929 < x < 0.41422
  return LOG1P_START;
}

/** The argument reduction of `Log1p.compute` when `k != 0` (FdLibm.java:2841-2863). */
function log1p_reduce(x: number, hx: number): Log1pState {
  let u: number;
  let hu: number;
  let k: number;
  let c = 0;
  if (hx < 0x43400000) {
    u = 1.0 + x;
    hu = highWord(u); // high word of u
    k = (hu >> 20) - 1023;
    c = k > 0 ? 1.0 - (u - x) : x - (u - 1.0); // correction term
    c /= u;
  } else {
    u = x;
    hu = highWord(u); // high word of u
    k = (hu >> 20) - 1023;
    c = 0;
  }
  hu &= 0x000fffff;
  if (hu < 0x6a09e) {
    u = withHighWord(u, hu | 0x3ff00000); // normalize u
  } else {
    k += 1;
    u = withHighWord(u, hu | 0x3fe00000); // normalize u/2
    hu = (0x00100000 - hu) >> 2;
  }
  return { k, f: u - 1.0, hu, c };
}

/** The polynomial and the result of `Log1p.compute` (FdLibm.java:2865-2889). */
function log1p_poly(st: Log1pState): number {
  const { k, f, hu } = st;
  let c = st.c;
  const hfsq = 0.5 * f * f;
  if (hu === 0) {
    // |f| < 2**-20
    if (f === 0.0) {
      if (k === 0) return 0.0;
      c += k * LN2_LO;
      return k * LN2_HI + c;
    }
    const R = hfsq * (1.0 - 0.66666666666666666 * f);
    if (k === 0) return f - R;
    return k * LN2_HI - (R - (k * LN2_LO + c) - f);
  }
  const s = f / (2.0 + f);
  const z = s * s;
  const R = z * (LP1 + z * (LP2 + z * (LP3 + z * (LP4 + z * (LP5 + z * (LP6 + z * LP7))))));
  if (k === 0) return f - (hfsq - s * (hfsq + R));
  return k * LN2_HI - (hfsq - (s * (hfsq + R) + (k * LN2_LO + c)) - f);
}

/**
 * `Math.log1p(x)`: ln(1 + x), accurate near zero; -Infinity at -1, NaN below.
 *
 * @see java.lang.FdLibm.Log1p#compute (JDK 21: java.base/java/lang/FdLibm.java:2806-2890)
 */
export function log1p(x: number): number {
  const hx = highWord(x); // high word of x
  const ax = hx & EXP_SIGNIF_BITS;
  let st = LOG1P_START;
  if (hx < 0x3fda827a) {
    // x < 0.41422
    const r = log1p_small(x, hx, ax);
    if (typeof r === 'number') return r;
    st = r;
  }
  if (hx >= EXP_BITS) return x + x;
  if (st.k !== 0) st = log1p_reduce(x, hx);
  return log1p_poly(st);
}

/** `huge` (FdLibm.java:2988). */
const HUGE = 1.0e300;
/** `tiny` (FdLibm.java:2989). */
const TINY = 1.0e-300;
/** `o_threshold`, `0x1.62e42fefa39efp9` (FdLibm.java:2990). */
const O_THRESHOLD = 709.782712893384;
/** `invln2`, `0x1.71547652b82fep0` (FdLibm.java:2993). */
const INVLN2 = 1.4426950408889634;
/** `Q1` ... `Q5` (FdLibm.java:2995-2999): `-0x1.11111111110f4p-5` ... `-0x1.afdb76e09c32dp-23`. */
const Q1 = -0.03333333333333313;
const Q2 = 0.0015873015872548146;
const Q3 = -0.0000793650757867488;
const Q4 = 0.000004008217827329362;
const Q5 = -2.0109921818362437e-7;

/** `x` in the primary range after the argument reduction of `Expm1.compute`, its correction `c` and `k`. */
interface Expm1Reduced {
  readonly x: number;
  readonly c: number;
  readonly k: number;
}

/** The filter for huge and non-finite arguments of `Expm1.compute` (FdLibm.java:3011-3030). */
function expm1_filter(x: number, hx: number, xsb: number): number | undefined {
  if (hx >= 0x4043687a) {
    // if |x| >= 56*ln2
    if (hx >= 0x40862e42) {
      // if |x| >= 709.78...
      if (hx >= 0x7ff00000) {
        if (((hx & 0xfffff) | lowWord(x)) !== 0) return x + x; // NaN
        return xsb === 0 ? x : -1.0; // exp(+-inf) = {inf, -1}
      }
      if (x > O_THRESHOLD) return HUGE * HUGE; // overflow
    }
    // x < -56*ln2: return -1.0 with inexact
    if (xsb !== 0 && x + TINY < 0.0) return TINY - 1.0;
  }
  return undefined;
}

/** The argument reduction of `Expm1.compute` (FdLibm.java:3032-3057): the reduced argument, or the result. */
function expm1_reduce(x: number, hx: number, xsb: number): Expm1Reduced | number {
  if (hx > 0x3fd62e42) {
    // if |x| > 0.5 ln2
    let hi: number;
    let lo: number;
    let k: number;
    if (hx < 0x3ff0a2b2) {
      // and |x| < 1.5 ln2
      [hi, lo, k] = xsb === 0 ? [x - LN2_HI, LN2_LO, 1] : [x + LN2_HI, -LN2_LO, -1];
    } else {
      k = Math.trunc(INVLN2 * x + (xsb === 0 ? 0.5 : -0.5)); // (int), in range: |x| < 710 here
      const t = k;
      hi = x - t * LN2_HI; // t*ln2_hi is exact here
      lo = t * LN2_LO;
    }
    const xr = hi - lo;
    return { x: xr, c: hi - xr - lo, k };
  } else if (hx < 0x3c900000) {
    // when |x| < 2**-54, return x with inexact flags when x != 0
    const t = HUGE + x;
    return x - (t - (HUGE + x));
  }
  return { x, c: 0, k: 0 };
}

/** The scaling by 2^k of `Expm1.compute` for `k` outside -1..1 (FdLibm.java:3080-3095). */
function expm1_scale(x: number, e: number, k: number): number {
  if (k <= -2 || k > 56) {
    // suffice to return exp(x) - 1
    const y = 1.0 - (e - x);
    return withHighWord(y, highWord(y) + (k << 20)) - 1.0; // add k to y's exponent
  }
  if (k < 20) {
    const t = withHighWord(1.0, 0x3ff00000 - (0x200000 >> k)); // t = 1-2^-k
    const y = t - (e - x);
    return withHighWord(y, highWord(y) + (k << 20)); // add k to y's exponent
  }
  const t = withHighWord(1.0, (0x3ff - k) << 20); // 2^-k
  let y = x - (e + t);
  y += 1.0;
  return withHighWord(y, highWord(y) + (k << 20)); // add k to y's exponent
}

/** The primary-range polynomial of `Expm1.compute` (FdLibm.java:3059-3079). */
function expm1_primary(r: Expm1Reduced): number {
  const { x, c, k } = r;
  const hfx = 0.5 * x;
  const hxs = x * hfx;
  const r1 = 1.0 + hxs * (Q1 + hxs * (Q2 + hxs * (Q3 + hxs * (Q4 + hxs * Q5))));
  const t = 3.0 - r1 * hfx;
  let e = hxs * ((r1 - t) / (6.0 - x * t));
  if (k === 0) return x - (x * e - hxs); // c is 0
  e = x * (e - c) - c;
  e -= hxs;
  if (k === -1) return 0.5 * (x - e) - 0.5;
  if (k === 1) return x < -0.25 ? -2.0 * (e - (x + 0.5)) : 1.0 + 2.0 * (x - e);
  return expm1_scale(x, e, k);
}

/**
 * `Math.expm1(x)`: e^x - 1, accurate near zero.
 *
 * @see java.lang.FdLibm.Expm1#compute (JDK 21: java.base/java/lang/FdLibm.java:3001-3098)
 */
export function expm1(x: number): number {
  const h = highWord(x); // high word of x
  const xsb = h & SIGN_BIT; // sign bit of x
  const hx = h & EXP_SIGNIF_BITS; // high word of |x|
  const filtered = expm1_filter(x, hx, xsb);
  if (filtered !== undefined) return filtered;
  const r = expm1_reduce(x, hx, xsb);
  return typeof r === 'number' ? r : expm1_primary(r);
}
