/**
 * The float half of `Fmt`: `repr(float)`, the fixed, scientific and general
 * presentations, and `float(text)`. All digits go through `BigDecimal` as the
 * Java does; no JS `toString`/`toPrecision`/`toFixed`.
 *
 * @see sanskrit/Fmt.java:13-247 at b066ee08c
 */
import { BigDecimal, MathContext } from '../decimal/BigDecimal.js';
import { javaTrim } from '../java-number-format.js';
import { isDigitAt } from './Fmt-spec.js';
import { PyFloat } from './PyFloat.js';

/** The largest precision `repr` tries (the digits of a double that read back exactly). */
const MAX_REPR_PRECISION = 17;
/** `repr` leaves the fixed notation below `1e-4` and from `1e16` (Fmt.java:49). */
const REPR_EXP_LOW = -4;
const REPR_EXP_HIGH = 16;

/**
 * The shortest `BigDecimal` that reads back as `a` (Fmt.java:25-38): the nearest rounding may not read back (the
 * interval of the texts that do is asymmetric below a power of two), the one on the other side may. The loop
 * runs at least once, so the first `r` is never read.
 *
 * @see sanskrit/Fmt.java:25-38 at b066ee08c
 */
function shortestDigits(a: number): BigDecimal {
  const bd = BigDecimal.fromDouble(a);
  let r = bd;
  for (let p = 1; p <= MAX_REPR_PRECISION; p++) {
    r = bd.round(new MathContext(p, 'HALF_EVEN'));
    if (Number(r.toString()) === a) break;
    const other = bd.round(new MathContext(p, bd.compareTo(r) > 0 ? 'UP' : 'DOWN'));
    if (other.compareTo(r) !== 0 && Number(other.toString()) === a) {
      r = other;
      break;
    }
  }
  return r;
}

/** The exponent notation of `repr`: `d.ddde+XX` (Fmt.java:50-57). */
function reprExponent(digits: string, exp: number): string {
  let s = digits.charAt(0);
  if (digits.length > 1) s += '.' + digits.slice(1);
  s += 'e' + (exp < 0 ? '-' : '+');
  const ae = Math.abs(exp);
  if (ae < 10) s += '0';
  return s + String(ae);
}

/** The positional notation of `repr` (Fmt.java:58-70). */
function reprPositional(digits: string, decpt: number): string {
  if (decpt <= 0) return '0.' + '0'.repeat(-decpt) + digits;
  if (decpt >= digits.length) return digits + '0'.repeat(decpt - digits.length) + '.0';
  return digits.slice(0, decpt) + '.' + digits.slice(decpt);
}

/** The text of `nan`, the infinities and the zeros (Fmt.java:17-22); `undefined` for a finite non-zero value. */
function reprSpecial(d: number): string | undefined {
  if (Number.isNaN(d)) return 'nan';
  if (d === Infinity || d === -Infinity) return d > 0 ? 'inf' : '-inf';
  if (d === 0) return 1 / d < 0 ? '-0.0' : '0.0';
  return undefined;
}

/** The digits of `r` without their trailing zeros (Fmt.java:39-44). */
function trimmedDigits(digits: string): string {
  let end = digits.length;
  while (end > 1 && digits.charAt(end - 1) === '0') end--;
  return digits.slice(0, end);
}

/**
 * repr(float): the shortest digits that read back as the same value.
 *
 * @see sanskrit/Fmt.java:16-72 at b066ee08c
 */
export function repr(d: number): string {
  const special = reprSpecial(d);
  if (special !== undefined) return special;
  const r = shortestDigits(Math.abs(d));
  const unscaled = r.unscaledValue().toString();
  const decpt = unscaled.length - r.scale();
  const digits = trimmedDigits(unscaled);
  const exp = decpt - 1;
  const body = exp < REPR_EXP_LOW || exp >= REPR_EXP_HIGH ? reprExponent(digits, exp) : reprPositional(digits, decpt);
  return (d < 0 ? '-' : '') + body;
}

/**
 * Digits of a finite non-negative value in the fixed notation.
 *
 * @see sanskrit/Fmt.java:74-86 at b066ee08c
 */
