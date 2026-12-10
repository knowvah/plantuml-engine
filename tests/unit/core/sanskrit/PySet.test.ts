import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeInterp } from '../../../helpers/sanskrit-fake-interp.js';
import { Memory } from '../../../../src/core/sanskrit/Memory.js';
import { Op } from '../../../../src/core/sanskrit/Op.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyList } from '../../../../src/core/sanskrit/PyList.js';
import { PyNone } from '../../../../src/core/sanskrit/PyNone.js';
import { PyOps } from '../../../../src/core/sanskrit/PyOps.js';
import { PySet, SetIter } from '../../../../src/core/sanskrit/PySet.js';
import { Types } from '../../../../src/core/sanskrit/Types.js';

// Expected values were measured by running the upstream sanskrit.PySet
// (compiled from b066ee08c) on JDK 21.

function setOf(...items: unknown[]): PySet {
  const s = new PySet();
  for (const i of items) s.add(i);
  return s;
}

const interp = fakeInterp();

/** Calls a method of set by name: `a[0]` is the set. */
function call(name: string, ...a: unknown[]): unknown {
  const b = PySet.methods().get(name);
  if (b === undefined) throw new Error(`no method ${name}`);
  return b.call(interp, a);
}

function errorOf(call: () => unknown): { type: unknown; args: unknown } {
  try {
    call();
  } catch (e) {
    if (e instanceof PyError) return { type: e.exc.type, args: e.exc.args };
    throw e;
  }
  throw new Error('no PyError thrown');
}

describe('PySet', () => {
  afterEach(() => vi.restoreAllMocks());

  it('iterates in insertion order: 3, 1, 2 stays 3, 1, 2', () => {
    const s = setOf(3, 1, 2, 3);
    expect(s.items()).toEqual([3, 1, 2]);
    expect(s.modCount).toBe(3);
  });

  it('1, True and 1.0 are one item, kept as first given', () => {
    const s = setOf(1, true, new PyFloat(1));
    expect(s.items()).toEqual([1]);
    expect(s.size()).toBe(1);
  });

  it('remove reports whether the item was there and counts only a real removal', () => {
    const s = new PySet();
    expect(s.remove(1)).toBe(false);
    expect(s.modCount).toBe(0);
    s.add(1);
    expect(s.remove(1)).toBe(true);
    expect(s.modCount).toBe(2);
  });

  it('contains, clear and copy', () => {
    const s = setOf(1, 2);
    expect(s.contains(true)).toBe(true);
    expect(s.contains(3)).toBe(false);
    const c = s.copy();
    expect(c.items()).toEqual([1, 2]);
    expect(c.modCount).toBe(0);
    s.clear();
    expect(s.size()).toBe(0);
    expect(s.modCount).toBe(3);
    s.clear();
    expect(s.modCount).toBe(3);
    expect(c.size()).toBe(2);
  });

  it('an unhashable item is a TypeError', () => {
    expect(errorOf(() => new PySet().add(new PyList()))).toEqual({
      type: Types.TYPE_ERROR,
      args: ["unhashable type: 'list'"],
    });
  });

  it('isSubset and keysEqual compare the normalised keys', () => {
    expect(PySet.isSubset(setOf(1), setOf(1, 2))).toBe(true);
    expect(PySet.isSubset(setOf(1, 3), setOf(1, 2))).toBe(false);
    expect(PySet.isSubset(setOf(1, 2, 3), setOf(1, 2))).toBe(false);
    expect(PySet.keysEqual(setOf(1, 2).map, setOf(2, 1).map)).toBe(true);
    expect(PySet.keysEqual(setOf(1, 2).map, setOf(2, 3).map)).toBe(false);
    expect(PySet.keysEqual(setOf(1).map, setOf(1, 2).map)).toBe(false);
  });
});

