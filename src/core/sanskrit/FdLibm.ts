/**
 * Port-only: the parts of `java.lang.FdLibm` and `java.lang.Math` that `MathLib` reaches and whose result JS
 * `Math` does not reproduce. `Math.hypot` of V8 is another algorithm (scaling and Kahan summation) and differs
 * from the JDK's fdlibm in the last digit for about two thirds of random inputs; the fdlibm one uses only
 * `+ - *` and `sqrt`, which JS computes as IEEE-754 does, so it is ported exactly (JDK 21, `StrictMath.hypot`,
 * which `Math.hypot` calls). The other JS `Math` functions stay (task T17: a last-ulp disagreement is journaled).
 *
 * @see java.lang.FdLibm.Hypot#compute (JDK 21: java.base/java/lang/FdLibm.java:1968-2071)
 */
import { fromHighWord, highWord } from '../double-bits.js';

const TWO_MINUS_600 = 2 ** -600;
const TWO_PLUS_600 = 2 ** 600;
/** `0x1.00000_ffff_ffffp500` */
const A_LIMIT_500 = (1 + (2 ** 32 - 1) / 2 ** 52) * 2 ** 500;
const MIN_NORMAL = 2 ** -1022;
const EXP_BIAS = 1023;
const HIGH_SHIFT = 20;
/** The 11 exponent bits of a high word, once shifted down. */
const EXP_MASK = 0x7ff;
/** `0x00100000`: one unit of exponent in a high word. */
const HIGH_EXP_ONE = 1 << HIGH_SHIFT;
/** `0x25800000`: 600 units of exponent in a high word, the scaling by 2^600. */
const HIGH_EXP_600 = 600 << HIGH_SHIFT;
/** `0x3c00000`: 60 units of exponent in a high word, the ratio 2^60 past which `b` is lost in `a`. */
const HIGH_EXP_60 = 60 << HIGH_SHIFT;
const TWO_MINUS_500 = 2 ** -500;
const TWO_PLUS_1022 = 2 ** 1022;

/** The high 32 bits of a double as a signed int (`__HI`). */
const hi = highWord;
/** The double whose high word is `h` and whose low word is 0 (`__HI(t, h)` of a zero `t`). */
const fromHigh = fromHighWord;

/** `Math.getExponent(d)`: the unbiased exponent; 1024 for a NaN or an infinity, -1023 for a zero or a subnormal. */
export function getExponent(d: number): number {
  return ((hi(d) >> HIGH_SHIFT) & EXP_MASK) - EXP_BIAS;
}

/**
 * `Math.scalb(1.0, e)`: 2^e, rounded to nearest even where it is not representable (infinity above 2^1023, 0
 * below 2^-1075).
 */
export function scalbOne(e: number): number {
  if (e > 1023) return Infinity;
  if (e >= -1022) return powerOfTwoD(e);
  if (e >= -1074) return MIN_NORMAL * powerOfTwoD(e + 1022); // exact: both are powers of two
  return 0;
}

/** `Math.powerOfTwoD(n)`: 2^n for n in [-1022, 1023]. */
function powerOfTwoD(n: number): number {
  return fromHigh((n + EXP_BIAS) << HIGH_SHIFT);
}

/** What `hypotScale` gives: the result itself (`b` is zero), or the scaled operands and their exponent `k`. */
type HypotScaled =
  | { readonly done: true; readonly value: number }
  | { readonly done: false; a: number; b: number; ha: number; hb: number; k: number };

/** The scaling of the operands of `hypot` when `a` is huge or `b` tiny (FdLibm.java:2022-2047). */
function hypotScale(a: number, b: number, ha: number, hb: number): HypotScaled {
  let k = 0;
  let r = { a, b, ha, hb };
  if (a > A_LIMIT_500) {
    r = { a: a * TWO_MINUS_600, b: b * TWO_MINUS_600, ha: ha - HIGH_EXP_600, hb: hb - HIGH_EXP_600 };
    k += 600;
  }
  if (r.b < TWO_MINUS_500) {
    if (r.b < MIN_NORMAL) {
      if (r.b === 0) return { done: true, value: r.a };
      const t1 = TWO_PLUS_1022;
      return { done: false, ...r, a: r.a * t1, b: r.b * t1, k: k - 1022 };
    }
    return {
      done: false,
      a: r.a * TWO_PLUS_600,
      b: r.b * TWO_PLUS_600,
      ha: r.ha + HIGH_EXP_600,
      hb: r.hb + HIGH_EXP_600,
      k: k - 600,
    };
  }
  return { done: false, ...r, k };
}

/** The core of `hypot` on medium sized `a >= b` (FdLibm.java:2048-2065). */
function hypotMedium(a: number, b: number, ha: number, hb: number): number {
  const w = a - b;
  if (w > b) {
    const t1 = fromHigh(ha);
    const t2 = a - t1;
    return Math.sqrt(t1 * t1 - (b * -b - t2 * (a + t1)));
  }
  const a2 = a + a;
  const y1 = fromHigh(hb);
  const y2 = b - y1;
  const t1 = fromHigh(ha + HIGH_EXP_ONE);
  const t2 = a2 - t1;
  return Math.sqrt(t1 * y1 - (w * -w - (t1 * y2 + t2 * b)));
}

/**
 * `Math.hypot`: sqrt(x*x + y*y) without undue overflow or underflow, as the JDK's fdlibm computes it.
 *
 * @see java.lang.FdLibm.Hypot#compute (JDK 21: java.base/java/lang/FdLibm.java:1976-2070)
 */
export function hypot(x: number, y: number): number {
  let a = Math.abs(x);
  let b = Math.abs(y);
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return a === Infinity || b === Infinity ? Infinity : a + b;
  }
  if (b > a) [a, b] = [b, a];
  const ha = hi(a);
  const hb = hi(b);
  if (ha - hb > HIGH_EXP_60) return a + b; // x / y > 2**60
  const s = hypotScale(a, b, ha, hb);
  if (s.done) return s.value;
  const w = hypotMedium(s.a, s.b, s.ha, s.hb);
  return s.k !== 0 ? powerOfTwoD(s.k) * w : w;
}
