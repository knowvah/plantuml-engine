/**
 * The `time` module: the functions of CPython's `time` that a diagram can use, with the same names and the same
 * results, in UTC and in English. Everything is computed from the number of seconds since the epoch (see
 * `TimeLib-format.ts`): no time zone database, so the result is the same on every machine. The only thing that is
 * not deterministic is the clock itself (`time()` and the functions called without argument), which is the
 * interpreter's injected clock (D6).
 *
 * `localtime` is `gmtime`: there is no local time zone (`timezone` is 0 and `tzname` is `("UTC", "UTC")`).
 * Not provided: `strptime`, `sleep`, `monotonic`, `perf_counter`, `time_ns`, `struct_time`.
 *
 * @see sanskrit/TimeLib.java:3-378 at b066ee08c
 */
import type { Interp } from './Interp.js';
import { PyFloat } from './PyFloat.js';
import { PyModule } from './PyModule.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import {
  daysFromCivil,
  fields,
  floorDiv,
  floorMod,
  format,
  MILLIS_PER_SECOND,
  SECONDS_PER_DAY,
  SECONDS_PER_HOUR,
  SECONDS_PER_MINUTE,
  type TimeField,
  type TimeTuple,
} from './TimeLib-format.js';

/** 9999-12-31 23:59:59: the largest timestamp accepted (and the year 1 for the smallest). */
const MAX_SECONDS = 253402300799;
const MIN_SECONDS = -62135596800;
/** The format `asctime` and `ctime` use. */
const ASCTIME_FORMAT = '%a %b %e %H:%M:%S %Y';

/** @see sanskrit/TimeLib.java:86-92 at b066ee08c */
function count(name: string, a: readonly unknown[], min: number, max: number): void {
  if (a.length < min || a.length > max) {
    const expected = min === max ? `exactly ${min}` : `at most ${max}`;
    throw PyOps.err(
      Types.TYPE_ERROR,
      `${name}() takes ${expected} argument${max === 1 ? '' : 's'} (${a.length} given)`,
    );
  }
}

/** @see sanskrit/TimeLib.java:94-96 at b066ee08c */
function now(interp: Interp): number {
  return floorDiv(interp.currentTimeMillis(), MILLIS_PER_SECOND);
}

/**
 * An int or a float of seconds, as the whole seconds before it (CPython rounds towards minus infinity).
 *
 * @see sanskrit/TimeLib.java:98-116 at b066ee08c
 */
function seconds(o: unknown): number {
  let secs: number;
  if (typeof o === 'number') secs = o;
  else if (o instanceof PyFloat) {
    const d = o.v;
    if (Number.isNaN(d)) throw PyOps.err(Types.VALUE_ERROR, 'Invalid value NaN (not a number)');
    if (d >= MAX_SECONDS + 1.0 || d < MIN_SECONDS) {
      throw PyOps.err(Types.OVERFLOW, 'timestamp out of range for platform time_t');
    }
    secs = Math.floor(d);
  } else {
    throw PyOps.notAnInteger(o);
  }
  if (secs > MAX_SECONDS || secs < MIN_SECONDS) {
    throw PyOps.err(Types.OVERFLOW, 'timestamp out of range for platform time_t');
  }
  return secs;
}

/**
 * The 9 integers of a time tuple.
 *
 * @see sanskrit/TimeLib.java:118-132 at b066ee08c
 */
function items(name: string, o: unknown): TimeTuple {
  if (!(o instanceof PyTuple)) throw PyOps.err(Types.TYPE_ERROR, 'Tuple or struct_time argument required');
  if (o.items.length !== 9) throw PyOps.err(Types.TYPE_ERROR, `${name}(): illegal time tuple argument`);
  // nine items, checked above
  return o.items.map((x) => {
    if (typeof x !== 'number') {
      throw PyOps.notAnInteger(x);
    }
    return x;
  }) as TimeTuple;
}

/** @see sanskrit/TimeLib.java:134-139 at b066ee08c */
function tuple(t: readonly number[]): PyTuple {
  return new PyTuple(t.map((x) => x | 0));
}

/**
 * `mktime`: the months are carried first, then everything else is plain arithmetic. The Java sums longs below
 * 2^63; here `days * 86400` may pass 2^53 for a year near +-2^31, where the value is far outside the accepted range
 * either way, so the comparison with the range, the only use of the value, gives the same answer.
 *
 * @see sanskrit/TimeLib.java:177-187 at b066ee08c
 */
