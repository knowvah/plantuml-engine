/**
 * The pieces of `DatetimeLib` that need neither of its two classes: field access, checks, argument binding, the
 * ISO text and the timestamp arithmetic. Java `long` stays a `number`: every value here is a calendar field, a
 * day count or a second count of years 1 to 9999 (below 2^39).
 *
 * @see sanskrit/DatetimeLib.java:91-251 at b066ee08c
 */
import { Fmt } from './Fmt.js';
import { PyFloat } from './PyFloat.js';
import { rint } from './PyOps-numbers.js';
import type { PyInstance } from './PyInstance.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { MICROS_PER_MILLI, MICROS_PER_SECOND } from './TimeLib-format.js';
import { Types } from './Types.js';

/** The ordinal of 1970-01-01 (the ordinal of 0001-01-01 is 1). */
export const ORDINAL_1970 = 719163;
const MAX_ORDINAL = 3652059; // 9999-12-31
const MAX_MICROSECOND = 999999;
const MAX_TIMESTAMP = 253402300800.0;
const MIN_TIMESTAMP = -62135596800.0;
/** The marker of a parameter with no default (`DatetimeLib.REQUIRED`). */
export const REQUIRED: unique symbol = Symbol('REQUIRED');

/** @see sanskrit/DatetimeLib.java:111-115 at b066ee08c */
function daysInMonth(y: number, m: number): number {
  if (m === 2) return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28;
  return m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31;
}

/** @see sanskrit/DatetimeLib.java:91-98 at b066ee08c */
export function checkDate(y: number, m: number, d: number): void {
  if (y < 1 || y > 9999) throw PyOps.err(Types.VALUE_ERROR, `year ${y} is out of range`);
  if (m < 1 || m > 12) throw PyOps.err(Types.VALUE_ERROR, 'month must be in 1..12');
  if (d < 1 || d > daysInMonth(y, m)) throw PyOps.err(Types.VALUE_ERROR, 'day is out of range for month');
}

/** @see sanskrit/DatetimeLib.java:100-109 at b066ee08c */
export function checkTime(h: number, mi: number, s: number, us: number): void {
  if (h < 0 || h > 23) throw PyOps.err(Types.VALUE_ERROR, 'hour must be in 0..23');
  if (mi < 0 || mi > 59) throw PyOps.err(Types.VALUE_ERROR, 'minute must be in 0..59');
  if (s < 0 || s > 59) throw PyOps.err(Types.VALUE_ERROR, 'second must be in 0..59');
  if (us < 0 || us > MAX_MICROSECOND) throw PyOps.err(Types.VALUE_ERROR, 'microsecond must be in 0..999999');
}

/**
 * The int field of an instance; 0 if it has none (a date has no hour).
 *
 * @see sanskrit/DatetimeLib.java:129-132 at b066ee08c
 */
export function field(i: PyInstance, name: string): number {
  const v = i.attrs.get(name);
  // An int whenever present: only DatetimeLib.fillDateFields / fillTimeFields write these attributes, with ints,
  // and Python code cannot rebind them (PyOps-attr.ts `refuseNative`: "is not writable"; a subclass of a native
  // class is refused too). Java's `(Integer) v` cast (DatetimeLib.java:131) leans on the same invariant.
  return v === undefined ? 0 : (v as number);
}

/**
 * The int an argument stands for.
 *
 * @see sanskrit/DatetimeLib.java:158-164 at b066ee08c
 */
export function intArg(o: unknown): number {
  if (typeof o === 'number') return o;
  if (typeof o === 'boolean') return o ? 1 : 0;
  throw PyOps.notAnInteger(o);
}

/** @see sanskrit/DatetimeLib.java:166-170 at b066ee08c */
export function strArg(o: unknown, what: string): string {
  if (!PyStr.is(o)) throw PyOps.err(Types.TYPE_ERROR, `${what} must be str, not ${PyOps.typeName(o)}`);
  return PyStr.text(o);
}

/** The names of the parameters, their defaults, and the index of the first positional argument (Java's three). */
export interface Params {
  readonly names: readonly string[];
  readonly defaults: readonly unknown[];
  readonly from: number;
}

/** The parameters of a method: the arguments from index 1 on (index 0 is `self`). */
export function params(names: readonly string[], defaults: readonly unknown[]): Params {
  return { names, defaults, from: 1 };
}

