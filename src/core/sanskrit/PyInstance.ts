/**
 * An instance of a class defined by the program (not of an exception class:
 * those are `PyException`).
 *
 * @see sanskrit/PyInstance.java:7-15 at b066ee08c
 */
import type { PyType } from './PyType.js';

export class PyInstance {
  /**
   * In insertion order, as CPython's `__dict__`, so that a future `vars()` is
   * the same on every edition (a JS `Map` is a `LinkedHashMap`).
   *
   * @see sanskrit/PyInstance.java:9-10 at b066ee08c
   */
  readonly attrs = new Map<string, unknown>();

  constructor(readonly type: PyType) {}
}
