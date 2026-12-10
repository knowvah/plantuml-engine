/**
 * The builtins that read an iterable: `min`, `max`, `sum`, `sorted`,
 * `reversed`, `enumerate`, `zip`, `map`, `filter`, `any`, `all`, and the
 * `items` helper `list()`, `tuple()`, `sorted()` and `reversed()` share.
 * Split from `Builtins.ts` (D1, D4).
 *
 * @see sanskrit/Builtins.java:329-364,410-419,713-743 at b066ee08c
 */
import { Memory } from './Memory.js';
import { Op } from './Op.js';
import type { Interp } from './Interp.js';
import { PyDict } from './PyDict.js';
import type { PyIter } from './PyIter.js';
import { PyFloat } from './PyFloat.js';
import { PyInt } from './PyInt.js';
import { PyList } from './PyList.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyRange } from './PyRange.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { PyView } from './PyView.js';
import { Types } from './Types.js';
import { count, noKw } from './Builtins-convert.js';
import { INT_MAX } from './int-bounds.js';

/**
 * The items of an iterable as a new list, for list(), tuple(), sorted() and
 * reversed(): its work and its memory.
 *
 * @see sanskrit/Builtins.java:410-419 at b066ee08c
 */
export function items(interp: Interp, o: unknown): unknown[] {
  if (PyStr.is(o)) Memory.checkParts(PyOps.size(o), PyOps.size(o)); // one str for each character
  const l = PyOps.toArrayList(o);
  interp.work(l.length);
  if (PyStr.is(o)) interp.allocated(Memory.OBJECT * l.length);
  return l;
}

/** The items `min`/`max` compare, or the value of `default` for none (Builtins.java:335-350). */
function minmaxItems(name: string, a: readonly unknown[], kw: ReadonlyMap<string, unknown> | undefined): unknown[] {
  if (a.length === 1) return PyOps.toArrayList(a[0]);
  if (kw !== undefined && kw.has('default')) {
    throw PyOps.err(Types.TYPE_ERROR, `Cannot specify a default for ${name}() with multiple positional arguments`);
  }
  return [...a];
}

/**
 * `min` and `max`.
 *
 * @see sanskrit/Builtins.java:329-364 at b066ee08c
 */
export function minmax(
  interp: Interp,
  name: string,
  a: readonly unknown[],
  kw: ReadonlyMap<string, unknown> | undefined,
  max: boolean,
): unknown {
  if (kw !== undefined) noKw(name, kw, 'key', 'default');
  const key = kw !== undefined && kw.has('key') ? kw.get('key') : PyNone.NONE;
  if (a.length === 0) throw PyOps.err(Types.TYPE_ERROR, `${name} expected at least 1 argument, got 0`);
  const list = minmaxItems(name, a, kw);
  if (list.length === 0) {
    if (kw !== undefined && kw.has('default')) return kw.get('default');
    throw PyOps.err(Types.VALUE_ERROR, `${name}() iterable argument is empty`);
  }
  let best = list[0];
  let bestKey = key === PyNone.NONE ? best : interp.call(key, best);
  for (let i = 1; i < list.length; i++) {
    interp.tick();
    const x = list[i];
    const k = key === PyNone.NONE ? x : interp.call(key, x);
    const c = PyOps.order(k, bestKey);
    if (max ? c > 0 : c < 0) {
      best = x;
      bestKey = k;
    }
  }
  return best;
}

/**
 * `enumerate`.
 *
 * @see sanskrit/Builtins.java:713-726 at b066ee08c
 */
export function enumerate(interp: Interp, a: readonly unknown[], start: number): PyList {
  count('enumerate', a, 1, 1);
  const it = PyOps.getIter(a[0]);
  const out = new PyList();
  // Java `long i`: below 2^31 + the list limit, exact in a number; PyInt.box checks the int range
  let i = start;
  for (let x = it.next(); x !== undefined; x = it.next()) {
    interp.tick();
    PyOps.checkList(out.items.length + 1);
    Memory.checkBuilt(out.items.length * (Memory.OBJECT + Memory.SLOT * 3));
    interp.allocated(Memory.OBJECT + Memory.SLOT * 3);
    out.items.push(new PyTuple([PyInt.box(i++), x]));
  }
  return out;
}

/**
 * `sum`.
 *
 * @see sanskrit/Builtins.java:728-743 at b066ee08c
 */
export function sum(interp: Interp, a: readonly unknown[], kw: ReadonlyMap<string, unknown> | undefined): unknown {
  if (kw !== undefined) noKw('sum', kw, 'start');
  count('sum', a, 1, 2);
  let acc = a.length > 1 ? a[1] : kw !== undefined && kw.has('start') ? kw.get('start') : 0;
  if (PyStr.is(acc)) throw PyOps.err(Types.TYPE_ERROR, "sum() can't sum strings [use ''.join(seq) instead]");
  const it = PyOps.getIter(a[0]);
  for (let x = it.next(); x !== undefined; x = it.next()) {
    interp.tick();
    acc = PyOps.binary(Op.BIN_ADD, acc, x);
    if (!(typeof acc === 'number' || acc instanceof PyFloat)) interp.made(acc); // sum(lists, [])
  }
  return acc;
}

