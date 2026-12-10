/**
 * Port-only (decision D2): a Python `float`. Java boxes it as `Double`, which a
 * JS `number` cannot tell from an `int` (`Integer`); here a `number` is always
 * an int and a float is this immutable wrapper. `instanceof Double` reads
 * `x instanceof PyFloat`. Java `Double.equals`/`hashCode` on it are
 * `javaEquals`/`javaHashCode` in `java-object.ts`.
 *
 * The Java sites that box a `Double`: `PyInt.trueDiv` (PyInt.java:97) and `pow`
 * (:105), `PyOps.typeOf` (PyOps.java:28), and the float arithmetic of `PyOps`
 * and `Builtins`.
 *
 * @see sanskrit/PyInt.java:97 at b066ee08c
 */
export class PyFloat {
  constructor(readonly v: number) {}
}
