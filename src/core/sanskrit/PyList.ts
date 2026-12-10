/**
 * A Python list. Not hashable; equality is `PyOps.eq`, not `equals`.
 *
 * @see sanskrit/PyList.java:6-22 at b066ee08c
 */
export class PyList {
  /**
   * The `ArrayList` of the elements. The constructor shares the array it is
   * given (Java's `PyList(ArrayList)`, PyList.java:13-15); no argument is the
   * empty list (:9-11); {@link PyList.copyOf} is `PyList(Object[])`.
   */
  readonly items: unknown[];

  constructor(items: unknown[] = []) {
    this.items = items;
  }

  /** `PyList(Object[] a)`: a list holding a copy of `a`. @see sanskrit/PyList.java:17-21 at b066ee08c */
  static copyOf(a: readonly unknown[]): PyList {
    return new PyList(a.slice());
  }
}
