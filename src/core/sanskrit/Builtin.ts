/**
 * A function implemented in the host.
 *
 * @see sanskrit/Builtin.java:6-99 at b066ee08c
 */
import type { Interp } from './Interp.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import type { PyError } from './PyError.js';
import { Types } from './Types.js';

/**
 * The body of a function written in the host: the interpreter and the
 * positional arguments (Python values). Java `Builtin.Fn`.
 *
 * @see sanskrit/Builtin.java:7-10 at b066ee08c
 */
export type BuiltinFn = (interp: Interp, args: unknown[]) => unknown;

/**
 * A body that also takes keyword arguments (`kw` is `undefined` when there
 * are none). Java `Builtin.KwFn`.
 *
 * @see sanskrit/Builtin.java:12-14 at b066ee08c
 */
export type BuiltinKwFn = (interp: Interp, args: unknown[], kw: Map<string, unknown> | undefined) => unknown;

/**
 * A body that runs only when the call has keyword arguments: `Builtin.callKw` always passes a non-empty map
 * (`callBuiltin`, Interp.java:249-257), so there is no `undefined` case to cast away. Every {@link BuiltinKwFn} is one.
 *
 * @see sanskrit/Builtin.java:12-14 at b066ee08c
 */
export type KwOnlyFn = (interp: Interp, args: unknown[], kw: Map<string, unknown>) => unknown;

export class Builtin {
  /**
   * True for a method of a native class (a class written in the host, such as
   * datetime.date): read through an instance it is bound to it, as the
   * function of a class of the program is, and the instance is its first
   * argument. A builtin function stored in a class is not bound otherwise.
   */
  isMethod = false;

  /** @see sanskrit/Builtin.java:27-35 at b066ee08c */
  constructor(
    readonly name: string,
    readonly fn: BuiltinFn,
    readonly kwFn?: KwOnlyFn,
  ) {}

  /**
   * A method of a native class that takes only positional arguments.
   *
   * @see sanskrit/Builtin.java:37-42 at b066ee08c
   */
  static method(name: string, fn: BuiltinFn): Builtin {
    const b = new Builtin(name, fn);
    b.isMethod = true;
    return b;
  }

  /**
   * A method of a native class that also takes keyword arguments (`kw` is
   * `undefined` when there are none).
   *
   * @see sanskrit/Builtin.java:44-49 at b066ee08c
   */
  static methodKw(name: string, fn: BuiltinKwFn): Builtin {
    const b = new Builtin(name, (interp, a) => fn(interp, a, undefined), fn);
    b.isMethod = true;
    return b;
  }

  /**
   * The result of a call: a String a function gives is a str of the program,
   * a PyStr.
   *
   * @see sanskrit/Builtin.java:51-54 at b066ee08c
   */
  private static result(r: unknown): unknown {
    return typeof r === 'string' ? PyStr.of(r) : r;
  }

  /** @see sanskrit/Builtin.java:56-58 at b066ee08c */
  call(interp: Interp, args: unknown[]): unknown {
    return Builtin.result(this.fn(interp, args));
  }

  /** @see sanskrit/Builtin.java:60-64 at b066ee08c */
  callKw(interp: Interp, args: unknown[], kw: Map<string, unknown>): unknown {
    if (this.kwFn === undefined) throw PyOps.err(Types.TYPE_ERROR, `${this.name}() takes no keyword arguments`);
    return Builtin.result(this.kwFn(interp, args, kw));
  }

  /**
   * A function written by the host: the str it is given are Strings, whatever
   * form they have inside the interpreter (a str inside a list or a dict is
   * not converted).
   *
   * @see sanskrit/Builtin.java:66-73 at b066ee08c
   */
  static forHost(body: BuiltinFn): BuiltinFn {
    return (interp, a) => body(interp, PyStr.unwrapArgs(a));
  }

  /**
   * A function written in the host, to be given to Python by the host (a
   * decorator, for instance).
   *
   * @see sanskrit/Builtin.java:75-78 at b066ee08c
   */
  static of(name: string, fn: BuiltinFn): Builtin {
    return new Builtin(name, Builtin.forHost(fn));
  }

  /**
   * The Python value `None`, for a function that returns nothing.
   *
   * @see sanskrit/Builtin.java:80-83 at b066ee08c
   */
  static none(): unknown {
    return PyNone.NONE;
  }

  /**
   * A Python `TypeError`, to be thrown from a {@link BuiltinFn}.
   *
   * @see sanskrit/Builtin.java:85-88 at b066ee08c
   */
  static typeError(message: string): PyError {
    return PyOps.err(Types.TYPE_ERROR, message);
  }

  /**
   * A Python `RuntimeError`, to be thrown from a {@link BuiltinFn}.
   *
   * @see sanskrit/Builtin.java:90-93 at b066ee08c
   */
  static runtimeError(message: string): PyError {
    return PyOps.err(Types.RUNTIME_ERROR, message);
  }

  /**
   * A Python `ValueError`, to be thrown from a {@link BuiltinFn}.
   *
   * @see sanskrit/Builtin.java:95-98 at b066ee08c
   */
  static valueError(message: string): PyError {
    return PyOps.err(Types.VALUE_ERROR, message);
  }
}