describe('PySet operators', () => {
  it('binary gives a new set with the items of a first, in their order', () => {
    const a = setOf(1, 2);
    const b = setOf(2, 3, 0);
    expect(PySet.binary(Op.BIN_OR, a, b)?.items()).toEqual([1, 2, 3, 0]);
    expect(PySet.binary(Op.BIN_AND, a, b)?.items()).toEqual([2]);
    expect(PySet.binary(Op.BIN_SUB, a, b)?.items()).toEqual([1]);
    expect(PySet.binary(Op.BIN_XOR, a, b)?.items()).toEqual([1, 3, 0]);
    expect(a.items()).toEqual([1, 2]);
  });

  it('binary answers undefined for another operator', () => {
    expect(PySet.binary(Op.BIN_ADD, setOf(1), setOf(2))).toBeUndefined();
  });

  it('inplace changes s and answers false for another operator', () => {
    const s = setOf(1, 2, 3);
    expect(PySet.inplace(Op.BIN_AND, s, setOf(2, 3))).toBe(true);
    expect(s.items()).toEqual([2, 3]);
    expect(PySet.inplace(Op.BIN_OR, s, setOf(9))).toBe(true);
    expect(s.items()).toEqual([2, 3, 9]);
    expect(PySet.inplace(Op.BIN_SUB, s, setOf(3))).toBe(true);
    expect(s.items()).toEqual([2, 9]);
    expect(PySet.inplace(Op.BIN_XOR, s, setOf(9, 4))).toBe(true);
    expect(s.items()).toEqual([2, 4]);
    expect(PySet.inplace(Op.BIN_ADD, s, s)).toBe(false);
  });

  it('inplace with s itself clears for - and ^, and keeps everything for &', () => {
    const a = setOf(1);
    expect(PySet.inplace(Op.BIN_SUB, a, a)).toBe(true);
    expect(a.items()).toEqual([]);
    const b = setOf(1, 2);
    PySet.inplace(Op.BIN_XOR, b, b);
    expect(b.items()).toEqual([]);
    const c = setOf(1, 2);
    PySet.inplace(Op.BIN_AND, c, c);
    expect(c.items()).toEqual([1, 2]);
  });

  it('keep against itself: inside keeps all (no count), outside removes all (counted once)', () => {
    const a = setOf(1, 2);
    a.keep(a, true);
    expect(a.items()).toEqual([1, 2]);
    expect(a.modCount).toBe(2);
    a.keep(a, false);
    expect(a.items()).toEqual([]);
    expect(a.modCount).toBe(3);
  });

  it('keep against another set counts one change', () => {
    const a = setOf(1, 2, 3);
    a.keep(setOf(2), true);
    expect(a.items()).toEqual([2]);
    expect(a.modCount).toBe(4);
  });

  it('symmetricUpdate adds or removes an item once however often it is given', () => {
    const a = setOf(1, 2);
    a.symmetricUpdate([2, 3, 3, 4, 4, 4]);
    expect(a.items()).toEqual([1, 3, 4]);
  });

  it('update adds every item of the iterable', () => {
    const s = setOf(1);
    s.update([2, 1, 3]);
    expect(s.items()).toEqual([1, 2, 3]);
  });
});