function mktime(t: Readonly<TimeTuple>): number {
  const [y, mo, d, h, mi, s] = t;
  const months = y * 12 + (mo - 1);
  const year = floorDiv(months, 12);
  const month = floorMod(months, 12) + 1;
  const days = daysFromCivil(year, month, 1) + (d - 1);
  const secs = days * SECONDS_PER_DAY + h * SECONDS_PER_HOUR + mi * SECONDS_PER_MINUTE + s;
  if (secs > MAX_SECONDS || secs < MIN_SECONDS) throw PyOps.err(Types.OVERFLOW, 'mktime argument out of range');
  return secs;
}

/** The field, lowest and highest value and message of each test of `check`, in its order (TimeLib.java:193-206). */
const CHECK_BOUNDS: ReadonlyArray<readonly [index: TimeField, lo: number, hi: number, message: string]> = [
  [1, 1, 12, 'month out of range'],
  [2, 1, 31, 'day of month out of range'],
  [3, 0, 23, 'hour out of range'],
  [4, 0, 59, 'minute out of range'],
  [5, 0, 61, 'seconds out of range'],
  [6, 0, 6, 'day of week out of range'],
  [7, 1, 366, 'day of year out of range'],
];

/**
 * The checks CPython makes before it formats a tuple.
 *
 * @see sanskrit/TimeLib.java:191-208 at b066ee08c
 */
function check(t: TimeTuple): TimeTuple {
  for (const [i, lo, hi, message] of CHECK_BOUNDS) {
    const v = t[i];
    if (v < lo || v > hi) throw PyOps.err(Types.VALUE_ERROR, message);
  }
  return t;
}

/** The first group of functions (TimeLib.java:44-59). */
function createClock(m: PyModule): void {
  m.put('time', (interp, a) => {
    count('time', a, 0, 0);
    return new PyFloat(interp.currentTimeMillis() / MILLIS_PER_SECOND);
  });
  m.put('gmtime', (interp, a) => {
    count('gmtime', a, 0, 1);
    return tuple(fields(a.length === 0 ? now(interp) : seconds(a[0])));
  });
  m.put('localtime', (interp, a) => {
    count('localtime', a, 0, 1);
    return tuple(fields(a.length === 0 ? now(interp) : seconds(a[0])));
  });
  m.put('mktime', (_interp, a) => {
    count('mktime', a, 1, 1);
    return new PyFloat(mktime(items('mktime', a[0])));
  });
}

/** `strftime`, `asctime`, `ctime` and the constants (TimeLib.java:60-81). */
function createFormat(m: PyModule): void {
  m.put('strftime', (interp, a) => {
    count('strftime', a, 1, 2);
    if (!PyStr.is(a[0]))
      throw PyOps.err(Types.TYPE_ERROR, `strftime() argument 1 must be str, not ${PyOps.typeName(a[0])}`);
    const t = a.length === 2 ? check(items('strftime', a[1])) : fields(now(interp));
    interp.work(PyOps.size(a[0]));
    return interp.made(format(PyStr.text(a[0]), t));
  });
  m.put('asctime', (interp, a) => {
    count('asctime', a, 0, 1);
    const t = a.length === 1 ? check(items('asctime', a[0])) : fields(now(interp));
    return format(ASCTIME_FORMAT, t);
  });
  m.put('ctime', (interp, a) => {
    count('ctime', a, 0, 1);
    return format(ASCTIME_FORMAT, fields(a.length === 0 ? now(interp) : seconds(a[0])));
  });
  m.members.set('timezone', 0);
  m.members.set('altzone', 0);
  m.members.set('daylight', 0);
  m.members.set('tzname', new PyTuple(['UTC', 'UTC']));
}

/**
 * The module.
 *
 * @see sanskrit/TimeLib.java:42-82 at b066ee08c
 */
function create(): PyModule {
  const m = new PyModule('time');
  createClock(m);
  createFormat(m);
  return m;
}

export class TimeLib {
  private constructor() {}

  /** @see sanskrit/TimeLib.java:42-82 at b066ee08c */
  static readonly create: () => PyModule = create;
}
