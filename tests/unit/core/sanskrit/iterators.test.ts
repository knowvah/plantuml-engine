import { describe, expect, it } from 'vitest';
import { JavaIterator } from '../../../../src/core/sanskrit/JavaIterator.js';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { ArrayIter, DictIter, ListIter, RangeIter, StrIter } from '../../../../src/core/sanskrit/PyIter.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyRange } from '../../../../src/core/sanskrit/PyRange.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { PyView } from '../../../../src/core/sanskrit/PyView.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

// Expected values were measured by running the upstream sanskrit.PyIter,
// PyView and PyDict (compiled from b066ee08c) on JDK 21.

const CHANGED = 'dictionary changed size during iteration';

function dictOf(...pairs: [unknown, unknown][]): PyDict {
  const d = new PyDict();
  for (const [k, v] of pairs) d.put(k, v);
  return d;
}

function failure(call: () => unknown): { type: unknown; text: unknown } {
  try {
    call();
  } catch (e) {
    if (e instanceof PyError) return { type: e.exc.type, text: e.exc.args[0] };
    throw e;
  }
  throw new Error('no PyError thrown');
}

describe('ListIter, ArrayIter and RangeIter', () => {
  it('ListIter sees an item appended while it runs', () => {
    const l = new PyList([1]);
    const it = new ListIter(l);
    expect(it.next()).toBe(1);
    l.items.push(2);
    expect([it.next(), it.next()]).toEqual([2, undefined]);
  });

  it('ArrayIter yields the array then undefined', () => {
    const it = new ArrayIter([7]);
    expect([it.next(), it.next()]).toEqual([7, undefined]);
  });

  it('RangeIter counts down: range(5, -4, -4) is 5, 1, -3', () => {
    const it = new RangeIter(new PyRange(5, -4, -4));
    expect([it.next(), it.next(), it.next(), it.next()]).toEqual([5, 1, -3, undefined]);
  });

  it('RangeIter counts up and ends at stop', () => {
    const it = new RangeIter(new PyRange(0, 3, 1));
    expect([it.next(), it.next(), it.next(), it.next(), it.next()]).toEqual([0, 1, 2, undefined, undefined]);
  });

  it('RangeIter near the int limits does not wrap', () => {
    const it = new RangeIter(new PyRange(2147483646, 2147483647, 5));
    expect([it.next(), it.next()]).toEqual([2147483646, undefined]);
  });

  it('StrIter yields one code point at a time, as bare strings', () => {
    const it = new StrIter('a\u{1F600}b');
    expect([it.next(), it.next(), it.next(), it.next()]).toEqual(['a', '\u{1F600}', 'b', undefined]);
  });

  it('StrIter with wrap yields PyStr', () => {
    const it = new StrIter('a\u{1F600}b', true);
    const first = it.next();
    expect(first).toBeInstanceOf(PyStr);
    expect(first).toBe(PyStr.of('a'));
    expect(it.next()).toEqual(PyStr.of('\u{1F600}'));
    expect(it.next()).toEqual(PyStr.of('b'));
    expect(it.next()).toBeUndefined();
  });

  it('StrIter yields each lone surrogate, stored in its two-unit form, as one character', () => {
    // measured on JDK 21: ofCp(0xd83d) + ofCp(0xde00) + "z" iterates as d800 d93d | d818 d900 | z
    const it = new StrIter(PyStr.ofCp(0xd83d) + PyStr.ofCp(0xde00) + 'z', true);
    expect([it.next(), it.next(), it.next(), it.next()]).toEqual([
      PyStr.of('\ud800\ud93d'),
      PyStr.of('\ud818\ud900'),
      PyStr.of('z'),
      undefined,
    ]);
  });
});

describe('DictIter', () => {
  it('yields the keys in insertion order, then undefined', () => {
    const it = new DictIter(dictOf(['a', 1], ['b', 2]));
    expect([it.next(), it.next(), it.next()]).toEqual(['a', 'b', undefined]);
  });

  it('yields the key as first given, not the normalised one', () => {
    const it = new DictIter(dictOf([true, 1]));
    expect(it.next()).toBe(true);
  });

  it('fails when a key was added, and on every later call too', () => {
    const d = dictOf(['a', 1], ['b', 2]);
    const it = new DictIter(d);
    it.next();
    d.put('c', 3);
    const err = { type: Types.RUNTIME_ERROR, text: CHANGED };
    expect(failure(() => it.next())).toEqual(err);
    expect(failure(() => it.next())).toEqual(err);
    expect(failure(() => it.next())).toEqual(err);
  });

  it('fails when a key was swapped (same size, changed modCount)', () => {
    const d = dictOf(['a', 1], ['b', 2]);
    const it = new DictIter(d);
    it.next();
    d.remove('b');
    d.put('z', 1);
    expect(failure(() => it.next())).toEqual({ type: Types.RUNTIME_ERROR, text: CHANGED });
  });

  it('fails after the end if the dict grew since, because the size is checked first', () => {
    const d = dictOf(['a', 1]);
    const it = new DictIter(d);
    it.next();
    expect(it.next()).toBeUndefined();
    d.put('q', 1);
    expect(failure(() => it.next())).toEqual({ type: Types.RUNTIME_ERROR, text: CHANGED });
  });

  it('changing a value is not a change of the dict', () => {
    const d = dictOf(['a', 1], ['b', 2]);
    const it = new DictIter(d);
    it.next();
    d.put('a', 9);
    expect(it.next()).toBe('b');
  });
});

describe('PyView', () => {
  const d = dictOf(['a', 1], ['b', 2]);

  it('names its type by kind', () => {
    expect(new PyView(d, PyView.KEYS).type().name).toBe('dict_keys');
    expect(new PyView(d, PyView.VALUES).type().name).toBe('dict_values');
    expect(new PyView(d, PyView.ITEMS).type().name).toBe('dict_items');
  });

  it('iterates keys, values and items', () => {
    const keys = new PyView(d, PyView.KEYS).iterator();
    expect([keys.next(), keys.next(), keys.next()]).toEqual(['a', 'b', undefined]);
    const values = new PyView(d, PyView.VALUES).iterator();
    expect([values.next(), values.next(), values.next()]).toEqual([1, 2, undefined]);
    const items = new PyView(d, PyView.ITEMS).iterator();
    expect(items.next()).toEqual(new PyTuple(['a', 1]));
  });

  it('is live: the iterator it makes fails when the dict changes under it', () => {
    const live = dictOf(['a', 1], ['b', 2]);
    const it = new PyView(live, PyView.VALUES).iterator();
    it.next();
    live.remove('a');
    live.put('c', 3);
    expect(failure(() => it.next())).toEqual({ type: Types.RUNTIME_ERROR, text: CHANGED });
    expect(failure(() => it.next())).toEqual({ type: Types.RUNTIME_ERROR, text: CHANGED });
  });

  it('fails on growth before looking for the next entry', () => {
    const live = dictOf(['a', 1]);
    const it = new PyView(live, PyView.KEYS).iterator();
    live.put('b', 2);
    expect(failure(() => it.next())).toEqual({ type: Types.RUNTIME_ERROR, text: CHANGED });
  });
});

describe('JavaIterator', () => {
  it('hasNext does not consume, and next after the end is an error', () => {
    const it = new JavaIterator([1, 2][Symbol.iterator]());
    expect(it.hasNext()).toBe(true);
    expect(it.hasNext()).toBe(true);
    expect(it.next()).toBe(1);
    expect(it.next()).toBe(2);
    expect(it.hasNext()).toBe(false);
    expect(() => it.next()).toThrow('NoSuchElementException');
  });
});
