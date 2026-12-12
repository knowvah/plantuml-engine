/**
 * `math`, `json`, `time` and `datetime` called directly: the acceptance values of T17 under a clock at
 * 86,400,000 ms, the branches no Python program reaches (a JS number beyond int32 is not a Python int), and
 * the pieces of `FdLibm.ts`. Expected values are what the upstream classes print (JDK 21, sanskrit at
 * b066ee08c, `tests/fixtures/python/java-driver/Run.java` with a clock of 86400000); the programs in
 * Builtins.programs.test.ts cover the rest against the Java output.
 */
import { describe, expect, it } from 'vitest';
import type { Clock } from '../../../../src/core/clock.js';
import { getExponent, hypot, scalbOne } from '../../../../src/core/sanskrit/FdLibm.js';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import type { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { TimeLib } from '../../../../src/core/sanskrit/TimeLib.js';
import { civilFromDays, daysFromCivil, fields, format, isoWeek } from '../../../../src/core/sanskrit/TimeLib-format.js';
import { fakeInterp } from '../../../helpers/sanskrit-fake-interp.js';

const ONE_DAY_MS = 86_400_000;
const DAY_ONE: Clock = { nowMillis: () => ONE_DAY_MS, zone: 'UTC' };

function run(source: string, clock: Clock = DAY_ONE): string {
  let out = '';
  new Interp((t) => {
    out += t;
  }, clock).run(source, 't.py');
  return out;
}

describe('acceptance values under a clock at 86,400,000 ms', () => {
  it('time and datetime read the interpreter clock', () => {
    expect(run('import time, datetime\nprint(time.time(), datetime.date.today(), datetime.datetime.now())\n')).toBe(
      '86400.0 1970-01-02 1970-01-02 00:00:00\n',
    );
  });
  it('gmtime, ctime and strftime without argument read it too', () => {
    expect(run("import time\nprint(time.gmtime(), time.ctime(), time.strftime('%Y-%m-%d %H:%M:%S'))\n")).toBe(
      '(1970, 1, 2, 0, 0, 0, 4, 2, 0) Fri Jan  2 00:00:00 1970 1970-01-02 00:00:00\n',
    );
  });
  it('json.dumps and math.fsum', () => {
    expect(run("import json, math\nprint(json.dumps({'a': [1, 2.5, None, True]}), math.fsum([0.1] * 10))\n")).toBe(
      '{"a": [1, 2.5, null, true]} 1.0\n',
    );
  });
});

describe('TimeLib branches no Python value reaches', () => {
  const time = TimeLib.create();
  const gmtime = time.get('gmtime') as { call(i: unknown, a: unknown[]): unknown };

  it('an int beyond the range of time_t is an OverflowError (TimeLib.java:113-114)', () => {
    // 2^40 s is year 36812; a Python int is an int32, so only a host caller can pass one
    expect(() => gmtime.call(fakeInterp(), [2 ** 40])).toThrow(/timestamp out of range for platform time_t/);
    expect(() => gmtime.call(fakeInterp(), [-(2 ** 40)])).toThrow(/timestamp out of range for platform time_t/);
  });
  it('gmtime of 0 and of the maximum', () => {
    expect((gmtime.call(fakeInterp(), [0]) as PyTuple).items).toEqual([1970, 1, 1, 0, 0, 0, 3, 1, 0]);
    expect((gmtime.call(fakeInterp(), [new PyFloat(253402300799)]) as PyTuple).items).toEqual([
      9999, 12, 31, 23, 59, 59, 4, 365, 0,
    ]);
  });
});

describe('the package-private statics of TimeLib (TimeLib.java:144, :154, :168, :217, :357)', () => {
  it('daysFromCivil and civilFromDays are inverse at the epoch and the end of the range', () => {
    expect(daysFromCivil(1970, 1, 1)).toBe(0);
    expect(civilFromDays(0)).toEqual([1970, 1, 1]);
    expect(civilFromDays(daysFromCivil(9999, 12, 31))).toEqual([9999, 12, 31]);
  });
  it('fields splits seconds into the nine fields of a time tuple', () => {
    expect(fields(86400 + 3661)).toEqual([1970, 1, 2, 1, 1, 1, 4, 2, 0]);
  });
  it('format and isoWeek read a time tuple', () => {
    const t = fields(0);
    expect(format('%Y-%m-%d %H:%M:%S', t)).toBe('1970-01-01 00:00:00');
    expect(isoWeek(t)).toEqual([1970, 1]);
  });
});

describe('date.__init__ on a non-instance (DatetimeLib.java:433, 450: (PyInstance) a[0])', () => {
  it.each(['date', 'datetime'])('%s: a host error that Python cannot catch, as the ClassCastException', (cls) => {
    const src = `import datetime\ntry:\n    datetime.${cls}.__init__(5, 1, 1, 1)\nexcept BaseException:\n    print('caught')\n`;
    let printed = '';
    let thrown: unknown;
    try {
      new Interp((t) => (printed += t), DAY_ONE).run(src, 't.py');
    } catch (e) {
      thrown = e;
    }
    expect(printed).toBe('');
    expect(thrown).toBeInstanceOf(TypeError);
    expect(thrown).not.toBeInstanceOf(PyError);
  });
});

describe('math.isclose called without keywords through the keyword entry (MathLib.java:143-152)', () => {
  it('the keyword form with no keywords is the plain form', () => {
    const math = new Interp(() => {}).getModule('math');
    const isclose = math?.get('isclose') as { callKw(i: unknown, a: unknown[], kw: undefined): unknown };
    expect(isclose.callKw(fakeInterp(), [1.0, 1.0], undefined)).toBe(true);
  });
});

describe('FdLibm (JDK 21 values)', () => {
  it('hypot at the extremes', () => {
    expect(hypot(1e200, 1e200)).toBe(1.414213562373095e200);
    expect(hypot(5e-324, 5e-324)).toBe(4.9e-324);
    expect(hypot(1e-200, 1e-200)).toBe(1.414213562373095e-200);
    expect(hypot(Infinity, NaN)).toBe(Infinity);
    expect(hypot(NaN, 1)).toBeNaN();
    expect(hypot(3, 4)).toBe(5);
    expect(hypot(Number.MAX_VALUE, Number.MAX_VALUE)).toBe(Infinity);
    expect(hypot(1e-310, 2e-310)).toBe(2.2360679774998e-310);
    expect(hypot(0, -7.5)).toBe(7.5);
    expect(hypot(1e300, 1e-300)).toBe(1e300);
  });
  it('getExponent and scalb(1.0, e) round as the JDK does', () => {
    expect([getExponent(1), getExponent(0.75), getExponent(5e-324), getExponent(0), getExponent(Infinity)]).toEqual([
      0, -1, -1023, -1023, 1024,
    ]);
    expect([scalbOne(0), scalbOne(1023), scalbOne(1024), scalbOne(-1022), scalbOne(-1074), scalbOne(-1075)]).toEqual([
      1,
      2 ** 1023,
      Infinity,
      2 ** -1022,
      5e-324,
      0,
    ]);
  });
});
