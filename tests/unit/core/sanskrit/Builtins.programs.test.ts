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

/**
 * Some cases run up to a limit on purpose: `str-method-memory-limits` appends to a list until `PyOps.MAX_LIST`
 * (1 << 24), 16.8 million interpreted iterations: 11.5 s without coverage on an aarch64 Mac. The CI shards run under V8
 * coverage, where it took 57.2 s and then over 60 s (PR #346); the limit leaves four times that.
 */
const CASE_TIMEOUT_MS = 240_000;

describe('programs against the upstream interpreter', () => {
  it.each(BUILTIN_CASES.map((c) => [c.name, c] as const))(
    '%s',
    (_name, c) => {
      expect(runLikeJava(c.source)).toBe(c.expected);
    },
    CASE_TIMEOUT_MS,
  );
});
