/**
 * Helpers of `Interp`'s call path, kept out of `Interp.ts` (D1: part files
 * hold free functions taking the instance): the `__init__` half of
 * `instantiate`, the target of a builtin call and the stack-overflow net of
 * `execute`.
 *
 * @see sanskrit/Interp.java:216-313,433-440 at b066ee08c
 */
import { BoundMethod } from './BoundMethod.js';
import { Builtin } from './Builtin.js';
import { Builtins } from './Builtins.js';
import type { Interp } from './Interp.js';
import type { ArgSpan, KwArgs } from './Interp-bind.js';
import { arraycopy } from './Interp-bind.js';
import { PyError } from './PyError.js';
import { PyFunction } from './PyFunction.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyType } from './PyType.js';
import { Types } from './Types.js';
import { RECURSION_EXCEEDED } from './limit-messages.js';

/**
 * True for the error a JS engine raises when the call stack is full (Java
 * `StackOverflowError`). V8 and JavaScriptCore throw a `RangeError` whose
 * message starts "Maximum call stack size exceeded", SpiderMonkey an
 * `InternalError` "too much recursion"; any other `RangeError` (an invalid
 * array length, say) is a different failure and not caught.
 *
 * @see sanskrit/Interp.java:435-440 at b066ee08c
 */
export function isStackOverflow(err: unknown): boolean {
  // V8 and JavaScriptCore throw a RangeError; SpiderMonkey (Firefox) an InternalError, "too much recursion"
  if (err instanceof RangeError) return err.message.startsWith('Maximum call stack size exceeded');
  return err instanceof Error && err.name === 'InternalError' && err.message === 'too much recursion';
}

/**
 * The `__init__` half of `instantiate`: the arm that applies to the
 * `__init__` the class has. Each arm of the Java `if` chain is a helper
 * `instantiate_init_<arm>` (D4); this one keeps the tests, in order.
 *
 * @see sanskrit/Interp.java:276-312 at b066ee08c
 */
export function instantiate_init(interp: Interp, t: PyType, self: unknown, a: ArgSpan, kw: KwArgs | undefined): void {
  const init = t.lookup('__init__');
  if (init instanceof PyFunction) {
    instantiate_init_function(interp, init, self, a, kw);
  } else if (init instanceof Builtin && init.isMethod) {
    instantiate_init_native(interp, init, self, a, kw);
  } else if (init === undefined || init === Builtins.OBJECT_INIT) {
    if (a.n > 0 || hasKeywords(kw)) throw PyOps.err(Types.TYPE_ERROR, `${t.name}() takes no arguments`);
  } else {
    instantiate_init_exception(t, init, kw);
  }
}

/** True when a call has keyword arguments (`kwn != null && kwn.length > 0`). */
function hasKeywords(kw: KwArgs | undefined): boolean {
  return kw !== undefined && kw.names.length > 0;
}

/** The `__init__` is a function of the program (Interp.java:277-282). */
function instantiate_init_function(
  interp: Interp,
  init: PyFunction,
  self: unknown,
  a: ArgSpan,
  kw: KwArgs | undefined,
): void {
  const r = interp.invoke(init, withSelf(self, a.src, a.off, a.n), 0, a.n + 1, kw);
  if (r !== PyNone.NONE) {
    throw PyOps.err(Types.TYPE_ERROR, `__init__() should return None, not '${PyOps.typeName(r)}'`);
  }
}

/** The `__init__` is the constructor of a native class (Interp.java:283-298). */
function instantiate_init_native(
  interp: Interp,
  init: Builtin,
  self: unknown,
  a: ArgSpan,
  kw: KwArgs | undefined,
): void {
  const args = withSelf(self, a.src, a.off, a.n);
  const r = callBuiltin(interp, init, args, kw);
  if (r !== undefined && r !== PyNone.NONE) {
    throw PyOps.err(Types.TYPE_ERROR, `__init__() should return None, not '${PyOps.typeName(r)}'`);
  }
}

/** Any other `__init__`: `BaseException.__init__`, whose args are already set (Interp.java:304-311). */
function instantiate_init_exception(t: PyType, init: unknown, kw: KwArgs | undefined): void {
  if (hasKeywords(kw)) throw PyOps.err(Types.TYPE_ERROR, `${t.name}() takes no keyword arguments`);
  if (init !== Builtins.EXCEPTION_INIT) {
    throw PyOps.err(Types.TYPE_ERROR, `__init__ of class '${t.name}' must be a function`);
  }
}

/**
 * The error `execute` handles: a `PyError`, or the error of a call stack that
 * is full as the `RecursionError` Java gives for `StackOverflowError`; any
 * other failure of the host goes on.
 *
 * @see sanskrit/Interp.java:433-440 at b066ee08c
 */
export function asPyError(err: unknown): PyError {
  if (err instanceof PyError) return err;
  if (isStackOverflow(err)) {
    // Code review: a stack-overflow RecursionError can fire in the middle of a host mutation (dict/set/list), as Java's StackOverflowError can. Revisit if a Python program is ever run after catching RecursionError raised by the stack backstop and its data is trusted afterwards.
    // A safety net for the JVM and TeaVM, whose stacks are small: maxDepth and the limits on the
    // nesting of the data (PyOps.MAX_NESTING, Resolver.MAX_NESTING) already bound every recursion.
    return PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED);
  }
  throw err;
}

/**
 * `self` followed by the `n` arguments of `src` from `off`.
 *
 * @see sanskrit/Interp.java:263-269 at b066ee08c
 */
export function withSelf(self: unknown, src: unknown[], off: number, n: number): unknown[] {
  const args: unknown[] = new Array<unknown>(n + 1);
  args[0] = self;
  arraycopy(src, off, args, 1, n);
  return args;
}

/**
 * The builtin and the arguments a call of a builtin, a bound builtin method or
 * a type with a constructor runs (the middle of `callGeneric`).
 *
 * @see sanskrit/Interp.java:222-246 at b066ee08c
 */
export function callGeneric_target(fn: unknown, src: unknown[], off: number, n: number): [Builtin, unknown[]] {
  if (fn instanceof Builtin) return [fn, src.slice(off, off + n)];
  if (fn instanceof BoundMethod) return [fn.method as Builtin, withSelf(fn.self, src, off, n)];
  if (fn instanceof PyType) {
    if (fn.ctor === undefined) throw PyOps.err(Types.TYPE_ERROR, `cannot create '${fn.name}' instances`);
    return [fn.ctor, src.slice(off, off + n)];
  }
  throw PyOps.err(Types.TYPE_ERROR, `'${PyOps.typeName(fn)}' object is not callable`);
}

/**
 * Calls the builtin `b`, with the keyword arguments as the `LinkedHashMap` of
 * the Java (a JS `Map` keeps the insertion order) when there are any. The same
 * statements stand at `callGeneric` (Interp.java:249-257) and `instantiate`
 * (:288-297).
 *
 * @see sanskrit/Interp.java:249-257 at b066ee08c
 */
export function callBuiltin(interp: Interp, b: Builtin, args: unknown[], kw: KwArgs | undefined): unknown {
  if (kw === undefined || kw.names.length === 0) return b.call(interp, args);
  const m = new Map<string, unknown>();
  for (let i = 0; i < kw.names.length; i++) m.set(kw.names[i] as string, kw.values[i]);
  return b.callKw(interp, args, m);
}
