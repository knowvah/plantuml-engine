/**
 * The value `None`. A singleton: compare with `===` against {@link PyNone.NONE}.
 *
 * @see sanskrit/PyNone.java:4-14 at b066ee08c
 */
export class PyNone {
  /** @see sanskrit/PyNone.java:5 at b066ee08c */
  static readonly NONE: PyNone = new PyNone();

  private constructor() {}

  /** @see sanskrit/PyNone.java:10-13 at b066ee08c */
  toString(): string {
    return 'None';
  }
}