describe('PySet methods', () => {
  it('add adds, and counts memory only for a new item', () => {
    const before = interp.allocatedUnits;
    expect(call('add', setOf(1), 2)).toBe(PyNone.NONE);
    expect(interp.allocatedUnits - before).toBe(Memory.ENTRY);
    expect(call('add', setOf(1), 1)).toBe(PyNone.NONE);
    expect(interp.allocatedUnits - before).toBe(Memory.ENTRY);
  });

  it('remove raises KeyError with the item itself; discard is silent', () => {
    expect(errorOf(() => call('remove', setOf(1), 5))).toEqual({ type: Types.KEY_ERROR, args: [5] });
    const s = setOf(1);
    expect(call('remove', s, 1)).toBe(PyNone.NONE);
    expect(s.size()).toBe(0);
    expect(call('discard', setOf(1), 5)).toBe(PyNone.NONE);
  });

  it('pop takes the first item in insertion order', () => {
    const s = setOf(3, 1, 2);
    expect(call('pop', s)).toBe(3);
    expect(s.items()).toEqual([1, 2]);
    expect(s.modCount).toBe(4);
    expect(errorOf(() => call('pop', new PySet()))).toEqual({
      type: Types.KEY_ERROR,
      args: ['pop from an empty set'],
    });
  });

  it('clear and copy', () => {
    const s = setOf(1, 2);
    const c = call('copy', s) as PySet;
    expect(c.items()).toEqual([1, 2]);
    expect(interp.madeValues).toContain(c);
    expect(call('clear', s)).toBe(PyNone.NONE);
    expect(s.size()).toBe(0);
  });

  it('update takes several iterables', () => {
    const u = setOf(1);
    expect(call('update', u, setOf(2, 3), setOf(3, 4))).toBe(PyNone.NONE);
    expect(u.items()).toEqual([1, 2, 3, 4]);
  });

  it('union, intersection and difference answer new sets', () => {
    expect((call('union', setOf(1), setOf(2, 1), setOf(5)) as PySet).items()).toEqual([1, 2, 5]);
    expect((call('intersection', setOf(1, 2, 3), setOf(2, 3), setOf(3)) as PySet).items()).toEqual([3]);
    expect((call('difference', setOf(1, 2, 3), setOf(2), setOf(3)) as PySet).items()).toEqual([1]);
    expect((call('intersection', setOf(1, 2), setOf(2, 3)) as PySet).items()).toEqual([2]);
  });

  it('intersection_update and difference_update change the set', () => {
    const iu = setOf(1, 2, 3);
    expect(call('intersection_update', iu, setOf(2, 3))).toBe(PyNone.NONE);
    expect(iu.items()).toEqual([2, 3]);
    const du = setOf(1, 2, 3);
    call('difference_update', du, setOf(2));
    expect(du.items()).toEqual([1, 3]);
  });

  it('difference_update with the set itself empties it', () => {
    const du = setOf(1, 2, 3);
    call('difference_update', du, du);
    expect(du.items()).toEqual([]);
  });

  it('symmetric_difference and its _update', () => {
    expect((call('symmetric_difference', setOf(1, 2), setOf(2, 3)) as PySet).items()).toEqual([1, 3]);
    // toArrayList (T13) is the one thing the update takes from PyOps: stand in for a set's iteration.
    vi.spyOn(PyOps, 'toArrayList').mockImplementation((o) => (o as PySet).items());
    const su = setOf(1, 2);
    call('symmetric_difference_update', su, setOf(2, 3));
    expect(su.items()).toEqual([1, 3]);
    const same = setOf(1, 2);
    call('symmetric_difference_update', same, same);
    expect(same.items()).toEqual([]);
    vi.restoreAllMocks();
  });

  it('symmetric_difference_update of another iterable counts its work and memory', () => {
    vi.spyOn(PyOps, 'toArrayList').mockReturnValue([2, 3]);
    const i = fakeInterp();
    const s = setOf(1, 2);
    PySet.methods()
      .get('symmetric_difference_update')
      ?.call(i, [s, new PyList([2, 3])]);
    expect(s.items()).toEqual([1, 3]);
    expect(i.workCount).toBe(2);
    expect(i.allocatedUnits).toBe(2 * Memory.ENTRY);
    vi.restoreAllMocks();
  });

  it('issubset, issuperset and isdisjoint answer booleans', () => {
    expect(call('issubset', setOf(1), setOf(1, 2))).toBe(true);
    expect(call('issubset', setOf(1, 3), setOf(1, 2))).toBe(false);
    expect(call('issuperset', setOf(1, 2), setOf(2))).toBe(true);
    vi.spyOn(PyOps, 'toArrayList').mockImplementation((o) => (o as PySet).items());
    expect(call('isdisjoint', setOf(1, 2), setOf(3))).toBe(true);
    expect(call('isdisjoint', setOf(1, 2), setOf(2, 9))).toBe(false);
    vi.restoreAllMocks();
  });

  it('checks the number of arguments with upstream messages', () => {
    const msg = (text: string) => ({ type: Types.TYPE_ERROR, args: [text] });
    expect(errorOf(() => call('add', setOf(1)))).toEqual(msg('add() takes exactly 1 argument (0 given)'));
    expect(errorOf(() => call('pop', setOf(1), 1))).toEqual(msg('pop() takes exactly 0 arguments (1 given)'));
    expect(errorOf(() => call('issubset', setOf(1), 1, 2))).toEqual(
      msg('issubset() takes exactly 1 argument (2 given)'),
    );
    expect(errorOf(() => call('symmetric_difference', setOf(1)))).toEqual(
      msg('symmetric_difference() takes exactly 1 argument (0 given)'),
    );
  });

  it('has every method of the table', () => {
    expect([...PySet.methods().keys()].sort()).toEqual(
      [
        'add',
        'clear',
        'copy',
        'difference',
        'difference_update',
        'discard',
        'intersection',
        'intersection_update',
        'isdisjoint',
        'issubset',
        'issuperset',
        'pop',
        'remove',
        'symmetric_difference',
        'symmetric_difference_update',
        'union',
        'update',
      ].sort(),
    );
  });
});

