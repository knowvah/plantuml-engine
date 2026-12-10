/**
 * Upstream's interpreter scripts, run as `PyScriptsTest.scriptsMatchCPython` does
 * (`PyScriptsTest.java:47-70` at b066ee08c): every `.py` outside `deviations/` and `uncaught/`;
 * one with a `.out` must print exactly it, any other must finish without a Python exception.
 *
 * Shrink-only ratchet (ppp D10): a script NOT on `scripts.ratchet.expected-failures.json`
 * must pass, and a script ON it must still fail, so the list is always exact. Remove an entry
 * in the same commit that makes it pass.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Clock } from '../../../../src/core/clock.js';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { listScripts } from '../../../helpers/python-fixtures.js';

const EXPECTED_FAILURES: readonly string[] = JSON.parse(
  readFileSync(new URL('./scripts.ratchet.expected-failures.json', import.meta.url), 'utf8'),
) as string[];

/** The scripts this ratchet runs today; fewer means a fixture directory went missing and rows vanished silently. */
const MIN_SCRIPTS = 124;
/** The expected-failure list may only shrink: lower this with it, never raise it (ppp D10). */
const MAX_EXPECTED_FAILURES = 0;

/**
 * Upstream reads `System.currentTimeMillis()`, and scripts test `now().year > 2000`; the port's default clock is
 * instant 0 (D6), so the ratchet gives the interpreter a fixed clock in 2026 (2026-09-15T00:00:00Z).
 */
const RATCHET_CLOCK: Clock = { nowMillis: () => 1_789_430_400_000, zone: 'UTC' };

/**
 * `PyScriptsTest.run` (PyScriptsTest.java:36-40): what the script prints.
 */
function run(source: string, name: string): string {
  let out = '';
  new Interp((text) => {
    out += text;
  }, RATCHET_CLOCK).run(source, name);
  return out;
}

/** The script's outcome: its output, or the error it raised. */
function outcome(source: string, name: string): { output?: string; error?: unknown } {
  try {
    return { output: run(source, name) };
  } catch (error) {
    return { error };
  }
}

const scripts = listScripts().filter((s) => !s.name.includes('deviations') && !s.name.includes('uncaught'));

describe('python scripts ratchet (PyScriptsTest.scriptsMatchCPython)', () => {
  it('runs every script it ran when it was written', () => {
    expect(scripts.length).toBeGreaterThanOrEqual(MIN_SCRIPTS);
  });

  it('the expected-failure list has not grown past its ceiling', () => {
    expect(EXPECTED_FAILURES.length).toBeLessThanOrEqual(MAX_EXPECTED_FAILURES);
  });

  it('the expected-failure list is sorted and names only existing scripts', () => {
    const names = new Set(scripts.map((s) => s.name));
    expect(EXPECTED_FAILURES.filter((n) => !names.has(n))).toEqual([]);
    expect([...EXPECTED_FAILURES].sort()).toEqual(EXPECTED_FAILURES);
  });

  it.each(scripts.map((s) => [s.name, s] as const))('%s', (name, script) => {
    const { output, error } = outcome(script.source, name);
    const passes = error === undefined && (script.expected === undefined || output === script.expected);
    if (EXPECTED_FAILURES.includes(name)) {
      expect(passes, `${name} now passes: remove it from the expected-failure list`).toBe(false);
    } else {
      expect(error).toBeUndefined();
      if (script.expected !== undefined) expect(output).toBe(script.expected);
      // Upstream checks nothing more on a script without `.out` (PyScriptsTest.java:64-66); finishing means
      // something only because every such script checks itself with `assert`, so require one.
      else expect(script.source, `${name} has no .out and no assert: it would pass vacuously`).toMatch(/\bassert\b/);
    }
  });
});
