import { describe, expect, it } from 'vitest';
import { Cell } from '../../../../src/core/sanskrit/Cell.js';
import { javaArraysEquals, javaEquals, javaHashCode } from '../../../../src/core/sanskrit/java-object.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyNotImplemented } from '../../../../src/core/sanskrit/PyNotImplemented.js';
import { PyRange } from '../../../../src/core/sanskrit/PyRange.js';
import { PySlice } from '../../../../src/core/sanskrit/PySlice.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';

// Expected hash codes and equalities come from a JDK 21 program that holds
// the same `Arrays.equals`/`Arrays.hashCode` over Integer, Double, String and
// Boolean, not from this port's output.
describe('PyTuple', () => {
  it('hashes structurally like Arrays.hashCode', () => {
    expect(new PyTuple([1, new PyFloat(2.5)]).hashCode()).toBe(1074004960);
    expect(new PyTuple(['a', true]).hashCode()).toBe(5199);
    expect(PyTuple.EMPTY.hashCode()).toBe(1);
    expect(new PyTuple([new PyTuple([1]), 'x']).hashCode()).toBe(2073);
  });

  it('tells 0.0 from -0.0 in the hash, as Double.hashCode does', () => {
    expect(new PyTuple([new PyFloat(-0)]).hashCode()).toBe(-2147483617);
    expect(new PyTuple([new PyFloat(0)]).hashCode()).toBe(31);
  });

  it('counts an undefined element (Java null) as 0', () => {
    expect(new PyTuple([undefined]).hashCode()).toBe(31);
  });

  it('is equal to a distinct tuple of equal items, with an equal hash', () => {
    const a = new PyTuple([1, new PyFloat(2.5), new PyTuple(['s'])]);
    const b = new PyTuple([1, new PyFloat(2.5), new PyTuple(['s'])]);
    expect(a.equals(b)).toBe(true);
    expect(a.hashCode()).toBe(b.hashCode());
  });

  it('keeps Integer, Boolean and Double apart', () => {
    expect(new PyTuple([1]).equals(new PyTuple([new PyFloat(1)]))).toBe(false);
    expect(new PyTuple([1]).equals(new PyTuple([true]))).toBe(false);
  });

  it('compares floats by Double.equals', () => {
    expect(new PyTuple([new PyFloat(NaN)]).equals(new PyTuple([new PyFloat(NaN)]))).toBe(true);
    expect(new PyTuple([new PyFloat(0)]).equals(new PyTuple([new PyFloat(-0)]))).toBe(false);
  });

  it('is not equal to a non-tuple or to a tuple of another length', () => {
    expect(new PyTuple([1]).equals(new PyList([1]))).toBe(false);
    expect(new PyTuple([1]).equals(new PyTuple([1, 2]))).toBe(false);
    expect(new PyTuple([1]).equals(undefined)).toBe(false);
  });

  it('shares EMPTY and holds the array it is given', () => {
    const items = [1, 2];
    expect(new PyTuple(items).items).toBe(items);
    expect(PyTuple.EMPTY.items).toEqual([]);
  });
});

describe('java-object', () => {
  it('compares an object with no equals by identity and gives it a stable hash of its own', () => {
    const a = {};
    const b = {};
    expect(javaEquals(a, a)).toBe(true);
    expect(javaEquals(a, b)).toBe(false);
    expect(javaHashCode(a)).toBe(javaHashCode(a));
    expect(javaHashCode(a)).not.toBe(javaHashCode(b));
    expect(javaHashCode(undefined)).toBe(0);
  });

  it('hashes each scalar type by its Java class', () => {
    expect(javaHashCode(7)).toBe(7);
    expect(javaHashCode('hello')).toBe(99162322);
    expect(javaHashCode(true)).toBe(1231);
    expect(javaHashCode(false)).toBe(1237);
    expect(javaHashCode(new PyFloat(1.5))).toBe(1073217536);
  });

  it('javaArraysEquals is true for the same array and false for a different element', () => {
    const a = [1, 2];
    expect(javaArraysEquals(a, a)).toBe(true);
    expect(javaArraysEquals([1, 2], [1, 3])).toBe(false);
  });
});

describe('singletons', () => {
  it('PyNone.NONE prints None', () => {
    expect(PyNone.NONE.toString()).toBe('None');
    expect(PyNone.NONE).toBe(PyNone.NONE);
  });

  it('PyNotImplemented.INSTANCE prints NotImplemented', () => {
    expect(PyNotImplemented.INSTANCE.toString()).toBe('NotImplemented');
  });
});

describe('PyList', () => {
  it('starts empty', () => {
    expect(new PyList().items).toEqual([]);
  });

  it('shares the array it is given (ArrayList constructor)', () => {
    const items = [1];
    const list = new PyList(items);
    items.push(2);
    expect(list.items).toEqual([1, 2]);
  });

  it('copyOf copies (Object[] constructor)', () => {
    const a = [1, 2];
    const list = PyList.copyOf(a);
    a.push(3);
    expect(list.items).toEqual([1, 2]);
  });
});

describe('PySlice, Cell, PyFloat', () => {
  it('PySlice holds its three parts', () => {
    const s = new PySlice(1, PyNone.NONE, -1);
    expect([s.lower, s.upper, s.step]).toEqual([1, PyNone.NONE, -1]);
  });

  it('a Cell starts unbound and shares what is stored', () => {
    const c = new Cell();
    expect(c.value).toBeUndefined();
    c.value = 4;
    expect(c.value).toBe(4);
  });

  it('PyFloat holds its number', () => {
    expect(new PyFloat(2.5).v).toBe(2.5);
  });
});

describe('PyRange', () => {
  it('range(0, 10, 3) has length 4 and items 0, 3, 6, 9', () => {
    const r = new PyRange(0, 10, 3);
    expect(r.length()).toBe(4);
    expect([0, 1, 2, 3].map((i) => r.get(i))).toEqual([0, 3, 6, 9]);
  });

  it('counts down with a negative step: range(10, 0, -3) is 10, 7, 4, 1', () => {
    const r = new PyRange(10, 0, -3);
    expect(r.longLength()).toBe(4);
    expect([0, 1, 2, 3].map((i) => r.get(i))).toEqual([10, 7, 4, 1]);
  });

  it('is empty when the step points away from stop', () => {
    expect(new PyRange(5, 5, 1).longLength()).toBe(0);
    expect(new PyRange(0, 10, -1).longLength()).toBe(0);
    expect(new PyRange(0, -10, 1).longLength()).toBe(0);
  });

  it('measures a span wider than an int in a long: range(-2^31, 2^31-1, 1) is 2^32-1 long', () => {
    expect(new PyRange(-2147483648, 2147483647, 1).longLength()).toBe(4294967295);
  });

  it('get wraps to an int like (int) of a long when the index is out of range', () => {
    // (int)(0 + 2^32 * 1) = 0; (int)(0 + (2^31) * 1) = -2^31
    expect(new PyRange(0, 10, 1).get(2 ** 31)).toBe(-2147483648);
    expect(new PyRange(0, 10, 1).get(2 ** 32)).toBe(0);
  });

  it('get stays exact when i * step passes 2^53 (Java long wrap, low 32 bits)', () => {
    // 2^40 * (2^31-1) is a multiple of 2^40, so it wraps (in a long, then in an int) to 0 low bits: 5 + 0.
    expect(new PyRange(5, 10, 2147483647).get(2 ** 40)).toBe(5);
  });
});
