/**
 * A function defined by the program.
 *
 * @see sanskrit/PyFunction.java:6-21 at b066ee08c
 */
import type { Cell } from './Cell.js';
import type { Code } from './Code.js';

export class PyFunction {
  /**
   * `defaults` and `closure` are shared arrays; each of the three optional
   * parts is `undefined` where Java has `null` (Interp.java:988-1012: a
   * function with no defaults, keyword-only defaults or free variables).
   */
  constructor(
    readonly code: Code,
    readonly globals: Map<string, unknown>,
    readonly defaults: unknown[] | undefined,
    readonly kwdefaults: Map<string, unknown> | undefined,
    readonly closure: Cell[] | undefined,
  ) {}
}
