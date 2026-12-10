/**
 * Whole programs on `Interp` with a host `print` instead of the builtin one: an
 * interpreter whose builtins are the host's `print` (its text function is the
 * test's: `PyOps.str` or a neutral printer), the exception classes (each given
 * a plain constructor here, taken back by `restoreExceptionCtors`) and what a
 * test adds. Call `restoreExceptionCtors` after each test.
 */
import { newInterp } from './sanskrit-fake-interp.js';
import { Builtin } from '../../src/core/sanskrit/Builtin.js';
import type { Interp } from '../../src/core/sanskrit/Interp.js';
import { PyException } from '../../src/core/sanskrit/PyException.js';
import { PyModule } from '../../src/core/sanskrit/PyModule.js';
import { PyNone } from '../../src/core/sanskrit/PyNone.js';
import type { PyType } from '../../src/core/sanskrit/PyType.js';
import { Types } from '../../src/core/sanskrit/Types.js';

/** The exception classes that were given a constructor. */
const given: PyType[] = [];

/** Takes the constructors back from the exception classes. */
export function restoreExceptionCtors(): void {
  for (const t of given.splice(0)) t.ctor = undefined;
}

/**
 * An interpreter whose builtins are `print` (the text of the value `text`
 * gives, into `out`), the exception classes and `host`; the module `m` has
 * the str `x`.
 */
export function programInterp(out: string[], text: (v: unknown) => string, host: Record<string, unknown> = {}): Interp {
  const builtins: Record<string, unknown> = {
    // as Builtins.printTo: the work of the text (Builtins.java:709-710), here written to `out`
    print: new Builtin('print', (interp, a) => {
      const line = `${a.map(text).join(' ')}\n`;
      interp.work(line.length);
      out.push(line);
      return PyNone.NONE;
    }),
    ...host,
  };
  for (const t of Types.ALL) {
    if (!t.exception) continue;
    t.ctor = new Builtin(t.name, (_in, a) => new PyException(t, a));
    given.push(t);
    builtins[t.name] = t;
  }
  const interp = newInterp(() => {}, builtins);
  const m = new PyModule('m');
  m.putString('x', 'mx');
  interp.addModule(m);
  return interp;
}
