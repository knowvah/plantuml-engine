/**
 * A Python set. Its items are normalised as the keys of a `PyDict` (True is 1,
 * 2.0 is 2...), and each one is kept as it was first given. It iterates in
 * insertion order, where CPython follows the hashes of the items: the two
 * orders differ, and a program that must give the same output on both sorts
 * the items first.
 *
 * `map` is a `JavaLinkedHashMap` (D3). The method table `methods()` is in
 * `PySet-methods.ts` as `setMethods` (D1: it would pass 500 lines here).
 *
 * @see sanskrit/PySet.java:16-372 at b066ee08c
 */
import { javaEquals, javaHashCode, javaKeyKind, javaStructuralKey } from './java-object.js';
import { JavaIterator } from './JavaIterator.js';
import { JavaLinkedHashMap } from './JavaLinkedHashMap.js';
import type { Builtin } from './Builtin.js';
import { Builtins } from './Builtins.js';
import type { Interp } from './Interp.js';
import { Memory } from './Memory.js';
import { Op } from './Op.js';
import { PyDict } from './PyDict.js';
import type { PyIter } from './PyIter.js';
import { PyOps } from './PyOps.js';
import { setMethods } from './PySet-methods.js';
import { Types } from './Types.js';

/** The error of a set that changed under its iterator (PySet.java:85,89). */
const SET_CHANGED = 'Set changed size during iteration';

export class PySet {
  /**
   * The normalised item, and the item as it was first given.
   *
   * @see sanskrit/PySet.java:17-18 at b066ee08c
   */
  readonly map = new JavaLinkedHashMap<unknown, unknown>(javaHashCode, javaEquals, javaKeyKind, javaStructuralKey);

  /**
   * Incremented each time an item is added or removed: an iterator that sees
   * another value than the one it started with knows the set changed under it.
   *
   * @see sanskrit/PySet.java:20-24 at b066ee08c
   */
  modCount = 0;

  /** @see sanskrit/PySet.java:26-28 at b066ee08c */
  size(): number {
    return this.map.size;
  }

  /** @see sanskrit/PySet.java:30-36 at b066ee08c */
  add(item: unknown): void {
    const n = PyDict.norm(item);
    if (!this.map.containsKey(n)) {
      this.map.put(n, item);
      this.modCount++;
    }
  }

  /** Removes an item; false if it is absent. @see sanskrit/PySet.java:38-44 at b066ee08c */
  remove(item: unknown): boolean {
    if (this.map.remove(PyDict.norm(item)) === undefined) return false;
    this.modCount++;
    return true;
  }

  /** @see sanskrit/PySet.java:46-48 at b066ee08c */
  contains(item: unknown): boolean {
    return this.map.containsKey(PyDict.norm(item));
  }

  /** @see sanskrit/PySet.java:50-55 at b066ee08c */
  clear(): void {
    if (this.map.size === 0) return;
    this.map.clear();
    this.modCount++;
  }

  /** The items, in a new array. @see sanskrit/PySet.java:57-60 at b066ee08c */
  items(): unknown[] {
    return [...this.map.values()];
  }

  /** @see sanskrit/PySet.java:62-66 at b066ee08c */
  copy(): PySet {
    const r = new PySet();
    // `putAll`: entries in order, onto the empty map of r.
    for (const [k, v] of this.map.entries()) r.map.put(k, v);
    return r;
  }

  // ------------------------------------------------------------ operations

  /** True if every item of x is in y. @see sanskrit/PySet.java:96-104 at b066ee08c */
  static isSubset(x: PySet, y: PySet): boolean {
    if (x.size() > y.size()) return false;
    for (const n of x.map.keys()) if (!y.map.containsKey(n)) return false;
    return true;
  }

  /**
   * The equality of two sets of normalised keys: the key sets of the `map` of
   * a set or a dict (Java's `Set.contains` is `containsKey` here).
   *
   * @see sanskrit/PySet.java:106-114 at b066ee08c
   */
  static keysEqual(x: JavaLinkedHashMap<unknown, unknown>, y: JavaLinkedHashMap<unknown, unknown>): boolean {
    if (x.size !== y.size) return false;
    for (const n of x.keys()) if (!y.containsKey(n)) return false;
    return true;
  }

  /**
   * a | b, a & b, a - b and a ^ b: a new set, the items of a first, in their
   * order; `undefined` for the other operators.
   *
   * @see sanskrit/PySet.java:116-149 at b066ee08c
   */
  static binary(op: number, a: PySet, b: PySet): PySet | undefined {
    switch (op) {
      case Op.BIN_OR: {
        const r = a.copy();
        for (const [k, v] of b.map.entries()) if (!r.map.containsKey(k)) r.map.put(k, v);
        return r;
      }
      case Op.BIN_AND:
        return PySet.filtered(a, (n) => b.map.containsKey(n));
      case Op.BIN_SUB:
        return PySet.filtered(a, (n) => !b.map.containsKey(n));
      case Op.BIN_XOR: {
        const r = PySet.filtered(a, (n) => !b.map.containsKey(n));
        for (const [k, v] of b.map.entries()) if (!a.map.containsKey(k)) r.map.put(k, v);
        return r;
      }
      default:
        return undefined;
    }
  }

