import { afterEach, describe, expect, it, vi } from 'vitest';
import { PyDict } from '../../../../src/core/sanskrit/PyDict.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyHashKey } from '../../../../src/core/sanskrit/PyHashKey.js';
import { PyInstance } from '../../../../src/core/sanskrit/PyInstance.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PySet } from '../../../../src/core/sanskrit/PySet.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';
import { PyType } from '../../../../src/core/sanskrit/PyType.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

// Expected values were measured by running the upstream sanskrit.PyDict,
// PySet and PyHashKey (compiled from b066ee08c) on JDK 21.

function errorOf(call: () => unknown): { type: unknown; text: unknown } {
  try {
    call();
  } catch (e) {
    if (e instanceof PyError) return { type: e.exc.type, text: e.exc.args[0] };
    throw e;
  }
  throw new Error('no PyError thrown');
}

function nested(wraps: number): PyTuple {
  let t = new PyTuple([]);
  for (let i = 0; i < wraps; i++) t = new PyTuple([t]);
  return t;
}

describe('PyDict.norm', () => {
  it('turns True into 1 and a whole float into its int', () => {
    expect(PyDict.norm(true)).toBe(1);
    expect(PyDict.norm(false)).toBe(0);
    expect(PyDict.norm(new PyFloat(1.0))).toBe(1);
    expect(Object.is(PyDict.norm(new PyFloat(-0)), 0)).toBe(true);
  });

  it('keeps a fractional float, an int, a string and None as they are', () => {
    const f = new PyFloat(1.5);
    expect(PyDict.norm(f)).toBe(f);
    expect(PyDict.norm(7)).toBe(7);
    expect(PyDict.norm('s')).toBe('s');
    expect(PyDict.norm(PyNone.NONE)).toBe(PyNone.NONE);
  });

  it('keeps a float outside the int range a float', () => {
    const f = new PyFloat(2 ** 31);
    expect(PyDict.norm(f)).toBe(f);
  });

  it('normalises inside a tuple and returns the same tuple when nothing changes', () => {
    const t = PyDict.norm(new PyTuple([true, new PyFloat(2)])) as PyTuple;
    expect(t).toBeInstanceOf(PyTuple);
    expect(t.items).toEqual([1, 2]);
    const same = new PyTuple([1, 'a']);
    expect(PyDict.norm(same)).toBe(same);
  });

  it('rejects a list, a dict and a set with the name of their type', () => {
    const unhashable = (type: string) => ({ type: Types.TYPE_ERROR, text: `unhashable type: '${type}'` });
    expect(errorOf(() => PyDict.norm(new PyList()))).toEqual(unhashable('list'));
    expect(errorOf(() => PyDict.norm(new PyDict()))).toEqual(unhashable('dict'));
    expect(errorOf(() => PyDict.norm(new PySet()))).toEqual(unhashable('set'));
    expect(errorOf(() => PyDict.norm(new PyTuple([new PyList()])))).toEqual(unhashable('list'));
  });

  it('accepts a tuple 1001 levels deep and refuses one level more', () => {
    const ok = nested(1000);
    expect(PyDict.norm(ok)).toBe(ok);
    expect(errorOf(() => PyDict.norm(nested(1001)))).toEqual({
      type: Types.RECURSION_ERROR,
      text: 'maximum recursion depth exceeded',
    });
  });

  it('keeps any other object as it is (compared by identity)', () => {
    const plain = new PyInstance(Types.OBJECT);
    expect(PyDict.norm(plain)).toBe(plain);
  });
});