function fixed(a: number, prec: number): string {
  const exact = BigDecimal.fromDouble(a);
  if (prec <= exact.scale()) return exact.setScale(prec, 'HALF_EVEN').toPlainString();
  // the digits after the exact value are zeros: appended, so that the time is that of the length
  let s = exact.toPlainString();
  if (exact.scale() <= 0) s += '.';
  return s + '0'.repeat(Math.max(0, prec - Math.max(0, exact.scale())));
}

/** The digits and the exponent of `a` rounded to `prec + 1` digits (Fmt.java:91-105). */
function sciDigits(a: number, prec: number): { readonly digits: string; readonly exp: number } {
  if (a === 0) return { digits: '0'.repeat(prec + 1), exp: 0 };
  const r = BigDecimal.fromDouble(a).round(new MathContext(prec + 1, 'HALF_EVEN'));
  const digits = r.unscaledValue().toString();
  const exp = digits.length - r.scale() - 1;
  return { digits: digits.padEnd(prec + 1, '0').slice(0, prec + 1), exp };
}

/**
 * The scientific notation.
 *
 * @see sanskrit/Fmt.java:88-117 at b066ee08c
 */
function sci(a: number, prec: number, upper: boolean, alt: boolean): string {
  const { digits, exp } = sciDigits(a, prec);
  let s = digits.charAt(0);
  if (prec > 0 || alt) s += '.';
  s += digits.slice(1);
  s += (upper ? 'E' : 'e') + (exp < 0 ? '-' : '+');
  const ae = Math.abs(exp);
  if (ae < 10) s += '0';
  return s + String(ae);
}

/** The decimal exponent of `a` rounded to `prec` digits (Fmt.java:123-127). */
function generalExponent(a: number, prec: number): number {
  if (a === 0) return 0;
  const r = BigDecimal.fromDouble(a).round(new MathContext(prec, 'HALF_EVEN'));
  return r.unscaledValue().toString().length - r.scale() - 1;
}

/** Drops the trailing zeros of the mantissa of `s`, and a bare point (Fmt.java:135-148). */
function stripTrailingZeros(s: string, upper: boolean): string {
  const e = s.indexOf(upper ? 'E' : 'e');
  let mant = e < 0 ? s : s.slice(0, e);
  const tail = e < 0 ? '' : s.slice(e);
  if (mant.includes('.')) {
    let end = mant.length;
    while (mant.charAt(end - 1) === '0') end--;
    if (mant.charAt(end - 1) === '.') end--;
    mant = mant.slice(0, end);
  }
  return mant + tail;
}

/**
 * `dot0`: the presentation of a float with a precision and no type, which leaves the fixed notation one digit earlier.
 *
 * @see sanskrit/Fmt.java:119-150 at b066ee08c
 */
export function general(a: number, precision: number, upper: boolean, alt: boolean, dot0: boolean): string {
  const prec = precision === 0 ? 1 : precision;
  const x = generalExponent(a, prec);
  let s: string;
  if (x >= -4 && x < (dot0 ? prec - 1 : prec)) {
    s = fixed(a, prec - 1 - x);
    if (alt && !s.includes('.')) s += '.';
  } else s = sci(a, prec - 1, upper, alt);
  return alt ? s : stripTrailingZeros(s, upper);
}

/** `nan`/`inf` in the case of the presentation type (Fmt.java:155-158); `undefined` for a finite value. */
function nanOrInf(a: number, upper: boolean): string | undefined {
  if (Number.isNaN(a)) return upper ? 'NAN' : 'nan';
  if (a === Infinity || a === -Infinity) return upper ? 'INF' : 'inf';
  return undefined;
}

/**
 * Unsigned text of a finite or infinite value for a float presentation type.
 *
 * @see sanskrit/Fmt.java:152-171 at b066ee08c
 */
