import { describe, expect, it } from 'vitest';
import { fakeInterp } from '../../../helpers/sanskrit-fake-interp.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { isCaseIgnorable, isCased, lowerAt, titleOf } from '../../../../src/core/sanskrit/Methods-case.js';
import { forStr } from '../../../../src/core/sanskrit/Methods-table.js';
import { Methods } from '../../../../src/core/sanskrit/Methods.js';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PySet } from '../../../../src/core/sanskrit/PySet.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';

// Expected messages and counts are read off Methods.java at b066ee08c (the cited lines); the
// whole-program behaviour is Builtins.programs.test.ts, whose expected values come from the jar's
// interpreter. Case-mapping values were measured on JDK 21.0.1 (`String.toUpperCase(Locale.ROOT)`).

function message(f: () => unknown): string {
  try {
    f();
  } catch (e) {
    if (e instanceof PyError) return String(e.exc.args[0]);
    throw e;
  }
  throw new Error('did not throw');
}

describe('Methods.need (Methods.java:100-109)', () => {
  const a = (n: number): unknown[] => ['self', ...new Array<unknown>(n).fill(0)];
  it('says exactly, at least or a range, and the plural of "argument"', () => {
    expect(message(() => Methods.need(a(0), 1, 1, 'f'))).toBe('f() takes exactly 1 argument (0 given)');
    expect(message(() => Methods.need(a(2), 0, 0, 'f'))).toBe('f() takes exactly 0 arguments (2 given)');
    expect(message(() => Methods.need(a(0), 1, 2147483647, 'f'))).toBe('f() takes at least 1 arguments (0 given)');
    expect(message(() => Methods.need(a(3), 0, 1, 'f'))).toBe('f() takes from 0 to 1 arguments (3 given)');
    expect(() => Methods.need(a(1), 1, 3, 'f')).not.toThrow();
  });
});

describe('Methods.noKw (Methods.java:111-120)', () => {
  it('names the first keyword that is not allowed', () => {
    const kw = new Map<string, unknown>([
      ['sep', 1],
      ['bad', 2],
    ]);
    expect(message(() => Methods.noKw(kw, 'split', 'sep'))).toBe("split() got an unexpected keyword argument 'bad'");
    expect(() => Methods.noKw(kw, 'split', 'sep', 'bad')).not.toThrow();
  });
});

describe('Methods.isSpace (Methods.java:128-132)', () => {
  it('holds on both ends of every range and fails just outside', () => {
    const yes = [9, 13, 28, 31, 32, 0x85, 0xa0, 0x1680, 0x2000, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000];
    const no = [
      0, 8, 14, 27, 33, 0x84, 0x86, 0x9f, 0xa1, 0x167f, 0x1681, 0x1fff, 0x200b, 0x2027, 0x202a, 0x202e, 0x2030, 0x205e,
      0x2060, 0x2fff, 0x3001,
    ];
    expect(yes.filter((c) => !Methods.isSpace(c))).toEqual([]);
    expect(no.filter((c) => Methods.isSpace(c))).toEqual([]);
  });
});

describe('Methods.lookup (Methods.java:19-31)', () => {
  it('finds a method by the type of the receiver, undefined for any other', () => {
    expect(Methods.lookup('x', 'upper')?.name).toBe('upper');
    expect(Methods.lookup(PyStr.of('x'), 'upper')?.name).toBe('upper');
    expect(Methods.lookup(new PyList(), 'append')?.name).toBe('append');
    expect(Methods.lookup(new PyDict(), 'setdefault')?.name).toBe('setdefault');
    expect(Methods.lookup(new PyTuple([]), 'index')?.name).toBe('index');
    expect(Methods.lookup(new PySet(), 'add')?.name).toBe('add');
    expect(Methods.lookup(new PyList(), 'upper')).toBeUndefined();
    expect(Methods.lookup(5, 'upper')).toBeUndefined();
    expect(Methods.lookup(PyNone.NONE, 'upper')).toBeUndefined();
  });

  it('builds each table once', () => {
    expect(Methods.lookup('a', 'split')).toBe(Methods.lookup('b', 'split'));
  });

  it('the str table has what Methods.java:494-688 registers', () => {
    const names = [
      'upper',
      'lower',
      'title',
      'capitalize',
      'swapcase',
      'partition',
      'rpartition',
      'removeprefix',
      'removesuffix',
      'strip',
      'lstrip',
      'rstrip',
      'split',
      'rsplit',
      'join',
      'replace',
      'find',
      'rfind',
      'index',
      'rindex',
      'count',
      'startswith',
      'endswith',
      'isdigit',
      'isalpha',
      'isalnum',
      'isspace',
      'isupper',
      'islower',
      'ljust',
      'rjust',
      'center',
      'zfill',
      'splitlines',
      'format',
    ];
    expect(names.filter((n) => Methods.lookup('', n) === undefined)).toEqual([]);
    expect(Methods.lookup('', 'split')?.kwFn).toBeDefined();
    expect(Methods.lookup('', 'upper')?.kwFn).toBeUndefined();
  });
});

