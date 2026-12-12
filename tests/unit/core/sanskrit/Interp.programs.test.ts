/**
 * Whole programs on `Interp` (T12), with the host's `print` and the exception
 * classes as the only builtins (`Builtins.install` is T15). Expected output
 * and step counts come from upstream's `Interp` run on the same sources
 * (`Interp.programs.expected.ts`).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { show } from '../../../helpers/sanskrit-show.js';
import { programInterp, restoreExceptionCtors } from '../../../helpers/sanskrit-programs.js';
import { ExecutionLimitError } from '../../../../src/core/sanskrit/ExecutionLimitError.js';
import type { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { DEPTH_PROGRAM, INTERP_PROGRAMS, LIMIT_PROGRAM, type InterpCase } from './Interp.programs.expected.js';

afterEach(restoreExceptionCtors);

/** An interpreter whose builtins are `print` (into `out`) and the exception classes. */
const programInterpFor = (out: string[]): Interp => programInterp(out, show);

/** What `InterpDriver` prints: the output, then the error or limit that ended the program. */
function outcome(c: InterpCase, setup: (i: Interp) => void = () => {}): { text: string; steps: number } {
  const out: string[] = [];
  const interp = programInterpFor(out);
  setup(interp);
  try {
    interp.run(c.source, c.name);
  } catch (e) {
    if (e instanceof PyError) out.push(`ERR ${e.typeName()}: ${String(e.exc.args[0])}\n`);
    else if (e instanceof ExecutionLimitError) out.push(`LIMIT ${e.message}\n`);
    else throw e;
  }
  return { text: out.join(''), steps: interp.getSteps() };
}

describe('Interp programs (upstream Interp is the oracle)', () => {
  it.each(INTERP_PROGRAMS.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(outcome(c)).toEqual({ text: c.output, steps: c.steps });
  });

  it('stops an endless loop at the step limit (ExecutionLimitError, not catchable)', () => {
    const [c] = LIMIT_PROGRAM;
    expect(outcome(c as InterpCase, (i) => i.setMaxSteps(100))).toEqual({
      text: (c as InterpCase).output,
      steps: (c as InterpCase).steps,
    });
  });

  it('stops a runaway recursion at setMaxDepth, and leaves the depth and the frames empty', () => {
    const [c] = DEPTH_PROGRAM;
    let interp: Interp | undefined;
    expect(
      outcome(c as InterpCase, (i) => {
        i.setMaxDepth(50);
        interp = i;
      }),
    ).toEqual({ text: (c as InterpCase).output, steps: (c as InterpCase).steps });
    expect(interp?.depth).toBe(0);
    expect(interp?.frames).toEqual([]);
    expect(interp?.handled).toEqual([]);
  });
});
