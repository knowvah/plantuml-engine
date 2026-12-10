/**
 * The methods of `datetime.date` (inherited by `datetime` unless it replaces them).
 *
 * @see sanskrit/DatetimeLib.java:347-436 at b066ee08c
 */
import {
  bind,
  params,
  checkDate,
  checkOrdinal,
  field,
  intArg,
  ORDINAL_1970,
  pad,
  parseDate,
  REQUIRED,
  strArg,
  timestamp,
} from './DatetimeLib-fields.js';
import { classFn, comparisons, count, exactlyOne, method, methodKw } from './DatetimeLib-register.js';
import { DatetimeLib } from './DatetimeLib.js';
import type { PyInstance } from './PyInstance.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { civilFromDays, floorDiv, isoWeek, MILLIS_PER_SECOND } from './TimeLib-format.js';

/** @see sanskrit/DatetimeLib.java:288-293 at b066ee08c */
function ints(values: readonly number[]): PyTuple {
  return new PyTuple(values.map((v) => v | 0));
}

/** The text and calendar methods (DatetimeLib.java:350-377). */
function fillDateText(lib: DatetimeLib, d: Map<string, unknown>): void {
  method(d, '__repr__', (_in, a) => lib.repr(lib.self(a[0])));
  method(d, '__str__', (_in, a) => DatetimeLib.isoDate(lib.self(a[0])));
  method(d, 'isoformat', (_in, a) => {
    count('isoformat', a, 1);
    return DatetimeLib.isoDate(lib.self(a[0]));
  });
  method(d, 'weekday', (_in, a) => {
    count('weekday', a, 1);
    return (DatetimeLib.ordinal(lib.self(a[0])) + 6) % 7;
  });
  method(d, 'isoweekday', (_in, a) => {
    count('isoweekday', a, 1);
    return ((DatetimeLib.ordinal(lib.self(a[0])) + 6) % 7) + 1;
  });
  method(d, 'isocalendar', (_in, a) => {
    count('isocalendar', a, 1);
    const t = DatetimeLib.tuple(lib.self(a[0]));
    const iso = isoWeek(t);
    return ints([iso[0], iso[1], t[6] + 1]);
  });
  method(d, 'toordinal', (_in, a) => {
    count('toordinal', a, 1);
    return DatetimeLib.ordinal(lib.self(a[0])) | 0;
  });
  method(d, 'timetuple', (_in, a) => {
    count('timetuple', a, 1);
    return ints(DatetimeLib.tuple(lib.self(a[0])));
  });
}

/** `strftime`, `ctime` and `replace` (DatetimeLib.java:378-397). */
function fillDateFormat(lib: DatetimeLib, d: Map<string, unknown>): void {
  method(d, 'strftime', (interp, a) => {
    if (a.length !== 2) {
      throw PyOps.err(Types.TYPE_ERROR, `strftime() takes exactly one argument (${a.length - 1} given)`);
    }
    interp.work(PyOps.size(a[1]));
    return interp.made(DatetimeLib.strftime(lib.self(a[0]), strArg(a[1], 'strftime() argument 1')));
  });
  method(d, 'ctime', (_in, a) => {
    count('ctime', a, 1);
    // as CPython, the year is on 4 digits (time.asctime does not pad it)
    const x = lib.self(a[0]);
    return DatetimeLib.strftime(x, '%a %b %e %H:%M:%S ') + pad(field(x, 'year'), 4);
  });
  methodKw(d, 'replace', (_in, a, kw) => {
    const x = lib.self(a[0]);
    const v = bind(
      'replace',
      params(['year', 'month', 'day'], [field(x, 'year'), field(x, 'month'), field(x, 'day')]),
      a,
      kw,
    );
    return lib.newDate(intArg(v[0]), intArg(v[1]), intArg(v[2]));
  });
}

/** `today`, `fromordinal`, `fromtimestamp`, `fromisoformat` (DatetimeLib.java:398-422). */
function fillDateClassFns(lib: DatetimeLib, d: Map<string, unknown>): void {
  classFn(d, 'today', (interp, a) => {
    if (a.length !== 0) throw PyOps.err(Types.TYPE_ERROR, `today() takes no arguments (${a.length} given)`);
    return lib.dateOfSeconds(floorDiv(interp.currentTimeMillis(), MILLIS_PER_SECOND));
  });
  classFn(d, 'fromordinal', (_in, a) => {
    exactlyOne('fromordinal', a);
    const n = intArg(a[0]);
    checkOrdinal(n);
    const c = civilFromDays(n - ORDINAL_1970);
    return lib.newDate(c[0], c[1], c[2]);
  });
  classFn(d, 'fromtimestamp', (_in, a) => {
    exactlyOne('fromtimestamp', a);
    return lib.dateOfSeconds(timestamp(a[0])[0]);
  });
  classFn(d, 'fromisoformat', (_in, a) => {
    exactlyOne('fromisoformat', a);
    const s = strArg(a[0], 'fromisoformat: argument');
    const ymd = parseDate(s, s);
    return lib.newDate(ymd[0], ymd[1], ymd[2]);
  });
}

/** @see sanskrit/DatetimeLib.java:427-436 at b066ee08c */
function dateInit(d: Map<string, unknown>): void {
  methodKw(d, '__init__', (_in, a, kw) => {
    const v = bind('date', params(['year', 'month', 'day'], [REQUIRED, REQUIRED, REQUIRED]), a, kw);
    const y = intArg(v[0]);
    const m = intArg(v[1]);
    const day = intArg(v[2]);
    checkDate(y, m, day);
    // Unchecked, as Java's `(PyInstance) a[0]` (DatetimeLib.java:433): `date.__init__(5, …)` fails on a host error
    // that Python's `except` does not catch and that ends the run, as the ClassCastException does (measured with
    // tests/fixtures/python/java-driver/Run.java: `EXC java.lang.ClassCastException`). Only the message differs.
    DatetimeLib.fillDateFields(a[0] as PyInstance, y, m, day);
    return PyNone.NONE;
  });
}

/**
 * The attributes and methods of `date`.
 *
 * @see sanskrit/DatetimeLib.java:347-425 at b066ee08c
 */
export function fillDate(lib: DatetimeLib, d: Map<string, unknown>): void {
  dateInit(d);
  comparisons(lib, d);
  fillDateText(lib, d);
  fillDateFormat(lib, d);
  fillDateClassFns(lib, d);
  d.set('min', lib.newDate(1, 1, 1));
  d.set('max', lib.newDate(9999, 12, 31));
}
