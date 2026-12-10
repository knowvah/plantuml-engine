/**
 * `PyOps` part 2 (T13b) on whole programs: subscripts, slices, `len`,
 * iteration, `repr`, `str`, attributes and `sorted`, on the real `PyOps`. The
 * programs and their output are upstream's (`PyOps.programs.expected.ts`);
 * the host stands in for `range`, `chr`, the dict views, `len`, `repr`, `str`
 * and a positional `sorted` (T14/T15), and for `Fmt.repr`/`Fmt.reprStr` (T16)
 * and `Methods.lookup` (T14), which hold no method for these programs.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newInterp } from '../../../helpers/sanskrit-fake-interp.js';
import { programInterp, restoreExceptionCtors } from '../../../helpers/sanskrit-programs.js';
import { showFloat } from '../../../helpers/sanskrit-show.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { Fmt } from '../../../../src/core/sanskrit/Fmt.js';
import { Methods } from '../../../../src/core/sanskrit/Methods.js';
import type { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyInstance } from '../../../../src/core/sanskrit/PyInstance.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PyRange } from '../../../../src/core/sanskrit/PyRange.js';
import { PySet } from '../../../../src/core/sanskrit/PySet.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyType } from '../../../../src/core/sanskrit/PyType.js';
import { PyView } from '../../../../src/core/sanskrit/PyView.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';
import { OPS_PROGRAMS } from './PyOps.programs.expected.js';

/** `Fmt.reprStr` for the texts the programs have: single quotes, double when the text has a single quote. */
const quote = (s: string): string => (s.includes("'") && !s.includes('"') ? `"${s}"` : `'${s}'`);

beforeEach(() => {
  vi.spyOn(Fmt, 'reprStr').mockImplementation(quote);
  vi.spyOn(Fmt, 'repr').mockImplementation(showFloat);
  vi.spyOn(Methods, 'lookup').mockReturnValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  restoreExceptionCtors();
});

const view = (kind: number) => new Builtin('view', (_in, a) => new PyView(a[0] as PyDict, kind));

/** The host functions the programs use in place of the builtins of T15. */
const HOST: Record<string, unknown> = {
  range: new Builtin('range', (_in, a) => {
    const n = a as number[];
    return n.length === 1 ? new PyRange(0, n[0] as number, 1) : new PyRange(n[0] as number, n[1] as number, n[2] ?? 1);
  }),
  chr: new Builtin('chr', (_in, a) => PyStr.ofCp(a[0] as number)),
  set: new Builtin('set', () => new PySet()),
  keys: view(PyView.KEYS),
  values: view(PyView.VALUES),
  items: view(PyView.ITEMS),
  len: new Builtin('len', (_in, a) => PyOps.len(a[0])),
  repr: new Builtin('repr', (_in, a) => PyOps.repr(a[0])),
  str: new Builtin('str', (_in, a) => PyOps.str(a[0])),
  // sorted(l), sorted(l, key, reverse): upstream's keyword form, positional here
  sorted: new Builtin('sorted', (interp, a) => {
    const l = PyOps.toArrayList(a[0]);
    PyOps.sortList(l, interp, a[1] ?? PyNone.NONE, a[2] !== undefined && PyOps.isTrue(a[2]));
    return new PyList(l);
  }),
};

/** What the program prints, then the error that ended it as `ERR <type>: <text>`. */
function outputOf(source: string): string {
  const out: string[] = [];
  const interp = programInterp(out, (v) => PyOps.str(v), HOST);
  try {
    interp.run(source, 'case');
  } catch (e) {
    if (e instanceof PyError) out.push(`ERR ${e.typeName()}: ${String(e.exc.args[0])}\n`);
    else throw e;
  }
  return out.join('');
}

/** Programs that define a class (T15 ports BUILD_CLASS): the sorts that trace `__lt__` run below. */
const CLASS_PROGRAMS = new Set(['sort-trace']);

