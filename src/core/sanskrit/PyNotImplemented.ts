/**
 * The value `NotImplemented`: what a comparison method returns to say that it
 * does not know the other operand, so that Python tries the other side.
 *
 * @see sanskrit/PyNotImplemented.java:7-17 at b066ee08c
 */
export class PyNotImplemented {
  /** @see sanskrit/PyNotImplemented.java:8 at b066ee08c */
  static readonly INSTANCE: PyNotImplemented = new PyNotImplemented();

  private constructor() {}

  /** @see sanskrit/PyNotImplemented.java:13-16 at b066ee08c */
  toString(): string {
    return 'NotImplemented';
  }
}