/**
 * Binds the positional (from index `from`) and the keyword arguments to the names, with defaults.
 *
 * @see sanskrit/DatetimeLib.java:172-205 at b066ee08c
 */
export function bind(
  fn: string,
  params: Params,
  pos: readonly unknown[],
  kw: ReadonlyMap<string, unknown> | undefined,
): unknown[] {
  const { names, defaults, from } = params;
  const r: unknown[] = new Array<unknown>(names.length).fill(undefined);
  const np = pos.length - from;
  if (np > names.length)
    throw PyOps.err(Types.TYPE_ERROR, `${fn}() takes at most ${names.length} arguments (${np} given)`);
  for (let i = 0; i < np; i++) r[i] = pos[from + i];
  if (kw !== undefined) bindKeywords(fn, names, np, kw, r);
  for (let i = 0; i < names.length; i++) {
    if (r[i] !== undefined) continue;
    if (defaults[i] === REQUIRED) {
      throw PyOps.err(Types.TYPE_ERROR, `function missing required argument '${names[i]}' (pos ${i + 1})`);
    }
    r[i] = defaults[i];
  }
  return r;
}

/** The keyword half of `bind` (DatetimeLib.java:182-195). */
function bindKeywords(
  fn: string,
  names: readonly string[],
  np: number,
  kw: ReadonlyMap<string, unknown>,
  r: unknown[],
): void {
  for (const [key, value] of kw) {
    const idx = names.lastIndexOf(key);
    if (idx < 0) throw PyOps.err(Types.TYPE_ERROR, `'${key}' is an invalid keyword argument for ${fn}()`);
    if (idx < np) throw PyOps.err(Types.TYPE_ERROR, `${fn}() got multiple values for argument '${key}'`);
    r[idx] = value;
  }
}

/** @see sanskrit/DatetimeLib.java:207-210 at b066ee08c */
export function noTimezone(tz: unknown): void {
  if (tz !== PyNone.NONE) throw PyOps.err(Types.TYPE_ERROR, 'time zones are not supported: tzinfo must be None');
}

/** @see sanskrit/DatetimeLib.java:214-219 at b066ee08c */
export function pad(v: number, width: number): string {
  return String(v).padStart(width, '0');
}

/** @see sanskrit/DatetimeLib.java:221-223 at b066ee08c */
export function isoDate(i: PyInstance): string {
  return `${pad(field(i, 'year'), 4)}-${pad(field(i, 'month'), 2)}-${pad(field(i, 'day'), 2)}`;
}

/** The time part of `isoformat` for a `timespec` (DatetimeLib.java:228-250). */
function isoTime(i: PyInstance, timespec: string): string {
  const h = pad(field(i, 'hour'), 2);
  const mi = pad(field(i, 'minute'), 2);
  const s = pad(field(i, 'second'), 2);
  const us = field(i, 'microsecond');
  switch (timespec) {
    case 'auto':
      return us !== 0 ? `${h}:${mi}:${s}.${pad(us, 6)}` : `${h}:${mi}:${s}`;
    case 'hours':
      return h;
    case 'minutes':
      return `${h}:${mi}`;
    case 'seconds':
      return `${h}:${mi}:${s}`;
    case 'milliseconds':
      return `${h}:${mi}:${s}.${pad(Math.trunc(us / MICROS_PER_MILLI), 3)}`;
    case 'microseconds':
      return `${h}:${mi}:${s}.${pad(us, 6)}`;
    default:
      throw PyOps.err(Types.VALUE_ERROR, 'Unknown timespec value');
  }
}

/** @see sanskrit/DatetimeLib.java:225-252 at b066ee08c */
export function isoDatetime(i: PyInstance, sep: string, timespec: string): string {
  return isoDate(i) + sep + isoTime(i, timespec);
}

/** @see sanskrit/DatetimeLib.java:534-539 at b066ee08c */
export function checkOrdinal(n: number): void {
  if (n < 1) throw PyOps.err(Types.VALUE_ERROR, 'ordinal must be >= 1');
  if (n > MAX_ORDINAL) throw PyOps.err(Types.VALUE_ERROR, 'year 10000 is out of range');
}

/**
 * The whole seconds and the microseconds of a timestamp, as CPython does it: the fraction is rounded to the
 * nearest microsecond (half to even) and carried.
 *
 * @see sanskrit/DatetimeLib.java:553-578 at b066ee08c
 */
