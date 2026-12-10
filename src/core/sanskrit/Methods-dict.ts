/**
 * The method table of `dict` (`Methods.dictMethods()`) and `Methods.update`,
 * split from `Methods.ts` (D1, D4). The receiver is `a[0]`.
 *
 * @see sanskrit/Methods.java:849-953 at b066ee08c
 */
import type { Builtin } from './Builtin.js';
import type { Interp } from './Interp.js';
import { Memory } from './Memory.js';
import { def, defKw } from './Methods-table.js';
import { Methods } from './Methods.js';
import { PyDict } from './PyDict.js';
import { PyError } from './PyError.js';
import { PyException } from './PyException.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyTuple } from './PyTuple.js';
import { PyView } from './PyView.js';
import { Types } from './Types.js';

/** The `update` of a dict from a sequence of pairs (Methods.java:859-875). */
function updateFromPairs(interp: Interp, d: PyDict, src: unknown): void {
  let i = 0;
  const items = PyOps.toArrayList(src);
  interp.work(items.length);
  interp.allocated(Memory.ENTRY * items.length);
  for (const item of items) {
    if (!PyOps.isIterable(item)) {
      throw PyOps.err(Types.TYPE_ERROR, `cannot convert dictionary update sequence element #${i} to a sequence`);
    }
    const pair = PyOps.toArrayList(item);
    if (pair.length !== 2) {
      throw PyOps.err(
        Types.VALUE_ERROR,
        `dictionary update sequence element #${i} has length ${pair.length}; 2 is required`,
      );
    }
    d.put(pair[0], pair[1]);
    i++;
  }
}

/**
 * `dict.update` and the constructor `dict(...)`: `a[0]` is the dict, `a[1]`
 * the optional source.
 *
 * @see sanskrit/Methods.java:849-880 at b066ee08c
 */
export function update(interp: Interp, d: PyDict, a: readonly unknown[], kw: Map<string, unknown> | undefined): void {
  if (a.length > 2) throw PyOps.err(Types.TYPE_ERROR, `update expected at most 1 argument, got ${a.length - 1}`);
  if (a.length === 2) {
    const src = a[1];
    if (src instanceof PyDict) {
      interp.work(src.size());
      interp.allocated(Memory.ENTRY * src.size());
      for (const e of [...src.map.values()]) d.put(e.key, e.value);
    } else {
      updateFromPairs(interp, d, src);
    }
  }
  if (kw !== undefined) for (const [k, v] of kw) d.put(k, v);
}

/** The receiver dict (`(PyDict) a[0]`). */
function dict(a: readonly unknown[]): PyDict {
  return a[0] as PyDict;
}

/**
 * `Methods.dictMethods()`.
 *
 * @see sanskrit/Methods.java:882-953 at b066ee08c
 */
export function dictMethods(): Map<string, Builtin> {
  const t = new Map<string, Builtin>();
  dictRead(t);
  dictRemove(t);
  dictWrite(t);
  return t;
}

/** get, keys, values, items (Methods.java:884-900). */
function dictRead(t: Map<string, Builtin>): void {
  def(t, 'get', (_in, a) => {
    Methods.need(a, 1, 2, 'get');
    const v = dict(a).get(a[1]);
    return v !== undefined ? v : a.length > 2 ? a[2] : PyNone.NONE;
  });
  for (const [nm, kind] of [
    ['keys', PyView.KEYS],
    ['values', PyView.VALUES],
    ['items', PyView.ITEMS],
  ] as const) {
    def(t, nm, (_in, a) => {
      Methods.need(a, 0, 0, nm);
      return new PyView(dict(a), kind);
    });
  }
}

/** pop, popitem (Methods.java:901-920). */
function dictRemove(t: Map<string, Builtin>): void {
  def(t, 'pop', (_in, a) => {
    Methods.need(a, 1, 2, 'pop');
    const v = dict(a).remove(a[1]);
    if (v !== undefined) return v;
    if (a.length > 2) return a[2];
    throw new PyError(new PyException(Types.KEY_ERROR, [a[1]]));
  });
  def(t, 'popitem', (_in, a) => {
    Methods.need(a, 0, 0, 'popitem');
    const d = dict(a);
    const last = d.map.lastEntry();
    if (last === undefined) throw new PyError(new PyException(Types.KEY_ERROR, ['popitem(): dictionary is empty']));
    const e = last[1];
    d.remove(e.key);
    return new PyTuple([e.key, e.value]);
  });
}

/** update, setdefault, clear, copy (Methods.java:921-951). */
function dictWrite(t: Map<string, Builtin>): void {
  defKw(
    t,
    'update',
    (interp, a) => {
      update(interp, dict(a), a, undefined);
      return PyNone.NONE;
    },
    (interp, a, kw) => {
      update(interp, dict(a), a, kw);
      return PyNone.NONE;
    },
  );
  def(t, 'setdefault', (interp, a) => {
    Methods.need(a, 1, 2, 'setdefault');
    const d = dict(a);
    const v = d.get(a[1]);
    if (v !== undefined) return v;
    const dflt = a.length > 2 ? a[2] : PyNone.NONE;
    interp.allocated(Memory.ENTRY);
    d.put(a[1], dflt);
    return dflt;
  });
  def(t, 'clear', (_in, a) => {
    Methods.need(a, 0, 0, 'clear');
    dict(a).clear();
    return PyNone.NONE;
  });
  def(t, 'copy', (interp, a) => {
    Methods.need(a, 0, 0, 'copy');
    const r = new PyDict();
    interp.work(dict(a).size());
    for (const e of dict(a).map.values()) r.put(e.key, e.value);
    return r;
  });
}
