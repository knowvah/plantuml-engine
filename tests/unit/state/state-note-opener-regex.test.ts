/**
 * The multi-line attached-note opener (`state-commands-notes.ts` command 10): one tail for upstream's with- and
 * without-brace forms (`CommandFactoryNoteOnEntity.java:148-150`, `:170-172`), linear on a long blank tail.
 */
import { describe, expect, it } from 'vitest';
import { NOTE_COMMANDS } from '../../../src/diagrams/state/state-commands-notes.js';

/** The opener: the first command, `note <pos> [of <State>] [<<s>>][#c][[u]] [{]`. */
const OPENER = NOTE_COMMANDS[0]!.pattern;
/** Long enough that the former two adjacent `\s*` runs took seconds; linear matching takes about a millisecond. */
const LONG_BLANK_TAIL = 200_000;
/** A generous bound for one linear match under a loaded test run. */
const LINEAR_BUDGET_MS = 1_000;

describe('the multi-line note opener regex', () => {
  it('captures position, target, colour, url and the brace as before', () => {
    const m = OPENER.exec('note left of A #red [[http://x]] {  ');
    expect(m?.slice(1, 6)).toEqual(['left', 'A', '#red', '[[http://x]]', '{']);
  });

  it('leaves the brace group undefined without a brace, trailing blanks or not', () => {
    expect(OPENER.exec('note top of "a b"')?.slice(1, 6)).toEqual(['top', '"a b"', undefined, undefined, undefined]);
    expect(OPENER.exec('note bottom   ')?.[5]).toBeUndefined();
  });

  it('refuses text after the tail', () => {
    expect(OPENER.test('note left of A x')).toBe(false);
    expect(OPENER.test('note left { x')).toBe(false);
  });

  it('answers a long blank tail before a stray character in linear time', () => {
    const line = `note left${' '.repeat(LONG_BLANK_TAIL)}x`;
    const start = performance.now();
    expect(OPENER.test(line)).toBe(false);
    expect(performance.now() - start).toBeLessThan(LINEAR_BUDGET_MS);
  });
});
