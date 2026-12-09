/**
 * cms T8: notes are NOTE entities with their links (`state-note-entities.ts`), made on the passes and with the ticks
 * the jar's note commands use.
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { linkNoteText } from '../../helpers/state-model.js';

function parseLines(...lines: string[]): ReturnType<typeof parseState> {
  return parseState({ lines } as unknown as Parameters<typeof parseState>[0]);
}

function parse(...lines: string[]): StateDiagramAST {
  const result = parseLines(...lines);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

describe('state notes as entities (cms T8)', () => {
  // dss T3f: pass ONE B ent0001; pass TWO C ent0002, D ent0003, lnk4; pass THREE GMN5, the note ent0006, its link 7.
  it('creates an attached note on pass THREE, after every link (dss T3f: the note is ent0006)', () => {
    const ast = parse('state B', 'note left of B : k', 'C --> D');
    const note = ast.notes![0]!;

    expect(note.entity?.getUid()).toBe('ent0006');
    expect(note.entity?.getLeafType()).toBe(LeafType.NOTE);
    expect(note.entity?.getName()).toBe('GMN5');
    expect(note.creationIndex).toBe(6);
    expect(ast.states.map((s) => s.entity?.getUid())).toEqual(['ent0001', 'ent0002', 'ent0003']);
  });

  it('links a LEFT note note -> host and a RIGHT note host -> note, both dashed and horizontal', () => {
    const ast = parse('state A', 'note left of A : l', 'note right of A : r');
    const [left, right] = ast.notes![0]!.entity!.getDiagram().getLinks();

    expect([left!.getEntity1().getName(), left!.getEntity2().getName()]).toEqual(['GMN2', 'A']);
    expect([right!.getEntity1().getName(), right!.getEntity2().getName()]).toEqual(['A', 'GMN5']);
  });

  it('holds a note on link on the last link (Link#addNote, CommandFactoryNoteOnLink)', () => {
    const ast = parse('A --> B', 'note on link : on it');

    expect(ast.transitions[0]!.link?.getNote()?.getPosition()).toBe('BOTTOM');
    expect(linkNoteText(ast.transitions[0])).toBe('on it');
  });

  it('makes a free note a NOTE leaf a transition reaches by its alias', () => {
    const ast = parse('note as N', 'free', 'end note', 'A --> N');

    expect(ast.notes![0]!.entity?.getUid()).toBe('ent0001');
    expect(ast.transitions[0]!.link?.getEntity2()).toBe(ast.notes![0]!.entity);
    expect(ast.states.map((s) => s.id)).toEqual(['A']);
  });

  it('refuses a second free note of the same name ("Note already created")', () => {
    expect(parseLines('note "a" as N', 'note "b" as N')).toMatchObject({
      refused: true,
      message: 'Note already created: N',
    });
  });

  it('refuses a note on an unknown state ("Not known")', () => {
    expect(parseLines('state A', 'note right of Z : x')).toMatchObject({ refused: true, message: 'Not known: Z' });
  });
});
