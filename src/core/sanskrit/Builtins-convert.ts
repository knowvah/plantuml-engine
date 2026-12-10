/**
 * The conversions of the builtin types: `int()`, `float()`, `dict()`,
 * `range()` and the helpers they share (`count`, `noKw`). Split from
 * `Builtins.ts` (D1, D4).
 *
 * @see sanskrit/Builtins.java:91-243 at b066ee08c
 */
import { javaTrim } from '../java-number-format.js';
import { Fmt } from './Fmt.js';
import type { Interp } from './Interp.js';
import { Methods } from './Methods.js';
import { PyDict } from './PyDict.js';
import type { PyError } from './PyError.js';
import { PyFloat } from './PyFloat.js';
import { PyInt } from './PyInt.js';
import { PyOps } from './PyOps.js';
import { PyRange } from './PyRange.js';
import { PyStr } from './PyStr.js';
import { Types } from './Types.js';
import { arityExpectation } from './int-bounds.js';

/** `4294967296L`: the value past which `parseInt` stops reading digits (Builtins.java:153). */
const PARSE_LIMIT = 4294967296;

/**
 * TypeError unless the call has `min` to `max` arguments.
 *
 * @see sanskrit/Builtins.java:91-98 at b066ee08c
 */
export function count(name: string, a: readonly unknown[], min: number, max: number): void {
  if (a.length < min || a.length > max) {
    const exp = arityExpectation(min, max);
    throw PyOps.err(Types.TYPE_ERROR, `${name}() takes ${exp} argument${max === 1 ? '' : 's'} (${a.length} given)`);
  }
}

/** @see sanskrit/Builtins.java:100-102 at b066ee08c */
export function noKw(name: string, kw: ReadonlyMap<string, unknown>, ...allowed: string[]): void {
  Methods.noKw(kw, name, ...allowed);
}

/** The ValueError of a text `int()` cannot read (Builtins.java:150-151,159-160,162). */
function badLiteral(givenBase: number, text: string): PyError {
  return PyOps.err(Types.VALUE_ERROR, `invalid literal for int() with base ${givenBase}: ${PyOps.repr(text)}`);
}

/** The code of `'0'`, `'a'` and `'A'` (Builtins.java:142,144,146). */
const CODE_0 = 0x30;
const CODE_LOWER_A = 0x61;
const CODE_UPPER_A = 0x41;
/** The value of the letter `a`/`A` as a digit. */
const LETTER_DIGIT_BASE = 10;
/** What `digitOf` gives for a character that is no digit in any base: above every base (Builtins.java:148). */
const NOT_A_DIGIT = 99;

/** The value of a digit character in any base, or {@link NOT_A_DIGIT} (Builtins.java:141-148). */
function digitOf(c: string): number {
  if (c >= '0' && c <= '9') return c.charCodeAt(0) - CODE_0;
  if (c >= 'a' && c <= 'z') return c.charCodeAt(0) - CODE_LOWER_A + LETTER_DIGIT_BASE;
  if (c >= 'A' && c <= 'Z') return c.charCodeAt(0) - CODE_UPPER_A + LETTER_DIGIT_BASE;
  return NOT_A_DIGIT;
}

/** The state `parseInt` carries from the prefix to the digits. */
interface IntScan {
  /** The index of the first character after the sign and the prefix. */
  i: number;
  /** The base, 10 for base 0 without a prefix. */
  base: number;
  /** True after a prefix: an underscore may follow it (`0x_f`). */
  lastDigit: boolean;
}

/** The base a prefix letter names, 0 for none (Builtins.java:120). */
function prefixBase(p: string): number {
  return p === 'x' ? 16 : p === 'o' ? 8 : p === 'b' ? 2 : 0;
}

/** The base a `0x`, `0o` or `0b` prefix at `i` selects, 0 for none (Builtins.java:118-122). */
function prefixAt(s: string, i: number, base: number): number {
  if (i + 1 >= s.length || s.charAt(i) !== '0') return 0;
  const pb = prefixBase(s.charAt(i + 1).toLowerCase());
  return pb !== 0 && (base === 0 || base === pb) ? pb : 0;
}

/** The prefix `0x`, `0o` or `0b` of a text, as Builtins.java:117-129 reads it. */
function intPrefix(s: string, start: number, givenBase: number): IntScan {
  if (givenBase !== 0 && givenBase !== 16 && givenBase !== 8 && givenBase !== 2) {
    return { i: start, base: givenBase, lastDigit: false };
  }
  const pb = prefixAt(s, start, givenBase);
  if (pb !== 0) return { i: start + 2, base: pb, lastDigit: true };
  return { i: start, base: givenBase === 0 ? 10 : givenBase, lastDigit: false };
}

/** What the digit loop of `parseInt` reads: the value, the digit count and the last-was-a-digit flag. */
interface Digits {
  v: number;
  digits: number;
  lastDigit: boolean;
}

/**
 * The digit loop of `parseInt` (Builtins.java:132-157).
 *
 * @see sanskrit/Builtins.java:132-157 at b066ee08c
 */
function scanDigits(text: string, s: string, scan: IntScan, givenBase: number): Digits {
  const r: Digits = { v: 0, digits: 0, lastDigit: scan.lastDigit };
  for (let i = scan.i; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === '_' && r.lastDigit && i + 1 < s.length) {
      r.lastDigit = false;
      continue;
    }
    const d = digitOf(c);
    if (d >= scan.base) throw badLiteral(givenBase, text);
    r.v = r.v * scan.base + d;
    if (r.v > PARSE_LIMIT) throw PyInt.overflow();
    r.digits++;
    r.lastDigit = true;
  }
  return r;
}