describe('subscripts, iteration, repr, str, attributes and sorted (upstream Interp is the oracle)', () => {
  it.each(OPS_PROGRAMS.filter((c) => !CLASS_PROGRAMS.has(c.name)).map((c) => [c.name, c] as const))(
    '%s',
    (_name, c) => {
      expect(outputOf(c.tsSource)).toBe(c.output);
    },
    60_000,
  );
});

/** A class `V` whose `__lt__` records `<a>.v<<b>.v` into `trace`, the values of the program of the same name. */
function tracingValues(values: readonly number[], trace: string[]): PyInstance[] {
  const interp = newInterp();
  const lt = new Builtin('__lt__', (_in, a) => {
    const [x, y] = [a[0], a[1]].map((o) => (o as PyInstance).attrs.get('v') as number);
    trace.push(`${x}<${y}`);
    return (x as number) < (y as number);
  });
  const type = new PyType('V', Types.OBJECT, false, {
    dict: new Map([['__lt__', lt]]),
    qualname: 'V',
    module: '__main__',
  });
  type.interp = interp;
  return values.map((v) => {
    const o = new PyInstance(type);
    o.attrs.set('v', v);
    return o;
  });
}

describe("the sequence of comparisons of a sort is upstream's", () => {
  const upstream = OPS_PROGRAMS.find((c) => c.name === 'sort-trace')?.output.split('\n') ?? [];

  /** The trace of sorting `values` (in the order `reverse` gives) as `print(trace)` shows it. */
  function traceOf(values: readonly number[], reverse = false): { trace: string; sorted: number[] } {
    const trace: string[] = [];
    const items = tracingValues(values, trace);
    PyOps.sortList(items, newInterp(), PyNone.NONE, reverse);
    return {
      trace: PyOps.repr(new PyList(trace)),
      sorted: items.map((o) => o.attrs.get('v') as number),
    };
  }

  it('binary insertion for a short list: [3, 1, 2]', () => {
    expect(traceOf([3, 1, 2]).trace).toBe(upstream[0]);
  });

  it('binary insertion after a first run: ten values', () => {
    const r = traceOf([5, 1, 4, 2, 3, 9, 8, 7, 6, 0]);
    expect(r.trace).toBe(upstream[1]);
    expect(r.sorted).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('an ascending run is one pass and a descending one is reversed in place', () => {
    expect(traceOf([1, 2, 3, 4, 5]).trace).toBe(upstream[2]);
    const r = traceOf([5, 4, 3, 2, 1]);
    expect(r.trace).toBe(upstream[3]);
    expect(r.sorted).toEqual([1, 2, 3, 4, 5]);
  });

  it('merge sort from 32 values: the count and the first 40 comparisons', () => {
    const values = Array.from({ length: 34 }, (_, i) => (i * 7) % 41);
    const r = traceOf(values);
    expect(r.sorted).toEqual([...values].sort((a, b) => a - b));
    const trace: string[] = [];
    PyOps.sortList(tracingValues(values, trace), newInterp(), PyNone.NONE, false);
    expect(String(trace.length)).toBe(upstream[4]);
    expect(PyOps.repr(new PyList(trace.slice(0, 40)))).toBe(upstream[5]);
  });

  it('reverse=True sorts the reversed list', () => {
    const r = traceOf([3, 1, 2], true);
    expect(r.trace).toBe(upstream[6]);
    expect(r.sorted).toEqual([3, 2, 1]);
  });
});

describe('sortList counts its work as n times the bits of n', () => {
  it.each([
    [0, 0],
    [1, 1],
    [5, 15],
    [32, 192],
  ])('%i items cost %i', (n, work) => {
    const interp = newInterp();
    const spy = vi.spyOn(interp, 'work');
    PyOps.sortList(
      Array.from({ length: n }, (_, i) => n - i),
      interp,
      PyNone.NONE,
      false,
    );
    expect(spy.mock.calls).toEqual([[work]]);
  });
});
