/**
 * Port-only: `java.lang.FdLibm.Asin`, `Acos` and `Atan` of JDK 21, which `Math.asin`, `Math.acos` and `Math.atan`
 * delegate to through `StrictMath` (Math.java:240,258,279; StrictMath.java:194,209,227). V8's `Math.asin` and siblings
 * are not fdlibm on every platform, so `sanskrit/MathLib.java`'s calls are reproduced here, statement for statement:
 * fdlibm uses only `+ - * /` and `sqrt`, which JS computes as IEEE-754 does. Hex constants are written as the
 * shortest decimal of the same double. Maintainer ruling 2026-12-11 (PR #346).
 *
 * @see java.lang.FdLibm.Asin (JDK 21: java.base/java/lang/FdLibm.java:1061-1319)
 */
import { highWord, lowWord, withLowWord } from '../double-bits.js';

/** `EXP_SIGNIF_BITS` (FdLibm.java:76): the high word of `|x|`. */
const EXP_SIGNIF_BITS = 0x7fffffff;
/** `EXP_BITS` (FdLibm.java:75). */
const EXP_BITS = 0x7ff00000;
/** `HUGE` (FdLibm.java:65). */
const HUGE = 1.0e300;

/**
 * `(x - x)/(x - x)`, fdlibm's NaN for an argument outside the domain: NaN for every `x` that reaches it (finite
 * `|x| > 1`, an infinity, a NaN). In C and Java the division also raises the IEEE invalid flag; JS has no flags, so
 * the value is all that remains, and written as a constant (CodeQL js/redundant-operation flags the expression).
 */
const NAN_INVALID = NaN;

/** `0x1.921fb54442d18p0`: pi/2 high part (Asin, Acos, FdLibm.java:1065,1153). */
const PIO2_HI = 1.5707963267948966;
/** `0x1.1a62633145c07p-54`: pi/2 low part (FdLibm.java:1066,1154). */
const PIO2_LO = 6.123233995736766e-17;
/** `0x1.921fb54442d18p-1`: pi/4 high part (FdLibm.java:1067). */
const PIO4_HI = 0.7853981633974483;
// The coefficients of R(x^2), the same in Asin (FdLibm.java:1069-1078) and Acos (FdLibm.java:1155-1164).
/** `0x1.5555555555555p-3` */
const PS0 = 0.16666666666666666;
/** `-0x1.4d61203eb6f7dp-2` */
const PS1 = -0.3255658186224009;
/** `0x1.9c1550e884455p-3` */
const PS2 = 0.20121253213486293;
/** `-0x1.48228b5688f3bp-5` */
const PS3 = -0.04005553450067941;
/** `0x1.9efe07501b288p-11` */
const PS4 = 0.0007915349942898145;
/** `0x1.23de10dfdf709p-15` */
const PS5 = 0.00003479331075960212;
/** `-0x1.33a271c8a2d4bp1` */
const QS1 = -2.403394911734414;
/** `0x1.02ae59c598ac8p1` */
const QS2 = 2.0209457602335057;
/** `-0x1.6066c1b8d0159p-1` */
const QS3 = -0.6882839716054533;
/** `0x1.3b8c5b12e9282p-4` */
const QS4 = 0.07703815055590194;

/** `p` of R(x^2) at `t`, as each method writes it inline. */
function pOf(t: number): number {
  return t * (PS0 + t * (PS1 + t * (PS2 + t * (PS3 + t * (PS4 + t * PS5)))));
}

/** `q` of R(x^2) at `t`, as each method writes it inline. */
function qOf(t: number): number {
  return 1.0 + t * (QS1 + t * (QS2 + t * (QS3 + t * QS4)));
}

/** `Asin.compute` for `|x| < 0.5` (FdLibm.java:1091-1103). */
function asin_small(x: number, ix: number): number {
  let t = 0;
  if (ix < 0x3e400000) {
    // if |x| < 2**-27: return x with inexact if x != 0
    if (HUGE + x > 1.0) return x;
  } else {
    t = x * x;
  }
  const w = pOf(t) / qOf(t);
  return x + x * w;
}

/** `Asin.compute` for `1 > |x| >= 0.5` (FdLibm.java:1104-1122). */
function asin_large(x: number, hx: number, ix: number): number {
  let w = 1.0 - Math.abs(x);
  let t = w * 0.5;
  let p = pOf(t);
  let q = qOf(t);
  const s = Math.sqrt(t);
  if (ix >= 0x3fef3333) {
    // if |x| > 0.975
    w = p / q;
    t = PIO2_HI - (2.0 * (s + s * w) - PIO2_LO);
  } else {
    w = withLowWord(s, 0);
    const c = (t - w * w) / (s + w);
    const r = p / q;
    p = 2.0 * s * r - (PIO2_LO - 2.0 * c);
    q = PIO4_HI - 2.0 * w;
    t = PIO4_HI - (p - q);
  }
  return hx > 0 ? t : -t;
}

/**
 * `Math.asin(x)`: the arcsine, in [-pi/2, pi/2]; NaN for `|x| > 1`.
 *
 * @see java.lang.FdLibm.Asin#compute (JDK 21: java.base/java/lang/FdLibm.java:1080-1123)
 */
export function asin(x: number): number {
  const hx = highWord(x);
  const ix = hx & EXP_SIGNIF_BITS;
  if (ix >= 0x3ff00000) {
    // |x| >= 1
    if (((ix - 0x3ff00000) | lowWord(x)) === 0) return x * PIO2_HI + x * PIO2_LO; // asin(1) = +-pi/2 with inexact
    return NAN_INVALID; // asin(|x| > 1) is NaN: `(x - x)/(x - x)` (FdLibm.java:1090)
  } else if (ix < 0x3fe00000) {
    return asin_small(x, ix);
  }
  return asin_large(x, hx, ix);
}

