/**
 * The `datetime` module, a first version: the classes `date` and `datetime` of CPython, for naive objects in UTC.
 *
 * They are native classes (`PyType.nativeClass`): the methods are builtins bound to the instance, the instances
 * cannot be modified, and they have `__eq__` and `__hash__` (which a class of the program may not), so that
 * `d1 == d2` and the dates as keys of a dict work on the values. The ordering methods are there too.
 *
 * Not provided: `timedelta`, `time`, `timezone`, `strptime`, the operators `+` and `-`, and anything with a time
 * zone (`tzinfo` is always `None`). Everything is computed from the proleptic Gregorian calendar of `TimeLib`.
 *
 * The class holds the two types; its methods are the ones of the Java instance, the registration of the methods
 * of each class is in `DatetimeLib-date.ts` and `DatetimeLib-datetime.ts` (D1).
 *
 * @see sanskrit/DatetimeLib.java:6-649 at b066ee08c
 */
import {
  checkDate,
  checkTime,
  field,
  invalidIso,
  isoDate,
  isoDatetime,
  ORDINAL_1970,
  pad,
  parseDate,
  parseTime,
} from './DatetimeLib-fields.js';
import { fillDate } from './DatetimeLib-date.js';
import { fillDatetime } from './DatetimeLib-datetime.js';
import type { Interp } from './Interp.js';
import { PyInstance } from './PyInstance.js';
import { PyModule } from './PyModule.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyType } from './PyType.js';
import { Types } from './Types.js';
import {
  civilFromDays,
  daysFromCivil,
  floorDiv,
  floorMod,
  format,
  MICROS_PER_SECOND,
  SECONDS_PER_DAY,
  SECONDS_PER_HOUR,
  SECONDS_PER_MINUTE,
  type HmsuTuple,
  type TimeTuple,
} from './TimeLib-format.js';

const MODULE = 'datetime';

/** The state of the interpreter's `datetime` module: its two classes. */
export class DatetimeLib {
  private constructor(
    readonly date: PyType,
    readonly datetime: PyType,
  ) {}

  /**
   * The module for one interpreter.
   *
   * @see sanskrit/DatetimeLib.java:40-61 at b066ee08c
   */
  static create(interp: Interp): PyModule {
    const dateDict = new Map<string, unknown>([['__module__', MODULE]]);
    const date = new PyType('date', Types.OBJECT, false, { dict: dateDict, qualname: 'date', module: MODULE });
    const datetimeDict = new Map<string, unknown>([['__module__', MODULE]]);
    const datetime = new PyType('datetime', date, false, {
      dict: datetimeDict,
      qualname: 'datetime',
      module: MODULE,
    });
    for (const t of [date, datetime]) {
      t.interp = interp;
      t.nativeClass = true;
    }
    const lib = new DatetimeLib(date, datetime);
    fillDate(lib, dateDict);
    fillDatetime(lib, datetimeDict);
    const m = new PyModule(MODULE);
    m.members.set('date', date);
    m.members.set('datetime', datetime);
    m.members.set('MINYEAR', 1);
    m.members.set('MAXYEAR', 9999);
    return m;
  }

  // ------------------------------------------------------------ instances

  /** @see sanskrit/DatetimeLib.java:65-70 at b066ee08c */
  newDate(y: number, m: number, d: number): PyInstance {
    checkDate(y, m, d);
    const i = new PyInstance(this.date);
    DatetimeLib.fillDateFields(i, y, m, d);
    return i;
  }

  /** `(y, m, d)` and `(h, mi, s, us)` are Java's seven parameters, grouped for the hook's limit of five. @see sanskrit/DatetimeLib.java:72-83 at b066ee08c */
  newDatetime(ymd: readonly [number, number, number], hmsu: Readonly<HmsuTuple>): PyInstance {
    const [y, m, d] = ymd;
    const [h, mi, s, us] = hmsu;
    checkDate(y, m, d);
    checkTime(h, mi, s, us);
    const i = new PyInstance(this.datetime);
    DatetimeLib.fillDateFields(i, y, m, d);
    DatetimeLib.fillTimeFields(i, hmsu);
    return i;
  }

  /** @see sanskrit/DatetimeLib.java:85-89 at b066ee08c */
  static fillDateFields(i: PyInstance, y: number, m: number, d: number): void {
    i.attrs.set('year', y | 0);
    i.attrs.set('month', m | 0);
    i.attrs.set('day', d | 0);
  }

  /** The hour, minute, second, microsecond and `tzinfo` attributes (DatetimeLib.java:77-81, 452-456). */
  static fillTimeFields(i: PyInstance, hmsu: Readonly<HmsuTuple>): void {
    i.attrs.set('hour', hmsu[0] | 0);
    i.attrs.set('minute', hmsu[1] | 0);
    i.attrs.set('second', hmsu[2] | 0);
    i.attrs.set('microsecond', hmsu[3] | 0);
    i.attrs.set('tzinfo', PyNone.NONE);
  }

  /**
   * The instance behind self, which must be a date or a datetime.
   *
   * @see sanskrit/DatetimeLib.java:118-123 at b066ee08c
   */
  self(o: unknown): PyInstance {
    if (o instanceof PyInstance && o.type.isSubtypeOf(this.date)) return o;
    throw PyOps.err(
      Types.TYPE_ERROR,
      `descriptor requires a 'datetime.date' object but received a '${PyOps.typeName(o)}'`,
    );
  }

