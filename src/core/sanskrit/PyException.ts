/**
 * An exception instance, as seen by the program.
 *
 * @see sanskrit/PyException.java:7-29 at b066ee08c
 */
import type { PyError } from './PyError.js';
import type { PyType } from './PyType.js';

export class PyException {
  /** Set again by `BaseException.__init__`, which a class may call explicitly. */
  args: unknown[];
  /**
   * Attributes set by the program, e.g. `self.code = 3` in an `__init__`;
   * created on first use by {@link PyException.getAttrs}. Java's `attrs`
   * field and `attrs()` method share a name; TS cannot, so the method is
   * `getAttrs`.
   */
  attrs: Map<string, unknown> | undefined;
  /**
   * The error that carried this exception to the handler that caught it, with
   * the frames it went through: the traceback of the exception, which a raise
   * of the same exception continues. `undefined` until caught.
   */
  traceback: PyError | undefined;

  constructor(
    readonly type: PyType,
    args: unknown[],
  ) {
    this.args = args;
  }

  /** Java `attrs()`: the attribute map, created on first use. @see sanskrit/PyException.java:24-28 at b066ee08c */
  getAttrs(): Map<string, unknown> {
    this.attrs ??= new Map<string, unknown>();
    return this.attrs;
  }
}
