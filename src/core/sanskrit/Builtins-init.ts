/**
 * The two `__init__` functions of the builtin types, made by a function so
 * that `Builtin` is defined when they are (see `Builtins.ts`).
 *
 * @see sanskrit/Builtins.java:61-77 at b066ee08c
 */
import { Builtin } from './Builtin.js';
import { PyException } from './PyException.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';

/**
 * `BaseException.__init__(self, *args)`, for a class that calls it explicitly.
 *
 * @see sanskrit/Builtins.java:61-69 at b066ee08c
 */
export function makeExceptionInit(): Builtin {
  return new Builtin('__init__', (_in, a) => {
    if (a.length === 0 || !(a[0] instanceof PyException)) {
      throw PyOps.err(Types.TYPE_ERROR, "descriptor '__init__' requires an exception object");
    }
    a[0].args = a.slice(1);
    return PyNone.NONE;
  });
}

/**
 * `object.__init__(self)`.
 *
 * @see sanskrit/Builtins.java:71-76 at b066ee08c
 */
export function makeObjectInit(): Builtin {
  return new Builtin('__init__', (_in, a) => {
    if (a.length !== 1) {
      throw PyOps.err(Types.TYPE_ERROR, 'object.__init__() takes exactly one argument (the instance to initialize)');
    }
    return PyNone.NONE;
  });
}
