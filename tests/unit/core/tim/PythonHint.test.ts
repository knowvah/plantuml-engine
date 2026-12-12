/**
 * `PythonHint.hint` (PythonHint.java:55-72 at b066ee08c): the cases of `python-runner.expected.json`
 * whose group is `hint`, with the jar's answer for each line.
 */
import { describe, expect, it } from 'vitest';
import { HINT, hint } from '../../../../src/core/tim/PythonHint.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { rowsOf } from './python-expected.js';

describe('PythonHint.hint', () => {
  it.each(rowsOf('hint'))('$name', (row) => {
    const answer = row.expected.steps[0] as { ok: string | null };
    expect(hint(new StringLocated(row.steps[0]!.fields[0]!, undefined))).toBe(answer.ok ?? undefined);
  });

  it('the hint text is the jar one', () => {
    expect(HINT).toBe(" (looks like Python, is the ':' missing?)");
    expect(hint(new StringLocated('!if x', undefined))).toBe(" (looks like Python, is the ':' missing?)");
  });
});