/** `Acos.compute` for `x > 0.5` (FdLibm.java:1198-1208). */
function acos_large(x: number): number {
  const z = (1.0 - x) * 0.5;
  const s = Math.sqrt(z);
  const df = withLowWord(s, 0);
  const c = (z - df * df) / (s + df);
  const r = pOf(z) / qOf(z);
  const w = r * s + c;
  return 2.0 * (df + w);
}

/**
 * `Math.acos(x)`: the arccosine, in [0, pi]; NaN for `|x| > 1`.
 *
 * @see java.lang.FdLibm.Acos#compute (JDK 21: java.base/java/lang/FdLibm.java:1166-1210)
 */
export function acos(x: number): number {
  const hx = highWord(x);
  const ix = hx & EXP_SIGNIF_BITS;
  if (ix >= 0x3ff00000) {
    // |x| >= 1
    if (((ix - 0x3ff00000) | lowWord(x)) === 0) return hx > 0 ? 0.0 : Math.PI + 2.0 * PIO2_LO; // acos(1) = 0, acos(-1) = pi
    return NAN_INVALID; // acos(|x| > 1) is NaN: `(x - x)/(x - x)` (FdLibm.java:1179)
  }
  if (ix < 0x3fe00000) {
    // |x| < 0.5
    if (ix <= 0x3c600000) return PIO2_HI + PIO2_LO; // if |x| < 2**-57
    const z = x * x;
    const r = pOf(z) / qOf(z);
    return PIO2_HI - (x - (PIO2_LO - x * r));
  } else if (hx < 0) {
    // x < -0.5
    const z = (1.0 + x) * 0.5;
    const s = Math.sqrt(z);
    const r = pOf(z) / qOf(z);
    const w = r * s - PIO2_LO;
    return Math.PI - 2.0 * (s + w);
  }
  return acos_large(x);
}

/** `atanhi` (FdLibm.java:1235-1240): atan(0.5), atan(1.0), atan(1.5), atan(inf), high parts. */
const ATANHI: readonly number[] = [0.4636476090008061, 0.7853981633974483, 0.982793723247329, 1.5707963267948966];
/** `atanlo` (FdLibm.java:1242-1247): the low parts. */
const ATANLO: readonly number[] = [
  2.2698777452961687e-17, 3.061616997868383e-17, 1.3903311031230998e-17, 6.123233995736766e-17,
];
/** `aT` (FdLibm.java:1249-1261), `0x1.555555555550dp-2` ... `0x1.0ad3ae322da11p-6`. */
const AT: readonly number[] = [
  0.3333333333333293, -0.19999999999876483, 0.14285714272503466, -0.11111110405462356, 0.09090887133436507,
  -0.0769187620504483, 0.06661073137387531, -0.058335701337905735, 0.049768779946159324, -0.036531572744216916,
  0.016285820115365782,
];

/** `aT[i]`, for the fixed indices of the polynomial. */
const at = (i: number): number => AT[i] as number;

/** The argument reduction of `Atan.compute` for `|x| >= 0.4375` (FdLibm.java:1286-1305): `[id, reduced x]`. */
function atan_reduce(x: number, ix: number): readonly [number, number] {
  const a = Math.abs(x);
  if (ix < 0x3ff30000) {
    // |x| < 1.1875
    if (ix < 0x3fe60000) return [0, (2.0 * a - 1.0) / (2.0 + a)]; // 7/16 <= |x| < 11/16
    return [1, (a - 1.0) / (a + 1.0)]; // 11/16 <= |x| < 19/16
  }
  if (ix < 0x40038000) return [2, (a - 1.5) / (1.0 + 1.5 * a)]; // |x| < 2.4375
  return [3, -1.0 / a]; // 2.4375 <= |x| < 2^66
}

/** The polynomial and the result of `Atan.compute` (FdLibm.java:1306-1317). */
function atan_poly(x: number, hx: number, id: number): number {
  let z = x * x;
  const w = z * z;
  // break sum from i=0 to 10 aT[i]z**(i+1) into odd and even poly
  const s1 = z * (at(0) + w * (at(2) + w * (at(4) + w * (at(6) + w * (at(8) + w * at(10))))));
  const s2 = w * (at(1) + w * (at(3) + w * (at(5) + w * (at(7) + w * at(9)))));
  if (id < 0) return x - x * (s1 + s2);
  z = (ATANHI[id] as number) - (x * (s1 + s2) - (ATANLO[id] as number) - x);
  return hx < 0 ? -z : z;
}

/**
 * `Math.atan(x)`: the arctangent, in [-pi/2, pi/2].
 *
 * @see java.lang.FdLibm.Atan#compute (JDK 21: java.base/java/lang/FdLibm.java:1263-1318)
 */
export function atan(x: number): number {
  const hx = highWord(x);
  const ix = hx & EXP_SIGNIF_BITS;
  if (ix >= 0x44100000) {
    // if |x| >= 2^66
    if (ix > EXP_BITS || (ix === EXP_BITS && lowWord(x) !== 0)) return x + x; // NaN
    return hx > 0 ? (ATANHI[3] as number) + (ATANLO[3] as number) : -(ATANHI[3] as number) - (ATANLO[3] as number);
  }
  if (ix < 0x3fdc0000) {
    // |x| < 0.4375; |x| < 2^-29 returns x with inexact
    if (ix < 0x3e200000 && HUGE + x > 1.0) return x;
    return atan_poly(x, hx, -1);
  }
  const [id, reduced] = atan_reduce(x, ix);
  return atan_poly(reduced, hx, id);
}
