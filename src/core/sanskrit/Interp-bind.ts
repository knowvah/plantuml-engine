/**
 * `Interp.bind`: the slow path of a call, which binds positional and keyword
 * arguments to the slots of a new frame. Split at upstream statement
 * boundaries (D4) into `bind_<part>` helpers, and the Java parameters
 * `(src, off, n, kwn, kwv)` grouped as {@link ArgSpan} and {@link KwArgs}
 * (the hook allows five parameters).
 *
 * @see sanskrit/Interp.java:328-410 at b066ee08c
 */
import type { PyFunction } from './PyFunction.js';
import { PyDict } from './PyDict.js';
import { PyOps } from './PyOps.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';
import { multipleValuesForKeyword } from './limit-messages.js';

/**
 * Java's `(Object[] src, int off, int n)`: the `n` positional arguments of a
 * call, which sit in `src` from `off`.
 *
 * @see sanskrit/Interp.java:328 at b066ee08c
 */
export interface ArgSpan {
  readonly src: unknown[];
  readonly off: number;
  readonly n: number;
}

/**
 * Java's `(String[] kwn, Object[] kwv)`: the names and the values of the
 * keyword arguments of a call. A call with none has no `KwArgs` (Java
 * `null`); an empty one is the same as none.
 *
 * @see sanskrit/Interp.java:328 at b066ee08c
 */
export interface KwArgs {
  readonly names: string[];
  readonly values: unknown[];
}

/**
 * `System.arraycopy`, forward as the JVM does for two different arrays and
 * through a temporary for overlapping ones.
 */
export function arraycopy(src: unknown[], srcPos: number, dest: unknown[], destPos: number, length: number): void {
  if (src === dest && srcPos < destPos) {
    for (let i = length - 1; i >= 0; i--) dest[destPos + i] = src[srcPos + i];
    return;
  }
  for (let i = 0; i < length; i++) dest[destPos + i] = src[srcPos + i];
}

/**
 * Binds the arguments of a call to the slots `f` of the frame of `fn`.
 *
 * @see sanskrit/Interp.java:328-400 at b066ee08c
 */
export function bind(fn: PyFunction, f: unknown[], a: ArgSpan, kw: KwArgs | undefined): void {
  const extraKw = bind_positional(fn, f, a);
  if (kw !== undefined) bind_keywords(fn, f, kw, extraKw);
  bind_defaults(fn, f);
  bind_kwonly(fn, f);
}

/**
 * The positional arguments, `*args` and the `**kwargs` dict (Java 329-347).
 * Returns the `**kwargs` dict, or `undefined` when the function has none.
 *
 * @see sanskrit/Interp.java:329-347 at b066ee08c
 */
function bind_positional(fn: PyFunction, f: unknown[], a: ArgSpan): PyDict | undefined {
  const c = fn.code;
  const { src, off, n } = a;
  const argcount = c.argcount;
  const npos = Math.min(n, argcount);
  arraycopy(src, off, f, 0, npos);
  if (n > argcount) {
    if (c.varargsSlot < 0) {
      throw PyOps.err(
        Types.TYPE_ERROR,
        `${c.name}() takes ${argcount} positional argument${argcount === 1 ? '' : 's'} but ${n} ${n === 1 ? 'was' : 'were'} given`,
      );
    }
    const extra: unknown[] = new Array<unknown>(n - argcount);
    arraycopy(src, off + argcount, extra, 0, extra.length);
    f[c.varargsSlot] = new PyTuple(extra);
  } else if (c.varargsSlot >= 0) {
    f[c.varargsSlot] = PyTuple.EMPTY;
  }
  if (c.kwargsSlot < 0) return undefined;
  const extraKw = new PyDict();
  f[c.kwargsSlot] = extraKw;
  return extraKw;
}

/**
 * The keyword arguments (Java 348-373).
 *
 * @see sanskrit/Interp.java:348-373 at b066ee08c
 */
function bind_keywords(fn: PyFunction, f: unknown[], kw: KwArgs, extraKw: PyDict | undefined): void {
  const c = fn.code;
  const nparams = c.paramNames.length;
  for (let k = 0; k < kw.names.length; k++) {
    const name = kw.names[k] as string;
    let idx = -1;
    for (let p = 0; p < nparams; p++) {
      if (c.paramNames[p] === name) {
        idx = p;
        break;
      }
    }
    if (idx >= 0) {
      const slot = idx;
      if (f[slot] !== undefined) {
        throw PyOps.err(Types.TYPE_ERROR, `${c.name}() got multiple values for argument '${name}'`);
      }
      f[slot] = kw.values[k];
    } else if (extraKw !== undefined) {
      if (extraKw.containsKey(name)) {
        throw PyOps.err(Types.TYPE_ERROR, `${c.name}() ${multipleValuesForKeyword(name)}`);
      }
      extraKw.put(name, kw.values[k]);
    } else {
      throw PyOps.err(Types.TYPE_ERROR, `${c.name}() got an unexpected keyword argument '${name}'`);
    }
  }
}

/**
 * The defaults of the positional parameters and the error of a missing one
 * (Java 374-390).
 *
 * @see sanskrit/Interp.java:374-390 at b066ee08c
 */
function bind_defaults(fn: PyFunction, f: unknown[]): void {
  const c = fn.code;
  const argcount = c.argcount;
  const ndef = fn.defaults === undefined ? 0 : fn.defaults.length;
  let missing: string[] | undefined;
  for (let i = 0; i < argcount; i++) {
    if (f[i] === undefined) {
      const di = i - (argcount - ndef);
      if (di >= 0) {
        // `ndef > 0` here: `di >= 0` needs a default to read
        f[i] = (fn.defaults as unknown[])[di];
      } else {
        missing ??= [];
        missing.push(c.paramNames[i] as string);
      }
    }
  }
  if (missing !== undefined) {
    throw PyOps.err(
      Types.TYPE_ERROR,
      `${c.name}() missing ${missing.length} required positional argument${missing.length === 1 ? '' : 's'}: ${quoteList(missing)}`,
    );
  }
}

/**
 * The keyword-only parameters that were not given (Java 391-399).
 *
 * @see sanskrit/Interp.java:391-399 at b066ee08c
 */
function bind_kwonly(fn: PyFunction, f: unknown[]): void {
  const c = fn.code;
  for (let i = c.argcount; i < c.argcount + c.kwonlycount; i++) {
    if (f[i] === undefined) {
      const d = fn.kwdefaults === undefined ? undefined : fn.kwdefaults.get(c.paramNames[i] as string);
      if (d === undefined) {
        throw PyOps.err(Types.TYPE_ERROR, `${c.name}() missing required keyword-only argument: '${c.paramNames[i]}'`);
      }
      f[i] = d;
    }
  }
}

/**
 * `'a', 'b' and 'c'`.
 *
 * @see sanskrit/Interp.java:402-410 at b066ee08c
 */
function quoteList(names: readonly string[]): string {
  let sb = '';
  for (let i = 0; i < names.length; i++) {
    if (i > 0) sb += i === names.length - 1 ? ' and ' : ', ';
    sb += `'${names[i]}'`;
  }
  return sb;
}
