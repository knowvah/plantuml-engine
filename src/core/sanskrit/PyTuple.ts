/**
 * An immutable sequence; equality and hash code are structural
 * (`Arrays.equals`/`Arrays.hashCode`, here `java-object.ts`). `items` is a
 * mutable array because `PyStr.wrap` rewrites the elements of a tuple a method
 * has just made (PyStr.java:121-125); nothing else changes it.
 *
 * @see sanskrit/PyTuple.java:6-24 at b066ee08c
 */
import { javaArraysEquals, javaArraysHashCodeOf, type JavaObject } from './java-object.js';

export class PyTuple implements JavaObject {
  /** @see sanskrit/PyTuple.java:7 at b066ee08c */
  static readonly EMPTY: PyTuple = new PyTuple([]);

  constructor(readonly items: unknown[]) {}

  /** @see sanskrit/PyTuple.java:15-18 at b066ee08c */
  equals(o: unknown): boolean {
    return o instanceof PyTuple && javaArraysEquals(this.items, o.items);
  }

  /** @see sanskrit/PyTuple.java:20-23 at b066ee08c */
  hashCode(): number {
    return javaArraysHashCodeOf(this.items);
  }
}
