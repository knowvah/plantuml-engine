/**
 * The `run` helper the upstream `sanskrit` suites repeat in each class (`PyUnitTest.java:14-18`,
 * `PyLimitsTest.java:17-21`, ...): a fresh `Interp` whose output is collected, then the source run on it.
 */
import { Interp } from '../../src/core/sanskrit/Interp.js';

/** An interpreter that collects what the program prints; `text()` reads it back. */
export function collecting(): { readonly interp: Interp; readonly text: () => string } {
  let out = '';
  const interp = new Interp((s) => {
    out += s;
  });
  return { interp, text: () => out };
}

/** `new Interp(out::append).run(source, name)`: what the program printed. */
export function run(source: string, name = 'unit.py'): string {
  const { interp, text } = collecting();
  interp.run(source, name);
  return text();
}

/** An interpreter that discards its output (`new Interp(s -> {})`). */
export function silent(): Interp {
  return new Interp(() => undefined);
}

/** Java's `repeat` helper of PyLimitsTest/PyReviewLimitsTest. */
export const repeat = (s: string, n: number): string => s.repeat(n);

/** The error `code` throws; fails the test when it throws nothing. */
export function thrown(code: () => unknown): unknown {
  try {
    code();
  } catch (e) {
    return e;
  }
  throw new Error('expected the code to throw');
}
