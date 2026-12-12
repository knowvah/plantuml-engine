/**
 * `Interp.isCallable`, in a module of its own so that `Builtins` (whose
 * `callable()` uses it) need not import `Interp`, which imports `Builtins`
 * and the code generator (module-load-order test).
 *
 * @see sanskrit/Interp.java:184-188 at b066ee08c
 */
import { BoundMethod } from './BoundMethod.js';
import { Builtin } from './Builtin.js';
import { PyFunction } from './PyFunction.js';
import { PyType } from './PyType.js';

/** True for what Python's `callable()` accepts. */
export function isCallable(v: unknown): boolean {
  return (
    v instanceof PyFunction ||
    v instanceof Builtin ||
    v instanceof BoundMethod ||
    (v instanceof PyType && (v.ctor !== undefined || v.isClass()))
  );
}
