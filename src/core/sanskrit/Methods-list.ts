/**
 * The method tables of `list` and `tuple` (`Methods.listMethods()`,
 * `tupleMethods()`), split from `Methods.ts` (D1, D4). The receiver is `a[0]`.
 *
 * @see sanskrit/Methods.java:720-845 at b066ee08c
 */
import type { Builtin } from './Builtin.js';
import { Memory } from './Memory.js';
import { window } from './Methods-strutil.js';
import { def, defKw } from './Methods-table.js';
import { Methods } from './Methods.js';
import { PyList } from './PyList.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import type { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';

/** The items of the receiver list (`((PyList) a[0]).items`). */
function items(a: readonly unknown[]): unknown[] {
  return (a[0] as PyList).items;
}

/**
 * `Methods.listMethods()`.
 *
 * @see sanskrit/Methods.java:720-819 at b066ee08c
 */
export function listMethods(): Map<string, Builtin> {
  const t = new Map<string, Builtin>();
  listAdd(t);
  listRemove(t);
  listSearch(t);
  listWhole(t);
  return t;
}

/** append, extend, insert (Methods.java:722-747). */
function listAdd(t: Map<string, Builtin>): void {
  def(t, 'append', (interp, a) => {
    Methods.need(a, 1, 1, 'append');
    PyOps.checkList(items(a).length + 1);
    interp.allocated(Memory.SLOT);
    items(a).push(a[1]);
    return PyNone.NONE;
  });
  def(t, 'extend', (interp, a) => {
    Methods.need(a, 1, 1, 'extend');
    PyOps.extend(interp, items(a), a[1]);
    return PyNone.NONE;
  });
  def(t, 'insert', (interp, a) => {
    Methods.need(a, 2, 2, 'insert');
    const l = items(a);
    let i = PyOps.asIndex(a[1]);
    if (i < 0) i = Math.max(0, i + l.length);
    if (i > l.length) i = l.length;
    PyOps.checkList(l.length + 1);
    interp.work(l.length - i);
    interp.allocated(Memory.SLOT);
    l.splice(i, 0, a[2]);
    return PyNone.NONE;
  });
}

/** pop, remove (Methods.java:748-771). */
function listRemove(t: Map<string, Builtin>): void {
  def(t, 'pop', (interp, a) => {
    Methods.need(a, 0, 1, 'pop');
    const l = items(a);
    let i = a.length > 1 ? PyOps.asIndex(a[1]) : -1;
    if (l.length === 0) throw PyOps.err(Types.INDEX_ERROR, 'pop from empty list');
    if (i < 0) i += l.length;
    if (i < 0 || i >= l.length) throw PyOps.err(Types.INDEX_ERROR, 'pop index out of range');
    interp.work(l.length - i);
    return l.splice(i, 1)[0];
  });
  def(t, 'remove', (interp, a) => {
    Methods.need(a, 1, 1, 'remove');
    const l = items(a);
    interp.work(l.length);
    for (let i = 0; i < l.length; i++) {
      if (PyOps.eqItem(l[i], a[1])) {
        l.splice(i, 1);
        return PyNone.NONE;
      }
    }
    throw PyOps.err(Types.VALUE_ERROR, 'list.remove(x): x not in list');
  });
}

/** index, count (Methods.java:772-790). */
function listSearch(t: Map<string, Builtin>): void {
  def(t, 'index', (interp, a) => {
    Methods.need(a, 1, 3, 'index');
    const l = items(a);
    const w = window(a, 2, l.length);
    interp.work(w[1] - w[0]);
    for (let i = w[0]; i < w[1]; i++) if (PyOps.eqItem(l[i], a[1])) return i;
    throw PyOps.err(Types.VALUE_ERROR, `${PyOps.repr(a[1])} is not in list`);
  });
  def(t, 'count', (interp, a) => {
    Methods.need(a, 1, 1, 'count');
    interp.work(items(a).length);
    let n = 0;
    for (const o of items(a)) if (PyOps.eqItem(o, a[1])) n++;
    return n;
  });
}

/** sort, reverse, clear, copy (Methods.java:791-817). */
function listWhole(t: Map<string, Builtin>): void {
  defKw(
    t,
    'sort',
    (interp, a) => {
      Methods.need(a, 0, 0, 'sort');
      PyOps.sortList(items(a), interp, PyNone.NONE, false);
      return PyNone.NONE;
    },
    (interp, a, kw) => {
      Methods.need(a, 0, 0, 'sort');
      Methods.noKw(kw, 'sort', 'key', 'reverse');
      PyOps.sortList(
        items(a),
        interp,
        kw.has('key') ? kw.get('key') : PyNone.NONE,
        kw.has('reverse') && PyOps.isTrue(kw.get('reverse')),
      );
      return PyNone.NONE;
    },
  );
  def(t, 'reverse', (interp, a) => {
    Methods.need(a, 0, 0, 'reverse');
    interp.work(items(a).length);
    items(a).reverse();
    return PyNone.NONE;
  });
  def(t, 'clear', (_in, a) => {
    Methods.need(a, 0, 0, 'clear');
    items(a).length = 0;
    return PyNone.NONE;
  });
  def(t, 'copy', (interp, a) => {
    Methods.need(a, 0, 0, 'copy');
    interp.work(items(a).length);
    return new PyList(items(a).slice());
  });
}

/**
 * `Methods.tupleMethods()`.
 *
 * @see sanskrit/Methods.java:823-845 at b066ee08c
 */
export function tupleMethods(): Map<string, Builtin> {
  const t = new Map<string, Builtin>();
  def(t, 'index', (interp, a) => {
    Methods.need(a, 1, 3, 'index');
    const items = (a[0] as PyTuple).items;
    const w = window(a, 2, items.length);
    interp.work(w[1] - w[0]);
    for (let i = w[0]; i < w[1]; i++) if (PyOps.eqItem(items[i], a[1])) return i;
    throw PyOps.err(Types.VALUE_ERROR, 'tuple.index(x): x not in tuple');
  });
  def(t, 'count', (interp, a) => {
    Methods.need(a, 1, 1, 'count');
    const items = (a[0] as PyTuple).items;
    interp.work(items.length);
    let n = 0;
    for (const o of items) if (PyOps.eqItem(o, a[1])) n++;
    return n;
  });
  return t;
}