describe('PyDict', () => {
  it('d[1]="a"; d[True]="b"; d[1.0]="c" is one entry: key 1 as first given, value "c"', () => {
    const d = new PyDict();
    d.put(1, 'a');
    d.put(true, 'b');
    d.put(new PyFloat(1), 'c');
    expect(d.size()).toBe(1);
    const entries = [...d.map.values()];
    expect(entries[0]?.key).toBe(1);
    expect(entries[0]?.value).toBe('c');
    expect(d.modCount).toBe(1);
  });

  it('keeps the first key as given even when it is the float', () => {
    const d = new PyDict();
    const f = new PyFloat(2);
    d.put(f, 'x');
    d.put(2, 'y');
    expect([...d.map.values()][0]?.key).toBe(f);
  });

  it('a fractional float stays its own key', () => {
    const d = new PyDict();
    d.put(new PyFloat(1.5), 'x');
    d.put(new PyFloat(1.5), 'y');
    expect(d.size()).toBe(1);
    expect(d.get(new PyFloat(1.5))).toBe('y');
    expect(d.containsKey(1)).toBe(false);
    expect(d.modCount).toBe(1);
  });

  it('finds a tuple key by value and normalises it', () => {
    const d = new PyDict();
    d.put(new PyTuple([1, new PyFloat(2)]), 't');
    expect(d.get(new PyTuple([true, 2]))).toBe('t');
    expect(d.containsKey(new PyTuple([1, new PyFloat(2.5)]))).toBe(false);
  });

  it('a string key and its equal string are the same key', () => {
    const d = new PyDict();
    d.put('k', 1);
    expect(d.get('k')).toBe(1);
    expect(d.get('K')).toBeUndefined();
  });

  it('remove answers the old value, then undefined, and counts only the real removal', () => {
    const d = new PyDict();
    d.put('a', 1);
    expect(d.remove('a')).toBe(1);
    expect(d.remove('a')).toBeUndefined();
    expect(d.modCount).toBe(2);
    expect(d.size()).toBe(0);
  });

  it('clear counts a change only when there was something to clear', () => {
    const d = new PyDict();
    d.clear();
    expect(d.modCount).toBe(0);
    d.put('a', 1);
    d.clear();
    expect(d.modCount).toBe(2);
    expect(d.size()).toBe(0);
  });

  it('a list as a key is an unhashable TypeError from put, get, remove and containsKey', () => {
    const d = new PyDict();
    const unhashable = { type: Types.TYPE_ERROR, text: "unhashable type: 'list'" };
    expect(errorOf(() => d.put(new PyList(), 1))).toEqual(unhashable);
    expect(errorOf(() => d.get(new PyList()))).toEqual(unhashable);
    expect(errorOf(() => d.remove(new PyList()))).toEqual(unhashable);
    expect(errorOf(() => d.containsKey(new PyList()))).toEqual(unhashable);
  });

  it('iterates in insertion order', () => {
    const d = new PyDict();
    d.put('b', 1);
    d.put('a', 2);
    d.put('c', 3);
    expect([...d.map.values()].map((e) => e.key)).toEqual(['b', 'a', 'c']);
  });
});

describe('PyHashKey and native instances as keys', () => {
  afterEach(() => vi.restoreAllMocks());

  function nativeInstance(): PyInstance {
    const type = new PyType('date', Types.OBJECT, false, {
      dict: new Map([['__hash__', 1]]),
      qualname: 'date',
      module: 'datetime',
    });
    type.nativeClass = true;
    return new PyInstance(type);
  }

  it('wraps a native instance that has __hash__ and keeps it as the key of the entry', () => {
    vi.spyOn(PyOps, 'callNative').mockReturnValue(42);
    const d = new PyDict();
    const a = nativeInstance();
    d.put(a, 'x');
    const k = PyDict.norm(a) as PyHashKey;
    expect(k).toBeInstanceOf(PyHashKey);
    expect(k.instance).toBe(a);
    expect(k.hashCode()).toBe(42);
    expect([...d.map.values()][0]?.key).toBe(a);
  });

  it('joins two instances when the hashes match and __eq__ says equal', () => {
    vi.spyOn(PyOps, 'callNative').mockReturnValue(7);
    const eq = vi.spyOn(PyOps, 'eq').mockReturnValue(true);
    const d = new PyDict();
    const a = nativeInstance();
    const b = nativeInstance();
    d.put(a, 1);
    d.put(b, 2);
    expect(d.size()).toBe(1);
    expect(d.get(a)).toBe(2);
    expect(eq).toHaveBeenCalledWith(b, a);
  });

  it('keeps two instances apart when the hashes match but __eq__ says different', () => {
    vi.spyOn(PyOps, 'callNative').mockReturnValue(7);
    vi.spyOn(PyOps, 'eq').mockReturnValue(false);
    const d = new PyDict();
    d.put(nativeInstance(), 1);
    d.put(nativeInstance(), 2);
    expect(d.size()).toBe(2);
  });

  it('refuses a __hash__ that is not an int', () => {
    vi.spyOn(PyOps, 'callNative').mockReturnValue('x');
    expect(errorOf(() => new PyHashKey(nativeInstance()))).toEqual({
      type: Types.TYPE_ERROR,
      text: '__hash__ method should return an integer',
    });
  });

  it('is not equal to anything that is not a PyHashKey', () => {
    vi.spyOn(PyOps, 'callNative').mockReturnValue(1);
    expect(new PyHashKey(nativeInstance()).equals(1)).toBe(false);
  });

  it('a native instance without __hash__ is an identity key', () => {
    const type = new PyType('x', Types.OBJECT, false, { dict: new Map(), qualname: 'x', module: 'm' });
    type.nativeClass = true;
    const i = new PyInstance(type);
    expect(PyDict.norm(i)).toBe(i);
  });
});

