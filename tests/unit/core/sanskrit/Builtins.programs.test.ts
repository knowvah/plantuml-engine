/**
 * Whole programs on `Interp` against the output of the upstream interpreter
 * (Builtins.expected.ts, made by `tests/fixtures/python/make-builtin-cases.mjs`
 * from builtin-programs.txt): the methods of `str`, `list`, `tuple` and `dict`
 * (T14) and the builtin functions and types (T15), with the error message of
 * every refusal.
 */
import { describe, expect, it } from 'vitest';
import type { Clock } from '../../../../src/core/clock.js';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { BUILTIN_CASES } from './Builtins.expected.js';

/**
 * The clock of every program, 2026-09-15T00:00:00.123Z: the same instant make-builtin-cases.mjs gives the upstream
 * interpreter (`FIXED_CLOCK_MS` there), for the programs of `time` and `datetime` that read it.
 */
const FIXED_CLOCK: Clock = { nowMillis: () => 1_789_430_400_123, zone: 'UTC' };

/** What `tests/fixtures/python/java-driver/Run.java` prints: the output, then the error that ended the program. */
function runLikeJava(source: string): string {
  let out = '';
  try {
    new Interp((text) => {
      out += text;
    }, FIXED_CLOCK).run(source, 't.py');
  } catch (e) {
    if (e instanceof PyError) out += `PYERR ${e.message}\n`;
    else if (e instanceof PySyntaxError) out += `SYNERR ${e.message}\n`;
    else throw e;
  }
  return out;
}

/** Some cases allocate up to the memory limit on purpose (20 million items): about 5 s here. */
const CASE_TIMEOUT_MS = 60_000;

describe('programs against the upstream interpreter', () => {
  it.each(BUILTIN_CASES.map((c) => [c.name, c] as const))(
    '%s',
    (_name, c) => {
      expect(runLikeJava(c.source)).toBe(c.expected);
    },
    CASE_TIMEOUT_MS,
  );
});