export function floatBody(a: number, type: string, prec: number, alt: boolean): string {
  const upper = type === 'E' || type === 'F' || type === 'G';
  const special = nanOrInf(a, upper);
  if (special !== undefined) return special;
  switch (type) {
    case 'f':
    case 'F': {
      const s = fixed(a, prec);
      return alt && prec === 0 ? s + '.' : s;
    }
    case 'e':
    case 'E':
      return sci(a, prec, upper, alt);
    default:
      return general(a, prec, upper, alt, false);
  }
}

/** @see sanskrit/Fmt.java:173-175 at b066ee08c */
export function negative(d: number): boolean {
  return d < 0 || (d === 0 && 1 / d < 0);
}

/** The digits of `s` from `from`, with single underscores between digits, and the index after them (Fmt.java:198-209). */
function digitRun(s: string, from: number): { readonly text: string; readonly end: number } {
  let text = '';
  let lastDigit = false;
  let i = from;
  for (; i < s.length; i++) {
    if (isDigitAt(s, i)) {
      text += s.charAt(i);
      lastDigit = true;
    } else if (s.charAt(i) === '_' && lastDigit && i + 1 < s.length && isDigitAt(s, i + 1)) {
      lastDigit = false;
    } else break;
  }
  return { text, end: i };
}

/** The exponent of a float literal: `[eE][+-]?digits`, `undefined` if it has no digit (Fmt.java:229-239). */
function exponentPart(s: string, from: number): { readonly text: string; readonly end: number } | undefined {
  let i = from + 1;
  let text = 'e';
  if (i < s.length && (s.charAt(i) === '+' || s.charAt(i) === '-')) text += s.charAt(i++);
  let ed = 0;
  for (; i < s.length && isDigitAt(s, i); i++, ed++) text += s.charAt(i);
  return ed === 0 ? undefined : { text, end: i };
}

/** `inf`, `infinity`, `nan` with a sign (Fmt.java:187-191); `undefined` when `rest` is none of them. */
function namedFloat(neg: boolean, rest: string): PyFloat | undefined {
  if (rest === 'inf' || rest === 'infinity') return new PyFloat(neg ? -Infinity : Infinity);
  if (rest === 'nan') return new PyFloat(NaN);
  return undefined;
}

/** The mantissa `digits [. digits]` from `i`; `undefined` when it has no digit (Fmt.java:195-228). */
function mantissa(s: string, from: number): { readonly text: string; readonly end: number } | undefined {
  const whole = digitRun(s, from);
  let text = whole.text;
  let end = whole.end;
  let digits = whole.text.length;
  if (end < s.length && s.charAt(end) === '.') {
    const frac = digitRun(s, end + 1);
    text += '.' + frac.text;
    end = frac.end;
    digits += frac.text.length;
  }
  return digits === 0 ? undefined : { text, end };
}

/** The exponent at `from` if there is one (Fmt.java:229-239): empty text when there is none. */
function optionalExponent(s: string, from: number): { readonly text: string; readonly end: number } | undefined {
  if (from < s.length && (s.charAt(from) === 'e' || s.charAt(from) === 'E')) return exponentPart(s, from);
  return { text: '', end: from };
}

/**
 * `float(text)`: the float the text names, `undefined` if it names none (Java `null`).
 *
 * @see sanskrit/Fmt.java:177-247 at b066ee08c
 */
export function parseFloat(text: string): PyFloat | undefined {
  const s = javaTrim(text);
  if (s.length === 0) return undefined;
  const signed = s.charAt(0) === '+' || s.charAt(0) === '-';
  const neg = s.charAt(0) === '-';
  const i = signed ? 1 : 0;
  const named = namedFloat(neg, s.slice(i).toLowerCase());
  if (named !== undefined) return named;
  const m = mantissa(s, i);
  if (m === undefined) return undefined;
  const x = optionalExponent(s, m.end);
  if (x === undefined || x.end !== s.length) return undefined;
  // Java wraps `Double.parseDouble` in `catch (NumberFormatException e) { return null; }` (Fmt.java:242-246); the
  // text built above is always in its grammar (sign, digits, point, `e`, sign, digits), so the catch cannot run
  return new PyFloat(Number((neg ? '-' : '') + m.text + x.text));
}