export function timestamp(o: unknown): [number, number] {
  if (typeof o === 'number') return [o, 0];
  if (!(o instanceof PyFloat)) {
    throw PyOps.notAnInteger(o);
  }
  const t = o.v;
  if (Number.isNaN(t)) throw PyOps.err(Types.VALUE_ERROR, 'Invalid value NaN (not a number)');
  if (t >= MAX_TIMESTAMP || t < MIN_TIMESTAMP) throw PyOps.err(Types.VALUE_ERROR, 'year is out of range');
  const whole = t < 0 ? Math.ceil(t) : Math.floor(t);
  let secs = Math.trunc(whole);
  let us = Math.trunc(rint((t - whole) * MICROS_PER_SECOND));
  if (us >= MICROS_PER_SECOND) {
    secs += 1;
    us -= MICROS_PER_SECOND;
  } else if (us < 0) {
    secs -= 1;
    us += MICROS_PER_SECOND;
  }
  return [secs, us];
}

/** @see sanskrit/DatetimeLib.java:580-582 at b066ee08c */
function invalid(whole: string): Error {
  return PyOps.err(Types.VALUE_ERROR, `Invalid isoformat string: ${Fmt.reprStr(whole)}`);
}

/** @see sanskrit/DatetimeLib.java:584-591 at b066ee08c */
function digits(s: string, from: number, to: number): boolean {
  if (from < 0 || to > s.length || from >= to) return false;
  for (let k = from; k < to; k++) {
    const c = s.charCodeAt(k);
    if (c < 0x30 || c > 0x39) return false;
  }
  return true;
}

/** `Long.parseLong` of a run that `digits` accepted (DatetimeLib.java:593-595). */
function number(s: string, from: number, to: number): number {
  return Number(s.slice(from, to));
}

/**
 * YYYY-MM-DD, nothing more: the first 10 characters of s.
 *
 * @see sanskrit/DatetimeLib.java:597-603 at b066ee08c
 */
export function parseDate(s: string, whole: string): [number, number, number] {
  if (
    s.length !== 10 ||
    s.charAt(4) !== '-' ||
    s.charAt(7) !== '-' ||
    !digits(s, 0, 4) ||
    !digits(s, 5, 7) ||
    !digits(s, 8, 10)
  ) {
    throw invalid(whole);
  }
  return [number(s, 0, 4), number(s, 5, 7), number(s, 8, 10)];
}

/** `:MM` at `p` when `p < t.length` (DatetimeLib.java:618-629): the number, or -1 when the text ends there. */
function colonField(t: string, p: number, whole: string): number {
  if (p >= t.length) return -1;
  if (t.charAt(p) !== ':' || !digits(t, p + 1, p + 3)) throw invalid(whole);
  return number(t, p + 1, p + 3);
}

/** The fraction `.ffffff` at `p`, in microseconds; -1 when the text ends there (DatetimeLib.java:630-644). */
function fractionField(t: string, p: number, whole: string): number {
  if (p >= t.length) return -1;
  if (t.charAt(p) !== '.' && t.charAt(p) !== ',') throw invalid(whole);
  let q = p + 1;
  while (q < t.length && t.charAt(q) >= '0' && t.charAt(q) <= '9') q++;
  if (q === p + 1 || q !== t.length) throw invalid(whole);
  // at most 6 digits count, the others are cut; fewer are completed with zeros
  const f = t
    .slice(p + 1, q)
    .slice(0, 6)
    .padEnd(6, '0');
  return Number(f);
}

/**
 * The time of day of an ISO string after its date and one separator: hour, minute, second, microsecond.
 *
 * @see sanskrit/DatetimeLib.java:611-645 at b066ee08c
 */
export function parseTime(t: string, whole: string): [number, number, number, number] {
  if (!digits(t, 0, 2)) throw invalid(whole);
  const h = number(t, 0, 2);
  let p = 2;
  const mi = colonField(t, p, whole);
  if (mi >= 0) p += 3;
  const sec = mi >= 0 ? colonField(t, p, whole) : -1;
  if (sec >= 0) p += 3;
  // the Java reads the minute, the second and the fraction independently, each when text remains
  const us = fractionField(t, p, whole);
  return [h, Math.max(mi, 0), Math.max(sec, 0), Math.max(us, 0)];
}

/** `invalid` for a string that is too short (DatetimeLib.java:607-608). */
export function invalidIso(whole: string): Error {
  return invalid(whole);
}