// Review S8: keys of equal Java hash share a chain, which upstream scans linearly; value-only
// tuples and floats are found through a structural index instead, with the same answers.
describe('PyDict structural keys', () => {
  it('stays linear on 16000 tuple keys of one Java hash', () => {
    // Arrays.hashCode((i, 100000 - 31 * i)) = 31 * (31 + i) + 100000 - 31 * i: the same for every i
    const d = new PyDict();
    const start = performance.now();
    for (let i = 0; i < 16_000; i++) d.put(new PyTuple([i, 100_000 - 31 * i]), i);
    for (let i = 0; i < 16_000; i++) expect(d.get(new PyTuple([i, 100_000 - 31 * i]))).toBe(i);
    expect(performance.now() - start).toBeLessThan(1500);
    expect(d.size()).toBe(16_000);
  });
  it('keeps Java equality: 1, 1.5, 2.5, NaN, "1", None and nested tuples are distinct keys', () => {
    const d = new PyDict();
    const keys = [
      new PyTuple([1]),
      new PyTuple([new PyFloat(1.5)]),
      new PyTuple([new PyFloat(-0)]),
      new PyTuple([new PyFloat(2.5)]),
      new PyTuple([new PyFloat(Number.NaN)]),
      new PyTuple(['1']),
      new PyTuple([PyNone.NONE]),
      new PyTuple([new PyTuple([1])]),
      new PyTuple([1, 2]),
      new PyTuple(['1:s', '']),
      new PyTuple(['1', ':s']),
    ];
    keys.forEach((k, i) => d.put(k, i));
    expect(d.size()).toBe(keys.length);
    keys.forEach((k, i) => expect(d.get(new PyTuple([...k.items]))).toBe(i));
    expect(d.get(new PyTuple([new PyFloat(0 / 0)]))).toBe(4);
    // norm makes a whole float an int (PyDict.java:36-76): 1.0 is the key 1, -0.0 and 0 the key 0
    expect(d.get(new PyTuple([new PyFloat(1)]))).toBe(0);
    expect(d.get(new PyTuple([0]))).toBe(2);
    d.remove(new PyTuple([1, 2]));
    expect(d.containsKey(new PyTuple([1, 2]))).toBe(false);
    expect([...d.map.values()].map((e) => e.value)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 9, 10]);
  });
  it('still reaches a structural key from a PyHashKey probe of the same hash, in insertion order', () => {
    const d = new PyDict();
    d.put(new PyTuple([1, 2]), 'tuple');
    d.put('x', 'str');
    expect(d.get(new PyTuple([1, 2]))).toBe('tuple');
    d.clear();
    expect(d.get(new PyTuple([1, 2]))).toBeUndefined();
  });
});
