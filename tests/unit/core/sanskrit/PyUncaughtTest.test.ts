/**
 * Port of `PyUncaughtTest` (`src/test/java/sanskrit/PyUncaughtTest.java:84-142` at b066ee08c): each
 * `uncaught/NAME.py` has a `NAME.err` saying how the run ends (an uncaught Python error, the end of the instruction
 * budget, or no error) and, optionally, a `NAME.out` with what the script printed before it ended.
 *
 * Shrink-only ratchet (ppp D10): a script NOT on `uncaught.ratchet.expected-failures.json` must end as judged, and a
 * script ON it must still not. Remove an entry in the same commit that makes it pass.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ExecutionLimitError } from '../../../../src/core/sanskrit/ExecutionLimitError.js';
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { listScripts, SCRIPTS_DIR } from '../../../helpers/python-fixtures.js';

const EXPECTED_FAILURES: readonly string[] = JSON.parse(
  readFileSync(new URL('./uncaught.ratchet.expected-failures.json', import.meta.url), 'utf8'),
) as string[];

/** The scripts this ratchet runs today; fewer means `uncaught/` went missing and rows vanished silently. */
const MIN_SCRIPTS = 36;
/** The expected-failure list may only shrink: lower this with it, never raise it (ppp D10). */
const MAX_EXPECTED_FAILURES = 0;

/** `FRAME` (:33). */
const FRAME = /line (\d+), in (.*)/g;

/** The content of a `.err` file (`Expect`, :36-72). */
interface Expect {
  maxSteps: number;
  maxDepth: number;
  error: string | undefined;
  line: number | undefined;
  text: string | undefined;
  readonly trace: string[];
}

/**
 * `Expect.parse` (:44-71). `raw.indexOf(':')`, the value is trimmed, but `text` keeps the spaces of the message
 * (it starts two characters after the colon).
 */
export function parseExpect(content: string): Expect & { error: string } {
  const e: Expect = { maxSteps: -1, maxDepth: -1, error: undefined, line: undefined, text: undefined, trace: [] };
  for (const raw of content.replaceAll('\r\n', '\n').split('\n')) {
    const l = raw.trim();
    if (l === '' || l.startsWith('#')) continue;
    const key = l.slice(0, l.indexOf(':'));
    const value = raw.slice(raw.indexOf(':') + 1).trim();
    if (key === 'max-steps') e.maxSteps = Number(value);
    else if (key === 'max-depth') e.maxDepth = Number(value);
    else if (key === 'error') e.error = value;
    else if (key === 'line') e.line = Number(value);
    else if (key === 'text') e.text = raw.slice(raw.indexOf(':') + 2);
    else if (key === 'trace') e.trace.push(value);
    else throw new Error(`unknown key '${key}' in ${content}`);
  }
  if (e.error === undefined) throw new Error(`no 'error:' in ${content}`);
  return e as Expect & { error: string };
}

/** `trace` (:136-142): the frames of the traceback as "line function", the outermost first. */
function trace(e: PyError): string[] {
  return [...e.message.matchAll(FRAME)].map((m) => `${m[1]} ${m[2]}`);
}

interface Outcome {
  readonly actual: string;
  readonly out: string;
  /** What the matching `.err` key says is wrong, when something besides how it ended is. */
  readonly mismatch: string[];
}

/** `check` (:100-133) as a value: how the run ended, what it printed, and the keys of `.err` that disagree. */
function check(source: string, filename: string, expect: Expect & { error: string }): Outcome {
  let out = '';
  const interp = new Interp((s) => {
    out += s;
  });
  if (expect.maxSteps >= 0) interp.setMaxSteps(expect.maxSteps);
  if (expect.maxDepth >= 0) interp.setMaxDepth(expect.maxDepth);
  let actual = 'none';
  const mismatch: string[] = [];
  try {
    interp.run(source, filename);
  } catch (e) {
    if (e instanceof PyError) {
      actual = e.typeName();
      if (expect.error === actual) {
        if (expect.line !== undefined && expect.line !== e.getLine()) mismatch.push(`line ${e.getLine()}`);
        if (expect.text !== undefined && expect.text !== e.text()) mismatch.push(`text ${e.text()}`);
        const frames = trace(e);
        if (expect.trace.length > 0 && expect.trace.join('\n') !== frames.join('\n'))
          mismatch.push(`trace ${frames.join(' | ')}`);
      }
    } else if (e instanceof ExecutionLimitError) {
      actual = 'ExecutionLimitError';
      if (expect.error === actual && expect.text !== undefined && expect.text !== e.message) {
        mismatch.push(`text ${e.message}`);
      }
    } else {
      throw e;
    }
  }
  return { actual, out, mismatch };
}

const scripts = listScripts().filter((s) => s.name.startsWith('uncaught/'));

describe('PyUncaughtTest.scriptsEndAsExpected', () => {
  it('runs every script it ran when it was written', () => {
    expect(scripts.length).toBeGreaterThanOrEqual(MIN_SCRIPTS);
  });

  it('the expected-failure list has not grown past its ceiling', () => {
    expect(EXPECTED_FAILURES.length).toBeLessThanOrEqual(MAX_EXPECTED_FAILURES);
  });

  it('the expected-failure list is sorted and names only existing scripts', () => {
    const names = new Set(scripts.map((s) => s.name.slice('uncaught/'.length)));
    expect(EXPECTED_FAILURES.filter((n) => !names.has(n))).toEqual([]);
    expect([...EXPECTED_FAILURES].sort()).toEqual(EXPECTED_FAILURES);
  });

  it.each(scripts.map((s) => [s.name.slice('uncaught/'.length), s] as const))('%s', (name, script) => {
    const errFile = `${SCRIPTS_DIR}/${script.name.replace(/\.py$/, '.err')}`;
    const expect_ = parseExpect(readFileSync(errFile, 'utf8'));
    let outcome: Outcome | undefined;
    let crash: unknown;
    try {
      outcome = check(script.source, name, expect_);
    } catch (e) {
      crash = e;
    }
    const printsOk =
      outcome !== undefined &&
      (existsSync(errFile.replace(/\.err$/, '.out')) ? outcome.out === script.expected : outcome.out.length === 0);
    const passes =
      crash === undefined && outcome?.actual === expect_.error && outcome.mismatch.length === 0 && printsOk;
    if (EXPECTED_FAILURES.includes(name)) {
      expect(passes, `${name} now passes: remove it from the expected-failure list`).toBe(false);
    } else {
      expect(crash).toBeUndefined();
      expect(outcome?.actual, 'how the script ends').toBe(expect_.error);
      expect(outcome?.mismatch).toEqual([]);
      if (script.expected !== undefined) expect(outcome?.out, 'output before the end').toBe(script.expected);
      else expect(outcome?.out, 'the script prints something, and there is no .out').toBe('');
    }
  });
});
