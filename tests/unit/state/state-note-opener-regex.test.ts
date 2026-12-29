/**
 * The multi-line attached-note opener of the state factory (`CommandFactoryNoteOnEntity.java:128-172`): one tail for
 * the with- and without-brace forms, linear on a long blank tail.
 */
import { describe, expect, it } from 'vitest';

import { parseState } from '../../../src/diagrams/state/parser.js';
import { StateDiagramFactory } from '../../../src/diagrams/state/StateDiagramFactory.js';
import { StringLocated } from '../../../src/core/tim/StringLocated.js';
import { noteBackColor } from '../../helpers/state-view.js';

/** Long enough that a quadratic match takes seconds; linear matching takes about a millisecond. */
const LONG_BLANK_TAIL = 200_000;
/** A generous bound for one linear match under a loaded test run. */
const LINEAR_BUDGET_MS = 1_000;

const NOTE_ON_ENTITY = new StateDiagramFactory()
  .getCommands()
  .filter((c) => c.name === 'CommandFactoryNoteOnEntity' || c.name === 'CommandFactoryNote');

function claimed(...lines: string[]): boolean {
  const lineAt = (i: number) => new StringLocated(lines[i]!, undefined);
  return NOTE_ON_ENTITY.some((c) => c.claim({ lines, index: 0, lineAt }) !== undefined);
}

function noteOf(opener: string, closer: string): object {
  const ast = parseState({ type: 'state', lines: ['state A', 'state "a b"', opener, 'x', closer] });
  if ('refused' in ast) throw new Error(ast.message);
  const { target, position, link } = ast.notes![0]!;
  return { target, position, color: noteBackColor(ast.notes![0]), link };
}

describe('the multi-line note opener', () => {
  it('reads position, target, colour, url and the brace', () => {
    expect(noteOf('note left of A #red [[http://x]] {  ', '}')).toEqual({
      target: 'A',
      position: 'left',
      color: '#FF0000',
      link: { url: 'http://x', tooltip: 'http://x' },
    });
  });

  it('needs no brace, trailing blanks or not', () => {
    const plain = { color: undefined, link: undefined, target: 'a b' };
    expect(noteOf('note top of "a b"', 'end note')).toEqual({ ...plain, position: 'top' });
    expect(noteOf('note bottom   ', 'end note')).toEqual({ ...plain, position: 'bottom' });
  });

  it('refuses text after the tail', () => {
    expect(claimed('note left of A', 'x', 'end note')).toBe(true);
    expect(claimed('note left of A x', 'x', 'end note')).toBe(false);
    expect(claimed('note left { x', 'x', '}')).toBe(false);
  });

  it('answers a long blank tail before a stray character in linear time', () => {
    const line = `note left${' '.repeat(LONG_BLANK_TAIL)}x`;
    const start = performance.now();
    expect(claimed(line, 'x', 'end note')).toBe(false);
    expect(performance.now() - start).toBeLessThan(LINEAR_BUDGET_MS);
  });
});