describe('str methods wrapped by forStr (Methods.java:41-98)', () => {
  it('counts the work of the receiver and the result, and the memory of a list of new strs', () => {
    const interp = fakeInterp();
    const r = Methods.lookup('x', 'split')?.call(interp, ['a,'.repeat(100), ',']) as PyList;
    expect(r.items.length).toBe(101);
    // n = 200 chars of the receiver; size of the result list = 101 items
    expect(interp.workCount).toBe(200 + 101);
    expect(interp.allocatedUnits).toBe(200 + 40 * 101);
  });

  it('a result is a PyStr when the receiver is, a bare string when it is not', () => {
    const interp = fakeInterp();
    expect(Methods.lookup('x', 'upper')?.fn(interp, ['ab'])).toBe('AB');
    expect(Methods.lookup('x', 'upper')?.fn(interp, [PyStr.of('ab')])).toBeInstanceOf(PyStr);
    const parts = Methods.lookup('x', 'split')?.fn(interp, [PyStr.of('a b')]) as PyList;
    expect(parts.items.every((p) => p instanceof PyStr)).toBe(true);
  });

  it('a body with no receiver counts no work for it', () => {
    const interp = fakeInterp();
    const t = forStr(new Map([['f', new Builtin('f', () => 1)]]));
    expect(t.get('f')?.call(interp, [])).toBe(1);
    expect(interp.workCount).toBe(0);
  });

  it('keyword values that are PyStr reach the body as strings, other maps are passed as they are', () => {
    const interp = fakeInterp();
    const split = Methods.lookup('x', 'split');
    const r = split?.callKw(interp, ['a,b'], new Map<string, unknown>([['sep', PyStr.of(',')]])) as PyList;
    expect(r.items).toEqual(['a', 'b']);
    const none = split?.callKw(interp, ['a b'], new Map<string, unknown>([['maxsplit', 1]])) as PyList;
    expect(none.items).toEqual(['a', 'b']);
  });

  it('str.format passes its arguments, and its keywords, to Fmt.strFormat', () => {
    const interp = fakeInterp();
    const fmt = Methods.lookup('x', 'format');
    expect(PyStr.text(fmt?.call(interp, ['{}-{}', 1, 2]) as PyStr)).toBe('1-2');
    expect(PyStr.text(fmt?.callKw(interp, ['{k}{}', 7], new Map([['k', 1]])) as PyStr)).toBe('17');
  });
});

describe('case helpers (Methods.java:429-490), values from JDK 21.0.1', () => {
  it('isCased and isCaseIgnorable', () => {
    expect([0x41, 0x61, 0x1c5, 0x31, 0x20].map(isCased)).toEqual([true, true, true, false, false]);
    expect([0x27, 0x2e, 0x3a, 0xb7, 0x2019, 0x301, 0x20dd, 0xad, 0x2b0, 0x5e, 0x41, 0x2c].map(isCaseIgnorable)).toEqual(
      [true, true, true, true, true, true, true, true, true, true, false, false],
    );
  });

  it('lowerAt: the final sigma rule looks past case-ignorable characters', () => {
    expect([lowerAt('ΑΣ', 1), lowerAt('ΑΣΑ', 1), lowerAt('Σ', 0), lowerAt('Α.Σ', 2), lowerAt('ΑΣ.Α', 1)]).toEqual([
      'ς',
      'σ',
      'σ',
      'ς',
      'σ',
    ]);
    expect(lowerAt('İ', 0)).toBe('i̇');
  });

  it('titleOf: the single-code-point upper case goes through the JDK title table, the others through the full mapping', () => {
    const cps = (s: string): number[] => [...s].map((c) => c.codePointAt(0) as number);
    expect(cps(titleOf(0x1c4))).toEqual([0x1c5]);
    expect(cps(titleOf(0x1c9))).toEqual([0x1c8]);
    expect(cps(titleOf(0x1f3))).toEqual([0x1f2]);
    expect(cps(titleOf(0x10d0))).toEqual([0x10d0]);
    expect(cps(titleOf(0x10ff))).toEqual([0x10ff]);
    expect(cps(titleOf(0x61))).toEqual([0x41]);
    expect(cps(titleOf(0xdf))).toEqual([0x53, 0x73]);
    expect(cps(titleOf(0xfb01))).toEqual([0x46, 0x69]);
  });
});

describe('the acceptance examples of T14, called through the tables', () => {
  const interp = fakeInterp();
  const call = (receiver: unknown, name: string, ...args: unknown[]): unknown =>
    Methods.lookup(receiver, name)?.call(interp, [receiver, ...args]);

  /** The characters of a str result (a call wraps a String result as a PyStr). */
  const text = (v: unknown): string => PyStr.text(v);

  it("'straße'.upper() is 'STRASSE' (JDK 21: String.toUpperCase(Locale.ROOT))", () => {
    expect(text(call('straße', 'upper'))).toBe('STRASSE');
  });

  it("'a,b,,c'.split(',') and '  x  '.strip()", () => {
    expect((call('a,b,,c', 'split', ',') as PyList).items.map(text)).toEqual(['a', 'b', '', 'c']);
    expect(text(call('  x  ', 'strip'))).toBe('x');
  });

  it('d.setdefault twice answers the same list object', () => {
    const d = new PyDict();
    const first = call(d, 'setdefault', 'k', new PyList());
    const second = call(d, 'setdefault', 'k', new PyList());
    expect(second).toBe(first);
    expect(d.size()).toBe(1);
  });
});
