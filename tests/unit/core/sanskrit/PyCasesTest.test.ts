/**
 * Port of `PyCasesTest` (`src/test/java/sanskrit/PyCasesTest.java:95-121` at b066ee08c): every case of every
 * `scripts/cases/*.cases` file, named `<file>:<header line>`, compiles as its header says: `### ok` / `### ok noeol`
 * compile, `### line N` raises a syntax error on line N. The splitter is `tests/helpers/sanskrit-cases.ts`
 * (`PyCasesTest.parse`).
 *
 * Shrink-only ratchet (ppp D10): a case NOT on `cases.ratchet.expected-failures.json` must give its outcome, and a
 * case ON it must still not. Remove an entry in the same commit that makes it pass.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { readAllCases, type CasesCase } from '../../../helpers/sanskrit-cases.js';

const EXPECTED_FAILURES: readonly string[] = JSON.parse(
  readFileSync(new URL('./cases.ratchet.expected-failures.json', import.meta.url), 'utf8'),
) as string[];

/** The cases this ratchet runs today; fewer means a `.cases` file went missing and rows vanished silently. */
const MIN_CASES = 179;
/** The expected-failure list may only shrink: lower this with it, never raise it (ppp D10). */
const MAX_EXPECTED_FAILURES = 0;

/** What `check` (:114-121) would assert, as the first disagreement or `undefined`. */
function disagreement(c: CasesCase): string | undefined {
  try {
    Interp.compile(c.source, 'case.py');
  } catch (e) {
    if (!(e instanceof PySyntaxError)) return `raised ${String(e)} instead of a PySyntaxError`;
    if (c.header.startsWith('ok')) return `refused an ok case: ${e.message}`;
    const expected = Number.parseInt(c.header.slice('line '.length).trim(), 10);
    return expected === e.line ? undefined : `line ${e.line}, expected ${expected}: ${e.message}`;
  }
  return c.header.startsWith('ok') ? undefined : 'compiled a case that must fail';
}

const all = readAllCases().flatMap(({ file, cases }) =>
  cases.map((c) => [`${file}:${c.headerLine}`, c] as [string, CasesCase]),
);

describe('PyCasesTest.casesGiveTheExpectedOutcome', () => {
  it('runs every case it ran when it was written', () => {
    expect(all.length).toBeGreaterThanOrEqual(MIN_CASES);
  });

  it('the expected-failure list has not grown past its ceiling', () => {
    expect(EXPECTED_FAILURES.length).toBeLessThanOrEqual(MAX_EXPECTED_FAILURES);
  });

  it('the expected-failure list is sorted and names only existing cases', () => {
    const names = new Set(all.map(([n]) => n));
    expect(EXPECTED_FAILURES.filter((n) => !names.has(n))).toEqual([]);
    expect([...EXPECTED_FAILURES].sort()).toEqual(EXPECTED_FAILURES);
  });

  it.each(all)('%s', (name, c) => {
    const problem = disagreement(c);
    if (EXPECTED_FAILURES.includes(name)) {
      expect(problem, `${name} now passes: remove it from the expected-failure list`).toBeDefined();
    } else {
      expect(problem, c.source).toBeUndefined();
    }
  });
});
