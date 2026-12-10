/**
 * The registration helpers of the method tables and the wrapper every method
 * of `str` goes through. Split from `Methods.ts` (D1, D4). The tables are Java
 * `HashMap`s that are only looked up by name (journal row 11), so they are JS
 * `Map`s; `forStr` rebuilds each entry instead of replacing it in place.
 *
 * @see sanskrit/Methods.java:33-98 at b066ee08c
 */
import { Builtin, type BuiltinFn, type KwOnlyFn } from './Builtin.js';
import type { Interp } from './Interp.js';
import { Memory } from './Memory.js';
import { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';

/** @see sanskrit/Methods.java:33-35 at b066ee08c */
export function def(table: Map<string, Builtin>, name: string, fn: BuiltinFn): void {
  table.set(name, new Builtin(name, fn));
}

/** @see sanskrit/Methods.java:37-39 at b066ee08c */
export function defKw(table: Map<string, Builtin>, name: string, fn: BuiltinFn, kfn: KwOnlyFn): void {
  table.set(name, new Builtin(name, fn, kfn));
}

/**
 * The work of a method of str: it reads the receiver and builds the result.
 * The strs of a list it returns (split) are new: their memory is counted
 * here, the one of the result itself is counted by the call.
 *
 * @see sanskrit/Methods.java:64-74 at b066ee08c
 */
function strWork(interp: Interp, a: readonly unknown[], r: unknown): void {
  const n = a.length > 0 ? PyOps.size(a[0]) : 0;
  interp.work(n + PyOps.size(r));
  if (r instanceof PyList) interp.allocated(n + Memory.OBJECT * r.items.length);
}

/**
 * A method of str, for a receiver and arguments that are PyStr or String: the
 * body gets the receiver as it is and the arguments as Strings, and the
 * result is a PyStr if the receiver is.
 *
 * @see sanskrit/Methods.java:50-62 at b066ee08c
 */
function strFn(fn: BuiltinFn): BuiltinFn {
  return (interp, a) => {
    const obj = a.length > 0 && a[0] instanceof PyStr;
    const r = fn(interp, PyStr.unwrapArgs(a, 1));
    strWork(interp, a, r);
    return obj ? PyStr.wrap(r) : r;
  };
}

/**
 * The keyword arguments with every PyStr replaced by its string: the map
 * itself if there is none (Methods.java:84-93).
 */
function unwrapKw(kw: Map<string, unknown>): Map<string, unknown> {
  let k: Map<string, unknown> | undefined;
  for (const [name, v] of kw) {
    if (!(v instanceof PyStr)) continue;
    k ??= new Map(kw);
    k.set(name, v.s);
  }
  return k ?? kw;
}

/** @see sanskrit/Methods.java:81-98 at b066ee08c */
function strKwFn(fn: KwOnlyFn): KwOnlyFn {
  return (interp, a, kw) => {
    const obj = a.length > 0 && a[0] instanceof PyStr;
    const r = fn(interp, PyStr.unwrapArgs(a, 1), unwrapKw(kw));
    strWork(interp, a, r);
    return obj ? PyStr.wrap(r) : r;
  };
}

/**
 * The methods of str, each one wrapped by `strFn` or `strKwFn`.
 *
 * @see sanskrit/Methods.java:41-48 at b066ee08c
 */
export function forStr(table: Map<string, Builtin>): Map<string, Builtin> {
  const out = new Map<string, Builtin>();
  for (const [name, b] of table) {
    out.set(name, new Builtin(b.name, strFn(b.fn), b.kwFn === undefined ? undefined : strKwFn(b.kwFn)));
  }
  return out;
}