describe('PySet.asSet, addItems and make', () => {
  it('asSet gives a set back as it is', () => {
    const s = setOf(1);
    expect(PySet.asSet(interp, s)).toBe(s);
  });

  it('asSet of another iterable counts work and memory, then builds the set', () => {
    vi.spyOn(PyOps, 'toArrayList').mockReturnValue([2, 1, 2]);
    const i = fakeInterp();
    expect(PySet.asSet(i, new PyList()).items()).toEqual([2, 1]);
    expect(i.workCount).toBe(3);
    expect(i.allocatedUnits).toBe(Memory.OBJECT + 3 * Memory.ENTRY);
    vi.restoreAllMocks();
  });

  it('addItems counts before adding and tolerates the set itself as source', () => {
    const i = fakeInterp();
    const s = setOf(1, 2);
    PySet.addItems(i, s, s);
    expect(s.items()).toEqual([1, 2]);
    expect(i.workCount).toBe(2);
    expect(i.allocatedUnits).toBe(2 * Memory.ENTRY);
  });

  it('make() is empty and make(set) copies its items in order', () => {
    expect(PySet.make(interp, []).size()).toBe(0);
    const i = fakeInterp();
    expect(PySet.make(i, [setOf(3, 1)]).items()).toEqual([3, 1]);
    expect(i.allocatedUnits).toBe(Memory.OBJECT + 2 * Memory.ENTRY);
  });

  it('make with two arguments is a TypeError', () => {
    expect(errorOf(() => PySet.make(interp, [1, 2]))).toEqual({
      type: Types.TYPE_ERROR,
      args: ['set() takes from 0 to 1 argument (2 given)'],
    });
  });
});

describe('SetIter', () => {
  it('yields the items in order, then undefined', () => {
    const it = new SetIter(setOf(1, 2));
    expect([it.next(), it.next(), it.next()]).toEqual([1, 2, undefined]);
  });

  it('fails when the set grew, and again on the next call', () => {
    const s = setOf(1, 2);
    const it = new SetIter(s);
    it.next();
    s.add(9);
    const err = { type: Types.RUNTIME_ERROR, args: ['Set changed size during iteration'] };
    expect(errorOf(() => it.next())).toEqual(err);
    expect(errorOf(() => it.next())).toEqual(err);
  });

  it('fails when an item was swapped for another (same size, changed modCount)', () => {
    const s = setOf(1, 2);
    const it = new SetIter(s);
    it.next();
    s.remove(1);
    s.add(7);
    expect(errorOf(() => it.next())).toEqual({
      type: Types.RUNTIME_ERROR,
      args: ['Set changed size during iteration'],
    });
  });
});
