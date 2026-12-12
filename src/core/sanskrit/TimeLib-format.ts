/**
 * The calendar arithmetic and the `strftime` of the C locale that `TimeLib` and `DatetimeLib` share. A Java `long`
 * is a `number` throughout: the arguments are int32 fields or seconds inside [-62135596800, 253402300799], so
 * every sum and product below stays under 2^53 (the one exception, `mktime`, is commented there).
 *
 * @see sanskrit/TimeLib.java:141-377 at b066ee08c
 */
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';

/** Seconds in a day, hour and minute (`86400L`, `3600`, `60`: TimeLib.java:169-174 writes them inline). */
export const SECONDS_PER_DAY = 86400;
export const SECONDS_PER_HOUR = 3600;
export const SECONDS_PER_MINUTE = 60;
/** Milliseconds in a second (`1000L`: TimeLib.java:95, DatetimeLib.java:401). */
export const MILLIS_PER_SECOND = 1000;
/** Microseconds in a second (`1000000L`: DatetimeLib.java:144, :570) and in a millisecond (`1000L`: :500). */
export const MICROS_PER_SECOND = 1000000;
export const MICROS_PER_MILLI = 1000;

const DAYS: readonly string[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** `Math.floorDiv` on `number`s that hold longs. */
export function floorDiv(x: number, y: number): number {
  return Math.floor(x / y);
}

/** `Math.floorMod` on `number`s that hold longs. */
export function floorMod(x: number, y: number): number {
  return x - Math.floor(x / y) * y;
}

/**
 * Days since 1970-01-01 of a day of the proleptic Gregorian calendar (month 1 to 12).
 *
 * @see sanskrit/TimeLib.java:143-151 at b066ee08c
 */
export function daysFromCivil(year: number, m: number, d: number): number {
  const y = year - (m <= 2 ? 1 : 0);
  const era = floorDiv(y, 400);
  const yoe = y - era * 400;
  const doy = Math.trunc((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.trunc(yoe / 4) - Math.trunc(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/**
 * year, month (1 to 12), day of the month, of a number of days since 1970-01-01.
 *
 * @see sanskrit/TimeLib.java:153-165 at b066ee08c
 */
export function civilFromDays(days: number): [number, number, number] {
  const z = days + 719468;
  const era = floorDiv(z, 146097);
  const doe = z - era * 146097;
  const yoe = Math.trunc((doe - Math.trunc(doe / 1460) + Math.trunc(doe / 36524) - Math.trunc(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.trunc(yoe / 4) - Math.trunc(yoe / 100));
  const mp = Math.trunc((5 * doy + 2) / 153);
  const d = doy - Math.trunc((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return [y, m, d];
}

/**
 * A time tuple (TimeLib.java:118-132): year, month, day, hour, minute, second, weekday (Monday is 0), day of the
 * year and isdst.
 */
export type TimeTuple = [
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  wday: number,
  yday: number,
  isdst: number,
];
/** The index of a field of a {@link TimeTuple}. */
export type TimeField = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** The time of a datetime: hour, minute, second, microsecond (DatetimeLib.java:72-83). */
export type HmsuTuple = [hour: number, minute: number, second: number, microsecond: number];

/**
 * The 9 fields of a number of seconds since the epoch.
 *
 * @see sanskrit/TimeLib.java:167-175 at b066ee08c
 */
export function fields(secs: number): TimeTuple {
  const days = floorDiv(secs, SECONDS_PER_DAY);
  const rem = floorMod(secs, SECONDS_PER_DAY);
  const ymd = civilFromDays(days);
  const wday = floorMod(days + 3, 7); // 1970-01-01 was a Thursday: Monday is 0
  const yday = days - daysFromCivil(ymd[0], 1, 1) + 1;
  return [
    ymd[0],
    ymd[1],
    ymd[2],
    Math.trunc(rem / SECONDS_PER_HOUR),
    Math.trunc((rem % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE),
    rem % SECONDS_PER_MINUTE,
    wday,
    yday,
    0,
  ];
}

/** The number of ISO 8601 weeks of the year `y` (TimeLib.java:371-377). */
function weeksInYear(y: number): number {
  const p = (n: number): number => floorMod(n + floorDiv(n, 4) - floorDiv(n, 100) + floorDiv(n, 400), 7);
  return p(y) === 4 || p(y - 1) === 3 ? 53 : 52;
}

/**
 * The year and the number of the ISO 8601 week of the day.
 *
 * @see sanskrit/TimeLib.java:356-369 at b066ee08c
 */
export function isoWeek(t: Readonly<TimeTuple>): [number, number] {
  const year = t[0];
  let week = Math.trunc((t[7] - (t[6] + 1) + 10) / 7);
  let isoYear = year;
  if (week < 1) {
    isoYear = year - 1;
    week = weeksInYear(isoYear);
  } else if (week > weeksInYear(year)) {
    isoYear = year + 1;
    week = 1;
  }
  return [isoYear, week];
}

/** `pad(sb, value, width, fill)` (TimeLib.java:349-354): the fill goes before the sign of a negative value. */
function pad(value: number, width: number, fill: string): string {
  return String(value).padStart(width, fill);
}

/** The time tuple `t` and the fields derived from it that a directive reads. */
type Directive = (t: Readonly<TimeTuple>) => string;

const f = (t: Readonly<TimeTuple>, i: TimeField): number => t[i];
/** `%D` and `%x` share this composite (TimeLib.java:259-260, :326-327). */
const MONTH_DAY_YEAR = '%m/%d/%y';
/** `%T` and `%X` share this composite (TimeLib.java:307-309). */
const HOUR_MINUTE_SECOND = '%H:%M:%S';
/** The three-letter month of `%b` and `%h` (TimeLib.java:243-245). */
const monthAbbrev = (t: Readonly<TimeTuple>): string => (MONTHS[f(t, 1) - 1] as string).slice(0, 3);
/** `(t[6] + 1) % 7`: Sunday is 0 (TimeLib.java:234). */
const wdaySun = (t: Readonly<TimeTuple>): number => (f(t, 6) + 1) % 7;

/**
 * The directives of C99 as `strftime` has them (TimeLib.java:236-346). Each entry is one `case`; the ones that
 * the Java builds with `format` call it again on the composite format.
 */
const DIRECTIVES: ReadonlyMap<string, Directive> = new Map<string, Directive>([
  ['a', (t) => (DAYS[f(t, 6)] as string).slice(0, 3)],
  ['A', (t) => DAYS[f(t, 6)] as string],
  ['b', monthAbbrev],
  ['h', monthAbbrev],
  ['B', (t) => MONTHS[f(t, 1) - 1] as string],
  ['c', (t) => format('%a %b %e %H:%M:%S %Y', t)],
  ['C', (t) => pad(floorDiv(f(t, 0), 100), 2, '0')],
  ['d', (t) => pad(f(t, 2), 2, '0')],
  ['D', (t) => format(MONTH_DAY_YEAR, t)],
  ['e', (t) => pad(f(t, 2), 2, ' ')],
  ['F', (t) => format('%Y-%m-%d', t)],
  ['g', (t) => pad(floorMod(isoWeek(t)[0], 100), 2, '0')],
  ['G', (t) => String(isoWeek(t)[0])],
  ['H', (t) => pad(f(t, 3), 2, '0')],
  ['I', (t) => pad(f(t, 3) % 12 === 0 ? 12 : f(t, 3) % 12, 2, '0')],
  ['j', (t) => pad(f(t, 7), 3, '0')],
  ['m', (t) => pad(f(t, 1), 2, '0')],
  ['M', (t) => pad(f(t, 4), 2, '0')],
  ['n', () => '\n'],
  ['p', (t) => (f(t, 3) < 12 ? 'AM' : 'PM')],
  ['r', (t) => format('%I:%M:%S %p', t)],
  ['R', (t) => format('%H:%M', t)],
  ['S', (t) => pad(f(t, 5), 2, '0')],
  ['t', () => '\t'],
  ['T', (t) => format(HOUR_MINUTE_SECOND, t)],
  ['X', (t) => format(HOUR_MINUTE_SECOND, t)],
  ['u', (t) => String(f(t, 6) + 1)],
  ['U', (t) => pad(Math.trunc((f(t, 7) - 1 + 7 - wdaySun(t)) / 7), 2, '0')],
  ['V', (t) => pad(isoWeek(t)[1], 2, '0')],
  ['w', (t) => String(wdaySun(t))],
  ['W', (t) => pad(Math.trunc((f(t, 7) - 1 + 7 - ((wdaySun(t) + 6) % 7)) / 7), 2, '0')],
  ['x', (t) => format(MONTH_DAY_YEAR, t)],
  ['y', (t) => pad(floorMod(f(t, 0), 100), 2, '0')],
  ['Y', (t) => String(f(t, 0))],
  ['z', () => '+0000'],
  ['Z', () => 'UTC'],
  ['%', () => '%'],
]);

/**
 * strftime of the C locale, on the fields of the tuple as they are (the weekday and the day of the year are not
 * recomputed, as in C). The directives are those of C99: %a %A %b %B %c %C %d %D %e %F %g %G %h %H %I %j %m %M
 * %n %p %r %R %S %t %T %u %U %V %w %W %x %X %y %Y %z %Z %%; %Z is UTC and %z is +0000. %Y is not padded (as
 * glibc does). Another directive is a ValueError.
 *
 * @see sanskrit/TimeLib.java:210-231 at b066ee08c
 */
export function format(fmt: string, t: Readonly<TimeTuple>): string {
  const sb: string[] = [];
  let length = 0;
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt.charAt(i);
    let text = c;
    if (c === '%') {
      if (++i >= fmt.length) throw PyOps.err(Types.VALUE_ERROR, 'Invalid format string');
      text = directive(fmt.charAt(i), t);
    }
    sb.push(text);
    length += text.length;
    if (c === '%') PyOps.checkString(length);
  }
  return sb.join('');
}

/** @see sanskrit/TimeLib.java:233-347 at b066ee08c */
function directive(d: string, t: Readonly<TimeTuple>): string {
  const fn = DIRECTIVES.get(d);
  if (fn === undefined) throw PyOps.err(Types.VALUE_ERROR, `Invalid format directive %${d}`);
  return fn(t);
}
