/**
 * The method table of `set` (`PySet.methods()`), split from `PySet.ts` (D1,
 * D4) at upstream statement boundaries: one helper per run of `def(...)`
 * statements. The table is a Java `HashMap<String, Builtin>` that is only
 * looked up by name (journal row 11), so a JS `Map` is the same.
 *
 * @see sanskrit/PySet.java:240-372 at b066ee08c
 */
import type { Builtin } from './Builtin.js';
import type { Interp } from './Interp.js';
import { Memory } from './Memory.js';
import { def } from './Methods-table.js';
import { Methods } from './Methods.js';
import { Op } from './Op.js';
import { PyException } from './PyException.js';
import { PyError } from './PyError.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PySet } from './PySet.js';
import { Types } from './Types.js';

/**
 * `PySet.methods()`.
 *
 * @see sanskrit/PySet.java:240-360 at b066ee08c
 */
export function setMethods(): Map<string, Builtin> {
  const t = new Map<string, Builtin>();
  methods_mutators(t);
  methods_update(t);
  methods_keep(t);
  methods_symmetric(t);
  methods_queries(t);
  return t;
}

// `def` is the local alias of PySet.java:369-371 at b066ee08c: the same helper as Methods.java:33-35.

/** The self argument of a method (`(PySet) a[0]`). */
function self(a: readonly unknown[]): PySet {
  return a[0] as PySet;
}

/** add, remove, discard (PySet.java:242-261). */
function methods_mutators(t: Map<string, Builtin>): void {
  def(t, 'add', (interp, a) => {
    Methods.need(a, 1, 1, 'add');
    const s = self(a);
    if (!s.contains(a[1])) {
      interp.allocated(Memory.ENTRY);
      s.add(a[1]);
    }
    return PyNone.NONE;
  });
  def(t, 'remove', (_interp, a) => {
    Methods.need(a, 1, 1, 'remove');
    if (!self(a).remove(a[1])) throw new PyError(new PyException(Types.KEY_ERROR, [a[1]]));
    return PyNone.NONE;
  });
  def(t, 'discard', (_interp, a) => {
    Methods.need(a, 1, 1, 'discard');
    self(a).remove(a[1]);
    return PyNone.NONE;
  });
  methods_popClearCopy(t);
}

/** pop, clear, copy (PySet.java:262-281). */
function methods_popClearCopy(t: Map<string, Builtin>): void {
  def(t, 'pop', (_interp, a) => {
    Methods.need(a, 0, 0, 'pop');
    const s = self(a);
    if (s.size() === 0) throw new PyError(new PyException(Types.KEY_ERROR, ['pop from an empty set']));
    // Java: `it = values().iterator(); first = it.next(); it.remove()`.
    const [n, first] = s.map.entries().next().value as [unknown, unknown];
    s.map.remove(n);
    s.modCount++;
    return first;
  });
  def(t, 'clear', (_interp, a) => {
    Methods.need(a, 0, 0, 'clear');
    self(a).clear();
    return PyNone.NONE;
  });
  def(t, 'copy', (interp, a) => {
    Methods.need(a, 0, 0, 'copy');
    return interp.made(self(a).copy());
  });
}

/** update, union (PySet.java:282-292). */
function methods_update(t: Map<string, Builtin>): void {
  def(t, 'update', (interp, a) => {
    for (let i = 1; i < a.length; i++) PySet.addItems(interp, self(a), a[i]);
    return PyNone.NONE;
  });
  def(t, 'union', (interp, a) => {
    const r = interp.made(self(a).copy());
    for (let i = 1; i < a.length; i++) PySet.addItems(interp, r, a[i]);
    return r;
  });
}

/**
 * intersection, difference and their _update: the set keeps the items that
 * are in every argument, or in none of them (PySet.java:293-316).
 */
function methods_keep(t: Map<string, Builtin>): void {
  def(t, 'intersection', (interp, a) => {
    const r = interp.made(self(a).copy());
    keep(interp, r, a, true);
    return r;
  });
  def(t, 'intersection_update', (interp, a) => {
    keep(interp, self(a), a, true);
    return PyNone.NONE;
  });
  def(t, 'difference', (interp, a) => {
    const r = interp.made(self(a).copy());
    keep(interp, r, a, false);
    return r;
  });
  def(t, 'difference_update', (interp, a) => {
    const s = self(a);
    for (let i = 1; i < a.length; i++) if (a[i] === s) s.clear();
    keep(interp, s, a, false);
    return PyNone.NONE;
  });
}

/** symmetric_difference, symmetric_difference_update (PySet.java:317-337). */
function methods_symmetric(t: Map<string, Builtin>): void {
  def(t, 'symmetric_difference', (interp, a) => {
    Methods.need(a, 1, 1, 'symmetric_difference');
    const s = self(a);
    const o = PySet.asSet(interp, a[1]);
    interp.work(s.size() + o.size());
    // `binary` answers a set for BIN_XOR (PySet.java:138-145).
    return interp.made(PySet.binary(Op.BIN_XOR, s, o));
  });
  def(t, 'symmetric_difference_update', (interp, a) => {
    Methods.need(a, 1, 1, 'symmetric_difference_update');
    const s = self(a);
    if (a[1] === s) {
      s.clear();
      return PyNone.NONE;
    }
    const items = PyOps.toArrayList(a[1]);
    interp.work(items.length);
    Memory.checkBuilt(Memory.ENTRY * items.length);
    interp.allocated(Memory.ENTRY * items.length);
    s.symmetricUpdate(items);
    return PyNone.NONE;
  });
}

/** issubset, issuperset, isdisjoint (PySet.java:338-358). */
function methods_queries(t: Map<string, Builtin>): void {
  def(t, 'issubset', (interp, a) => {
    Methods.need(a, 1, 1, 'issubset');
    interp.work(self(a).size());
    return PySet.isSubset(self(a), PySet.asSet(interp, a[1]));
  });
  def(t, 'issuperset', (interp, a) => {
    Methods.need(a, 1, 1, 'issuperset');
    const o = PySet.asSet(interp, a[1]);
    interp.work(o.size());
    return PySet.isSubset(o, self(a));
  });
  def(t, 'isdisjoint', (interp, a) => {
    Methods.need(a, 1, 1, 'isdisjoint');
    const s = self(a);
    const items = PyOps.toArrayList(a[1]);
    interp.work(items.length);
    for (const item of items) if (s.contains(item)) return false;
    return true;
  });
}

/** @see sanskrit/PySet.java:362-367 at b066ee08c */
function keep(interp: Interp, s: PySet, a: readonly unknown[], inside: boolean): void {
  for (let i = 1; i < a.length; i++) {
    interp.work(s.size());
    s.keep(PySet.asSet(interp, a[i]), inside);
  }
}