/**
 * `sorted`, with `key` and `reverse` from the keyword arguments (`kw`
 * `undefined` for the positional form).
 *
 * @see sanskrit/Builtins.java:515-527 at b066ee08c
 */
export function sorted(interp: Interp, a: readonly unknown[], kw: ReadonlyMap<string, unknown> | undefined): PyList {
  count('sorted', a, 1, 1);
  if (kw !== undefined) noKw('sorted', kw, 'key', 'reverse');
  const l = items(interp, a[0]);
  const key = kw !== undefined && kw.has('key') ? kw.get('key') : PyNone.NONE;
  const reverse = kw !== undefined && kw.has('reverse') && PyOps.isTrue(kw.get('reverse'));
  PyOps.sortList(l, interp, key, reverse);
  return new PyList(l);
}

/**
 * `reversed`.
 *
 * @see sanskrit/Builtins.java:528-537 at b066ee08c
 */
export function reversed(interp: Interp, a: readonly unknown[]): PyList {
  count('reversed', a, 1, 1);
  const x = a[0];
  if (
    x instanceof PyTuple ||
    x instanceof PyList ||
    PyStr.is(x) ||
    x instanceof PyRange ||
    x instanceof PyDict ||
    x instanceof PyView
  ) {
    return new PyList(items(interp, x).reverse());
  }
  throw PyOps.err(Types.TYPE_ERROR, `'${PyOps.typeName(x)}' object is not reversible`);
}

/** The `n` iterators of the iterables `a[from..]` (Builtins.java:548-550,571-573). */
function iterators(a: readonly unknown[], from: number): PyIter[] {
  return a.slice(from).map((x) => PyOps.getIter(x));
}

/** The next item of every iterator, or `undefined` when one is exhausted (Builtins.java:556-561,577-582). */
function nextRow(its: readonly PyIter[]): unknown[] | undefined {
  const row: unknown[] = new Array<unknown>(its.length);
  for (let i = 0; i < its.length; i++) {
    const x = (its[i] as PyIter).next();
    if (x === undefined) return undefined;
    row[i] = x;
  }
  return row;
}

/**
 * `zip`.
 *
 * @see sanskrit/Builtins.java:547-568 at b066ee08c
 */
export function zip(interp: Interp, a: readonly unknown[]): PyList {
  const its = iterators(a, 0);
  const out = new PyList();
  if (a.length === 0) return out;
  for (;;) {
    interp.tick();
    const row = nextRow(its);
    if (row === undefined) break;
    PyOps.checkList(out.items.length + 1);
    Memory.checkBuilt(out.items.length * (Memory.OBJECT + Memory.SLOT * (row.length + 1)));
    interp.allocated(Memory.OBJECT + Memory.SLOT * (row.length + 1));
    out.items.push(new PyTuple(row));
  }
  return out;
}

/**
 * `map`.
 *
 * @see sanskrit/Builtins.java:569-588 at b066ee08c
 */
export function map(interp: Interp, a: readonly unknown[]): PyList {
  count('map', a, 2, INT_MAX);
  const its = iterators(a, 1);
  const out = new PyList();
  for (;;) {
    interp.tick();
    const args = nextRow(its);
    if (args === undefined) break;
    PyOps.checkList(out.items.length + 1);
    interp.allocated(Memory.SLOT);
    out.items.push(interp.callGeneric(a[0], args, 0, args.length, undefined));
  }
  return out;
}

/**
 * `filter`.
 *
 * @see sanskrit/Builtins.java:589-603 at b066ee08c
 */
export function filter(interp: Interp, a: readonly unknown[]): PyList {
  count('filter', a, 2, 2);
  const it = PyOps.getIter(a[1]);
  const out = new PyList();
  for (let x = it.next(); x !== undefined; x = it.next()) {
    interp.tick();
    const keep = a[0] === PyNone.NONE ? PyOps.isTrue(x) : PyOps.isTrue(interp.call(a[0], x));
    if (keep) {
      PyOps.checkList(out.items.length + 1);
      interp.allocated(Memory.SLOT);
      out.items.push(x);
    }
  }
  return out;
}

/**
 * `any` (`stopOn` true) and `all` (`stopOn` false): stops at the first item
 * whose truth is `stopOn`, and answers `stopOn`.
 *
 * @see sanskrit/Builtins.java:604-623 at b066ee08c
 */
export function anyAll(interp: Interp, name: string, a: readonly unknown[], stopOn: boolean): boolean {
  count(name, a, 1, 1);
  const it = PyOps.getIter(a[0]);
  for (let x = it.next(); x !== undefined; x = it.next()) {
    interp.tick();
    if (PyOps.isTrue(x) === stopOn) return stopOn;
  }
  return !stopOn;
}