  /** A new set of the entries of `a` whose normalised key passes `keep`, in order (the loops of PySet.java:129-144). */
  private static filtered(a: PySet, keep: (n: unknown) => boolean): PySet {
    const r = new PySet();
    for (const [k, v] of a.map.entries()) if (keep(k)) r.map.put(k, v);
    return r;
  }

  /**
   * s |= o, s &= o, s -= o and s ^= o: s is changed; false for the other
   * operators. o may be s itself.
   *
   * @see sanskrit/PySet.java:151-179 at b066ee08c
   */
  static inplace(op: number, s: PySet, o: PySet): boolean {
    switch (op) {
      case Op.BIN_OR:
        s.update(o.items());
        return true;
      case Op.BIN_AND:
        s.keep(o, true);
        return true;
      case Op.BIN_SUB:
        if (s === o) s.clear();
        else for (const item of o.items()) s.remove(item);
        return true;
      case Op.BIN_XOR:
        if (s === o) s.clear();
        else s.symmetricUpdate(o.items());
        return true;
      default:
        return false;
    }
  }

  /** @see sanskrit/PySet.java:181-185 at b066ee08c */
  update(items: Iterable<unknown>): void {
    for (const item of items) this.add(item);
  }

  /**
   * Removes the items that are not in o (inside true) or that are in o
   * (inside false). Java's `keySet().removeIf` tests and removes in turn.
   *
   * @see sanskrit/PySet.java:186-190 at b066ee08c
   */
  keep(o: PySet, inside: boolean): void {
    let removed = false;
    for (const n of this.map.keys()) {
      if (o.map.containsKey(n) !== inside) {
        this.map.remove(n);
        removed = true;
      }
    }
    if (removed) this.modCount++;
  }

  /** @see sanskrit/PySet.java:192-200 at b066ee08c */
  symmetricUpdate(items: unknown[]): void {
    // the items of the argument are made a set first: one that is there twice
    // is still added or removed once
    const o = new PySet();
    o.update(items);
    for (const item of o.map.values()) if (!this.remove(item)) this.add(item);
  }

  /**
   * An argument of a method of set: a set, or the items of an iterable made a
   * set.
   *
   * @see sanskrit/PySet.java:202-213 at b066ee08c
   */
  static asSet(interp: Interp, o: unknown): PySet {
    if (o instanceof PySet) return o;
    const items = PyOps.toArrayList(o);
    interp.work(items.length);
    Memory.checkBuilt(Memory.OBJECT + Memory.ENTRY * items.length);
    interp.allocated(Memory.OBJECT + Memory.ENTRY * items.length);
    const r = new PySet();
    r.update(items);
    return r;
  }

  /**
   * `s.update(o)`: the items of an iterable added to s, with their work and
   * their memory.
   *
   * @see sanskrit/PySet.java:215-225 at b066ee08c
   */
  static addItems(interp: Interp, s: PySet, o: unknown): void {
    // src may be s
    const items = o instanceof PySet ? o.items() : PyOps.toArrayList(o);
    // counted before the items are added: at most one entry for each; the
    // set being built may not be seen by the measure of what is held yet
    interp.work(items.length);
    Memory.checkBuilt(Memory.ENTRY * items.length);
    interp.allocated(Memory.ENTRY * items.length);
    s.update(items);
  }

  /**
   * The methods of `set`, by name.
   *
   * @see sanskrit/PySet.java:240-360 at b066ee08c
   */
  static methods(): Map<string, Builtin> {
    return setMethods();
  }

  /**
   * `set()` and `set(iterable)`.
   *
   * @see sanskrit/PySet.java:227-236 at b066ee08c
   */
  static make(interp: Interp, a: unknown[]): PySet {
    Builtins.count('set', a, 0, 1);
    const s = new PySet();
    if (a.length === 1) {
      interp.allocated(Memory.OBJECT);
      PySet.addItems(interp, s, a[0]);
    }
    return s;
  }
}

/**
 * The iterator of a set: it may not change size while it is iterated. (Java's
 * nested `PySet.SetIter`.)
 *
 * @see sanskrit/PySet.java:68-92 at b066ee08c
 */
export class SetIter implements PyIter {
  private readonly it: JavaIterator<unknown>;
  private readonly size: number;
  private readonly modCount: number;

  constructor(private readonly s: PySet) {
    this.it = new JavaIterator(s.map.values());
    this.size = s.size();
    this.modCount = s.modCount;
  }

  next(): unknown {
    if (this.s.size() !== this.size) throw PyOps.err(Types.RUNTIME_ERROR, SET_CHANGED);
    if (!this.it.hasNext()) return undefined;
    if (this.s.modCount !== this.modCount) throw PyOps.err(Types.RUNTIME_ERROR, SET_CHANGED);
    return this.it.next();
  }
}