  /** @see sanskrit/DatetimeLib.java:125-127 at b066ee08c */
  isDatetime(i: PyInstance): boolean {
    return i.type === this.datetime;
  }

  /** @see sanskrit/DatetimeLib.java:134-136 at b066ee08c */
  static ordinal(i: PyInstance): number {
    return daysFromCivil(field(i, 'year'), field(i, 'month'), field(i, 'day')) + ORDINAL_1970;
  }

  /**
   * Microseconds since 0001-01-01: what the comparisons and the hash use. A datetime key reaches
   * 3652059 * 86400 * 10^6 = 3.2e17, above 2^53, and the comparison is exact: a `bigint` (D5).
   *
   * @see sanskrit/DatetimeLib.java:138-145 at b066ee08c
   */
  key(i: PyInstance): bigint {
    const days = DatetimeLib.ordinal(i);
    if (!this.isDatetime(i)) return BigInt(days);
    const secs =
      days * SECONDS_PER_DAY +
      field(i, 'hour') * SECONDS_PER_HOUR +
      field(i, 'minute') * SECONDS_PER_MINUTE +
      field(i, 'second');
    return BigInt(secs) * BigInt(MICROS_PER_SECOND) + BigInt(field(i, 'microsecond'));
  }

  /**
   * The 9 fields of a time tuple (weekday: Monday is 0; the last, isdst, is -1 as for a naive object).
   *
   * @see sanskrit/DatetimeLib.java:147-154 at b066ee08c
   */
  static tuple(i: PyInstance): TimeTuple {
    const y = field(i, 'year');
    const m = field(i, 'month');
    const d = field(i, 'day');
    const days = daysFromCivil(y, m, d);
    const wday = floorMod(days + 3, 7);
    const yday = days - daysFromCivil(y, 1, 1) + 1;
    return [y, m, d, field(i, 'hour'), field(i, 'minute'), field(i, 'second'), wday, yday, -1];
  }

  // ------------------------------------------------------------ text

  /** @see sanskrit/DatetimeLib.java:225-252 at b066ee08c */
  isoDatetime(i: PyInstance, sep: string, timespec: string): string {
    return isoDatetime(i, sep, timespec);
  }

  /** @see sanskrit/DatetimeLib.java:254-265 at b066ee08c */
  repr(i: PyInstance): string {
    const f = (name: string): number => field(i, name);
    let s = `${this.isDatetime(i) ? 'datetime.datetime(' : 'datetime.date('}${f('year')}, ${f('month')}, ${f('day')}`;
    if (this.isDatetime(i)) {
      s += `, ${f('hour')}, ${f('minute')}`;
      if (f('microsecond') !== 0) s += `, ${f('second')}, ${f('microsecond')}`;
      else if (f('second') !== 0) s += `, ${f('second')}`;
    }
    return `${s})`;
  }

  /** @see sanskrit/DatetimeLib.java:221-223 at b066ee08c */
  static isoDate(i: PyInstance): string {
    return isoDate(i);
  }

  /**
   * strftime of C99 as time.strftime has it, with what a naive object changes: %Z and %z are empty, and %f is
   * the microseconds on 6 digits (a directive of Python).
   *
   * @see sanskrit/DatetimeLib.java:267-286 at b066ee08c
   */
  static strftime(i: PyInstance, fmt: string): string {
    let sb = '';
    for (let k = 0; k < fmt.length; k++) {
      const c = fmt.charAt(k);
      if (c === '%' && k + 1 < fmt.length) {
        const d = fmt.charAt(++k);
        if (d === 'f') sb += pad(field(i, 'microsecond'), 6);
        else if (d !== 'z' && d !== 'Z') sb += `%${d}`;
        continue;
      }
      sb += c;
    }
    return format(sb, DatetimeLib.tuple(i));
  }

  // ------------------------------------------------------------ building from numbers and text

  /** @see sanskrit/DatetimeLib.java:541-544 at b066ee08c */
  dateOfSeconds(secs: number): PyInstance {
    const c = civilFromDays(floorDiv(secs, SECONDS_PER_DAY));
    return this.newDate(c[0], c[1], c[2]);
  }

  /** @see sanskrit/DatetimeLib.java:546-551 at b066ee08c */
  datetimeOf(secs: number, microseconds: number): PyInstance {
    const days = floorDiv(secs, SECONDS_PER_DAY);
    const rem = floorMod(secs, SECONDS_PER_DAY);
    const c = civilFromDays(days);
    return this.newDatetime(c, [
      Math.trunc(rem / SECONDS_PER_HOUR),
      Math.trunc((rem % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE),
      rem % SECONDS_PER_MINUTE,
      microseconds,
    ]);
  }

  /**
   * YYYY-MM-DD, then optionally one separator character and HH[:MM[:SS[.f...]]]; no offset, no Z.
   *
   * @see sanskrit/DatetimeLib.java:605-648 at b066ee08c
   */
  parseDatetime(s: string): PyInstance {
    if (s.length < 10) throw invalidIso(s);
    const ymd = parseDate(s.slice(0, 10), s);
    let hmsu: [number, number, number, number] = [0, 0, 0, 0];
    // the separator is any one character, as in CPython 3.11
    if (s.length > 10) hmsu = parseTime(s.slice(11), s);
    // a field out of range raises the same ValueError as the constructor
    return this.newDatetime(ymd, hmsu);
  }
}