/**
 * `int(text, base)`.
 *
 * `v` is a Java `long` that stays below 4294967296 * 36 + 36 < 2^53 (the loop
 * stops at 4294967296), so a `number` holds it exactly (D5).
 *
 * @see sanskrit/Builtins.java:106-166 at b066ee08c
 */
export function parseInt(text: string, givenBase: number): number {
  const s = javaTrim(text);
  const sign = s.charAt(0);
  const scan = intPrefix(s, sign === '+' || sign === '-' ? 1 : 0, givenBase);
  const r = scanDigits(text, s, scan, givenBase);
  if (r.digits === 0 || !r.lastDigit) throw badLiteral(givenBase, text);
  if (leadingZeroLiteral(s, scan, givenBase) && r.v !== 0) throw badLiteral(0, text);
  return PyInt.check(sign === '-' ? -r.v : r.v);
}

/** With the base 0 the text is a literal of the language: 010 is not one (Builtins.java:130-131). */
function leadingZeroLiteral(s: string, scan: IntScan, givenBase: number): boolean {
  return givenBase === 0 && scan.base === 10 && scan.i < s.length && s.charAt(scan.i) === '0';
}

/** `int(x, base)` with an explicit base (Builtins.java:175-182). */
function toIntBase(a: readonly unknown[]): number {
  const x = a[0];
  if (!PyStr.is(x)) throw PyOps.err(Types.TYPE_ERROR, "int() can't convert non-string with explicit base");
  const base = PyOps.asIndex(a[1]);
  if (base !== 0 && (base < 2 || base > 36)) {
    throw PyOps.err(Types.VALUE_ERROR, 'int() base must be >= 2 and <= 36, or 0');
  }
  return parseInt(PyStr.text(x), base);
}

/**
 * `int(...)`.
 *
 * @see sanskrit/Builtins.java:168-193 at b066ee08c
 */
export function toInt(interp: Interp, a: readonly unknown[]): unknown {
  count('int', a, 0, 2);
  if (a.length > 0) interp.work(PyOps.size(a[0]));
  if (a.length === 0) return 0;
  const x = a[0];
  if (a.length === 2) return toIntBase(a);
  if (typeof x === 'number') return x;
  if (typeof x === 'boolean') return PyOps.asInt(x);
  if (x instanceof PyFloat) return PyInt.fromDouble(x.v);
  if (PyStr.is(x)) return parseInt(PyStr.text(x), 10);
  throw PyOps.err(Types.TYPE_ERROR, `int() argument must be a string or a real number, not '${PyOps.typeName(x)}'`);
}

/**
 * `int(text, base=8)`: the keyword form.
 *
 * @see sanskrit/Builtins.java:429-438 at b066ee08c
 */
export function toIntKw(interp: Interp, a: unknown[], kw: ReadonlyMap<string, unknown>): unknown {
  noKw('int', kw, 'base');
  if (!kw.has('base')) return toInt(interp, a);
  if (a.length === 0) throw PyOps.err(Types.TYPE_ERROR, 'int() missing string argument');
  count('int', a, 1, 1);
  return toInt(interp, [a[0], kw.get('base')]);
}

/**
 * `float(...)`.
 *
 * @see sanskrit/Builtins.java:195-214 at b066ee08c
 */
export function toFloat(interp: Interp, a: readonly unknown[]): unknown {
  count('float', a, 0, 1);
  if (a.length > 0) interp.work(PyOps.size(a[0]));
  if (a.length === 0) return new PyFloat(0.0);
  const x = a[0];
  if (x instanceof PyFloat) return x;
  if (PyOps.isNum(x)) return new PyFloat(PyOps.asDouble(x));
  if (PyStr.is(x)) {
    const d = Fmt.parseFloat(PyStr.text(x));
    if (d === undefined) throw PyOps.err(Types.VALUE_ERROR, `could not convert string to float: ${PyOps.repr(x)}`);
    return d;
  }
  throw PyOps.err(Types.TYPE_ERROR, `float() argument must be a string or a real number, not '${PyOps.typeName(x)}'`);
}

/**
 * `dict(...)`.
 *
 * @see sanskrit/Builtins.java:216-224 at b066ee08c
 */
export function makeDict(interp: Interp, a: readonly unknown[], kw: Map<string, unknown> | undefined): PyDict {
  count('dict', a, 0, 1);
  const d = new PyDict();
  Methods.update(interp, d, [d, ...a], kw);
  return d;
}

/**
 * `range(...)`.
 *
 * @see sanskrit/Builtins.java:226-243 at b066ee08c
 */
export function makeRange(a: readonly unknown[]): PyRange {
  count('range', a, 1, 3);
  for (const o of a) {
    if (!PyOps.isIntLike(o)) {
      throw PyOps.notAnInteger(o);
    }
  }
  let start = 0;
  let stop: number;
  let step = 1;
  if (a.length === 1) {
    stop = PyOps.asInt(a[0]);
  } else {
    start = PyOps.asInt(a[0]);
    stop = PyOps.asInt(a[1]);
    if (a.length === 3) step = PyOps.asInt(a[2]);
  }
  if (step === 0) throw PyOps.err(Types.VALUE_ERROR, 'range() arg 3 must not be zero');
  return new PyRange(start, stop, step);
}
