/**
 * The methods of `datetime.datetime`. The methods of `date` that do not change are inherited: weekday,
 * isoweekday, isocalendar, toordinal, timetuple, strftime, ctime.
 *
 * @see sanskrit/DatetimeLib.java:438-530 at b066ee08c
 */
import {
  bind,
  params,
  checkDate,
  checkOrdinal,
  checkTime,
  field,
  intArg,
  noTimezone,
  ORDINAL_1970,
  REQUIRED,
  strArg,
  timestamp,
} from './DatetimeLib-fields.js';
import { classFn, comparisons, count, exactlyOne, method, methodKw } from './DatetimeLib-register.js';
import { DatetimeLib } from './DatetimeLib.js';
import type { PyInstance } from './PyInstance.js';
import { PyFloat } from './PyFloat.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';
import {
  floorDiv,
  floorMod,
  MICROS_PER_MILLI,
  MICROS_PER_SECOND,
  MILLIS_PER_SECOND,
  SECONDS_PER_DAY,
  SECONDS_PER_HOUR,
  SECONDS_PER_MINUTE,
  type HmsuTuple,
} from './TimeLib-format.js';

const FIELDS: readonly string[] = ['year', 'month', 'day', 'hour', 'minute', 'second', 'microsecond', 'tzinfo'];

/** @see sanskrit/DatetimeLib.java:438-458 at b066ee08c */
function datetimeInit(d: Map<string, unknown>): void {
  methodKw(d, '__init__', (_in, a, kw) => {
    const v = bind('datetime', params(FIELDS, [REQUIRED, REQUIRED, REQUIRED, 0, 0, 0, 0, PyNone.NONE]), a, kw);
    noTimezone(v[7]);
    const [y, m, day, h, mi, s, us] = v.slice(0, 7).map(intArg) as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    checkDate(y, m, day);
    checkTime(h, mi, s, us);
    // Unchecked, as Java's `(PyInstance) a[0]` (DatetimeLib.java:450): `datetime.__init__(5, …)` fails on a host error
    // that Python's `except` does not catch and that ends the run, as the ClassCastException does (measured with
    // tests/fixtures/python/java-driver/Run.java: `EXC java.lang.ClassCastException`). Only the message differs.
    const i = a[0] as PyInstance;
    DatetimeLib.fillDateFields(i, y, m, day);
    DatetimeLib.fillTimeFields(i, [h, mi, s, us]);
    return PyNone.NONE;
  });
}

/** `isoformat`, `timestamp`, `date`, `replace` (DatetimeLib.java:460-493). */
function datetimeMethods(lib: DatetimeLib, d: Map<string, unknown>): void {
  method(d, '__repr__', (_in, a) => lib.repr(lib.self(a[0])));
  method(d, '__str__', (_in, a) => lib.isoDatetime(lib.self(a[0]), ' ', 'auto'));
  methodKw(d, 'isoformat', (_in, a, kw) => {
    const v = bind('isoformat', params(['sep', 'timespec'], ['T', 'auto']), a, kw);
    return lib.isoDatetime(
      lib.self(a[0]),
      strArg(v[0], 'isoformat() argument 1'),
      strArg(v[1], 'isoformat() argument 2'),
    );
  });
  method(d, 'timestamp', (_in, a) => {
    count('timestamp', a, 1);
    const x = lib.self(a[0]);
    // a naive object is read as UTC here (CPython reads it as local time)
    const secs =
      (DatetimeLib.ordinal(x) - ORDINAL_1970) * SECONDS_PER_DAY +
      field(x, 'hour') * SECONDS_PER_HOUR +
      field(x, 'minute') * SECONDS_PER_MINUTE +
      field(x, 'second');
    return new PyFloat(secs + field(x, 'microsecond') / MICROS_PER_SECOND);
  });
  method(d, 'date', (_in, a) => {
    count('date', a, 1);
    const x = lib.self(a[0]);
    return lib.newDate(field(x, 'year'), field(x, 'month'), field(x, 'day'));
  });
  methodKw(d, 'replace', (_in, a, kw) => {
    const x = lib.self(a[0]);
    const v = bind(
      'replace',
      params(FIELDS, [...FIELDS.slice(0, 7).map((name) => field(x, name)), PyNone.NONE]),
      a,
      kw,
    );
    noTimezone(v[7]);
    const date: [number, number, number] = [intArg(v[0]), intArg(v[1]), intArg(v[2])];
    const time: HmsuTuple = [intArg(v[3]), intArg(v[4]), intArg(v[5]), intArg(v[6])];
    return lib.newDatetime(date, time);
  });
}

/** The datetime of the clock: `now` and `today` (DatetimeLib.java:496-507). */
function atClock(lib: DatetimeLib, interpMillis: number): PyInstance {
  return lib.datetimeOf(
    floorDiv(interpMillis, MILLIS_PER_SECOND),
    floorMod(interpMillis, MILLIS_PER_SECOND) * MICROS_PER_MILLI,
  );
}

/** `now`, `today`, `fromordinal`, `fromtimestamp`, `fromisoformat` (DatetimeLib.java:496-527). */
function datetimeClassFns(lib: DatetimeLib, d: Map<string, unknown>): void {
  classFn(d, 'now', (interp, a) => {
    if (a.length > 1 || (a.length === 1 && a[0] !== PyNone.NONE)) {
      throw PyOps.err(Types.TYPE_ERROR, 'time zones are not supported: tz must be None');
    }
    return atClock(lib, interp.currentTimeMillis());
  });
  classFn(d, 'today', (interp, a) => {
    if (a.length !== 0) throw PyOps.err(Types.TYPE_ERROR, `today() takes no arguments (${a.length} given)`);
    return atClock(lib, interp.currentTimeMillis());
  });
  classFn(d, 'fromordinal', (_in, a) => {
    exactlyOne('fromordinal', a);
    const n = intArg(a[0]);
    checkOrdinal(n);
    return lib.datetimeOf((n - ORDINAL_1970) * SECONDS_PER_DAY, 0);
  });
  classFn(d, 'fromtimestamp', (_in, a) => {
    if (a.length < 1 || a.length > 2) {
      throw PyOps.err(Types.TYPE_ERROR, `fromtimestamp() takes 1 or 2 arguments (${a.length} given)`);
    }
    if (a.length === 2) noTimezone(a[1]);
    const st = timestamp(a[0]);
    return lib.datetimeOf(st[0], st[1]);
  });
  classFn(d, 'fromisoformat', (_in, a) => {
    exactlyOne('fromisoformat', a);
    return lib.parseDatetime(strArg(a[0], 'fromisoformat: argument'));
  });
}

/**
 * The attributes and methods of `datetime`.
 *
 * @see sanskrit/DatetimeLib.java:438-530 at b066ee08c
 */
export function fillDatetime(lib: DatetimeLib, d: Map<string, unknown>): void {
  datetimeInit(d);
  comparisons(lib, d);
  datetimeMethods(lib, d);
  datetimeClassFns(lib, d);
  d.set('min', lib.newDatetime([1, 1, 1], [0, 0, 0, 0]));
  d.set('max', lib.newDatetime([9999, 12, 31], [23, 59, 59, 999999]));
}
