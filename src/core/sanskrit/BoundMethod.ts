/**
 * A method bound to its object: either a method of a builtin value, e.g.
 * `[].append`, or a function of a class reached through an instance.
 *
 * @see sanskrit/BoundMethod.java:7-29 at b066ee08c
 */
import { Builtin } from './Builtin.js';
import type { PyFunction } from './PyFunction.js';

export class BoundMethod {
  /** The builtin method, or `undefined` for a method of a class. */
  readonly method: Builtin | undefined;
  /** The function of a class, or `undefined` for a builtin method. */
  readonly function: PyFunction | undefined;

  /**
   * Java's two constructors `(Object, Builtin)` and `(Object, PyFunction)`
   * (BoundMethod.java:14-24), told apart by `instanceof Builtin`.
   */
  constructor(
    readonly self: unknown,
    target: Builtin | PyFunction,
  ) {
    if (target instanceof Builtin) {
      this.method = target;
      this.function = undefined;
    } else {
      this.method = undefined;
      this.function = target;
    }
  }

  /** @see sanskrit/BoundMethod.java:26-28 at b066ee08c */
  name(): string {
    // Exactly one of the two is set (constructor), so `method` is defined when `function` is not.
    return this.function !== undefined ? this.function.code.name : (this.method as Builtin).name;
  }
}
