/**
 * cmc T4: the note commands' entities through `ClassDiagram`: the `NOTE` leaf on a `GMN` quark, the shared `TIPS`
 * leaf per (host, side), the free note on its alias's quark, and `addNoteOn`'s host resolution.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:308-375
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryTipOnEntity.java:206-232
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNote.java:205-213
 */
import { describe, expect, it } from 'vitest';
import { Rankdir } from '../../../src/core/klimt/geom/Rankdir.js';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { openNamespaceBlock } from '../../../src/diagrams/class/class-group-entities.js';
import {
  addAttachedNote,
  addFreeNote,
  addMemberTip,
  addNoteOn,
  type NoteDecorations,
} from '../../../src/diagrams/class/class-note-entities.js';
import { tickOf } from '../../../src/diagrams/class/class-parse-entities.js';
import { addClassLeaf, newClassState } from '../../helpers/class-model.js';
import { noteView } from '../../helpers/class-view.js';

const PLAIN: NoteDecorations = { implicitTarget: false };

describe('addAttachedNote', () => {
  it('names the first note __note_0, ticks one GMN then the leaf, and links it to the host', () => {
    const state = newClassState();
    const host = addClassLeaf(state, 'A');
    expect(tickOf(host)).toBe(1);
    const id = addAttachedNote(state, host, 'right', 'hello', PLAIN);
    expect(id).toBe('__note_0');
    const record = state.diagram.getNoteRecords()[0]!;
    expect(record.id).toBe('__note_0');
    expect(noteView(record)).toMatchObject({ target: 'A', position: 'right', text: 'hello' });
    const note = record.entity!;
    expect(note.getLeafType()).toBe(LeafType.NOTE);
    // A = 1, the GMN phantom = 2, the note = 3, its link = 4.
    expect(tickOf(note)).toBe(3);
    expect(state.diagram.getLinks()).toHaveLength(1);
    expect(state.diagram.getLinks()[0]!.getUid()).toBe('lnk4');
    expect(state.diagram.noteOf(note)).toBe(record);
  });

  it('numbers the second note __note_1 and keeps bind order', () => {
    const state = newClassState();
    const host = addClassLeaf(state, 'A');
    addAttachedNote(state, host, 'left', 'one', PLAIN);
    expect(addAttachedNote(state, host, 'top', 'two', PLAIN)).toBe('__note_1');
    expect(state.diagram.getNoteRecords().map((n) => [n.id, noteView(n).text, noteView(n).position])).toEqual([
      ['__note_0', 'one', 'left'],
      ['__note_1', 'two', 'top'],
    ]);
  });

  it('puts color and stereotype on the entity and omits the unset ones', () => {
    const state = newClassState();
    const host = addClassLeaf(state, 'A');
    addAttachedNote(state, host, 'right', 't', { implicitTarget: true, color: '#red', stereotype: '<<s>>' });
    addAttachedNote(state, host, 'right', 'u', PLAIN);
    const [decorated, plain] = state.diagram.getNoteRecords();
    expect(noteView(decorated!)).toMatchObject({ color: '#FF0000', stereotype: '<<s>>' });
    expect(Object.keys(plain!).sort()).toEqual(['entity', 'id']);
  });

  it('inside a package: the record carries the namespace and is filed under the group quark', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'p');
    const group = state.diagram.getCurrentGroup();
    const host = addClassLeaf(state, 'A');
    addAttachedNote(state, host, 'right', 't', PLAIN);
    expect(noteView(state.diagram.getNoteRecords()[0])).toMatchObject({ target: 'p.A', namespace: 'p' });
    expect(state.diagram.membersOf(group.getQuark())).toEqual(['__note_0']);
  });

  it('turns the side a quarter under left to right direction', () => {
    const top = newClassState();
    const lr = newClassState();
    lr.diagram.getSkinParam().setRankdir(Rankdir.LEFT_TO_RIGHT);
    addAttachedNote(top, addClassLeaf(top, 'A'), 'top', 't', PLAIN);
    addAttachedNote(lr, addClassLeaf(lr, 'A'), 'top', 't', PLAIN);
    const [tb] = top.diagram.getLinks();
    const [rotated] = lr.diagram.getLinks();
    expect(tb!.getLength()).toBe(2);
    expect(rotated!.getLength()).toBe(1);
  });
});

describe('addMemberTip', () => {
  const tipOf = (host: Entity, port: string) => ({ host, hostRaw: 'A', port }) as const;

  it('the first tip creates the TIPS leaf and its invisible link; the record is bound to the TIPS entity', () => {
    const state = newClassState();
    const host = addClassLeaf(state, 'A');
    const id = addMemberTip(state, tipOf(host, 'm()'), 'right', 'tip one', PLAIN);
    expect(id).toBe('__note_0');
    const record = state.diagram.getNoteRecords()[0]!;
    expect(record.id).toBe('__note_0');
    expect(noteView(record)).toMatchObject({ target: 'A', ports: ['m()'] });
    expect(String(record.entity?.getTips().get('m()')?.getDisplay())).toContain('tip one');
    expect(record.entity?.getLeafType()).toBe(LeafType.TIPS);
    expect(record.tipsEntity).toBeUndefined();
    expect(state.diagram.getLinks()).toHaveLength(1);
    // A = 1, the TIPS leaf = 2, its link = 3 (no GMN phantom: a tip has no note quark).
    expect(tickOf(record.entity!)).toBe(2);
    expect(record.entity?.getQuark().getName()).toBe('A$$$RIGHT');
  });

  it('a second tip on the same side reuses the TIPS leaf, sets tipsEntity and ticks nothing', () => {
    const state = newClassState();
    const host = addClassLeaf(state, 'A');
    addMemberTip(state, tipOf(host, 'm()'), 'right', 'one', PLAIN);
    const tips = state.diagram.getNoteRecords()[0]!.entity!;
    const before = state.diagram.getUniqueSequenceValue();
    const id = addMemberTip(state, tipOf(host, 'n()'), 'right', 'two', PLAIN);
    expect(id).toBe('__note_1');
    const second = state.diagram.getNoteRecords()[1]!;
    expect(second.entity).toBeUndefined();
    expect(second.tipsEntity).toBe(tips);
    expect(noteView(second).ports).toEqual(['m()', 'n()']);
    expect(state.diagram.getUniqueSequenceValue()).toBe(before + 1);
    expect(state.diagram.getLinks()).toHaveLength(1);
  });

  it('a tip on the other side gets its own TIPS leaf and link', () => {
    const state = newClassState();
    const host = addClassLeaf(state, 'A');
    addMemberTip(state, tipOf(host, 'm()'), 'right', 'one', PLAIN);
    addMemberTip(state, tipOf(host, 'm()'), 'left', 'two', PLAIN);
    const [right, left] = state.diagram.getNoteRecords();
    expect(left!.entity).not.toBe(right!.entity);
    expect(left!.entity?.getQuark().getName()).toBe('A$$$LEFT');
    expect(state.diagram.getLinks()).toHaveLength(2);
  });

  it('strips quotes from the port', () => {
    const state = newClassState();
    const host = addClassLeaf(state, 'A');
    addMemberTip(state, tipOf(host, '"m()"'), 'right', 'one', PLAIN);
    expect(noteView(state.diagram.getNoteRecords()[0]!).ports).toEqual(['m()']);
  });
});

describe('addFreeNote', () => {
  it('creates a NOTE leaf on the alias quark with the alias as its id', () => {
    const state = newClassState();
    expect(addFreeNote(state, 'N', 'text', {})).toBe('N');
    const record = state.diagram.getNoteRecords()[0]!;
    expect(record).toEqual({ id: 'N', entity: record.entity });
    expect(noteView(record).text).toBe('text');
    expect(record.entity?.getLeafType()).toBe(LeafType.NOTE);
    expect(tickOf(record.entity!)).toBe(1);
    expect(state.diagram.getLinks()).toEqual([]);
  });

  it('inside package p it is filed under the quark of p and carries the namespace', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'p');
    const group = state.diagram.getCurrentGroup();
    addFreeNote(state, 'N', 't', {});
    expect(state.diagram.getNoteRecords()[0]).toMatchObject({ id: 'p.N' });
    expect(noteView(state.diagram.getNoteRecords()[0])).toMatchObject({ namespace: 'p' });
    expect(state.diagram.membersOf(group.getQuark())).toEqual(['p.N']);
  });

  it('copies color and stereotype', () => {
    const state = newClassState();
    addFreeNote(state, 'N', 't', { color: '#red', stereotype: '<<s>>' });
    expect(noteView(state.diagram.getNoteRecords()[0])).toMatchObject({ color: '#FF0000', stereotype: '<<s>>' });
  });

  it('refuses a duplicate alias with "Note already created: N" and adds no record', () => {
    const state = newClassState();
    addFreeNote(state, 'N', 'one', {});
    expect(addFreeNote(state, 'N', 'two', {})).toBeUndefined();
    expect(state.executionRefusal?.message).toBe('Note already created: N');
    expect(state.diagram.getNoteRecords().map((n) => noteView(n).text)).toEqual(['one']);
  });

  it('refuses an alias that is already a class', () => {
    const state = newClassState();
    addClassLeaf(state, 'A');
    expect(addFreeNote(state, 'A', 't', {})).toBeUndefined();
    expect(state.executionRefusal?.message).toBe('Note already created: A');
  });

  it('throws IllegalStateException on a bad quark name (CommandFactoryNote.java:207)', () => {
    const state = newClassState();
    expect(() => addFreeNote(state, 'a..b', 't', {})).toThrow('IllegalStateException');
    expect(state.executionRefusal).toBeUndefined();
    expect(state.diagram.getNoteRecords()).toEqual([]);
  });
});

describe('addNoteOn', () => {
  it('names the host: a plain target gives an attached note', () => {
    const state = newClassState();
    addClassLeaf(state, 'A');
    addClassLeaf(state, 'B');
    expect(addNoteOn(state, 'A', 'right', 't', PLAIN)).toBe('__note_0');
    const record = state.diagram.getNoteRecords()[0]!;
    expect(noteView(record)).toMatchObject({ target: 'A', position: 'right' });
    expect(record.entity?.getLeafType()).toBe(LeafType.NOTE);
  });

  it('implicitTarget uses getLastEntity(), even when a target is given', () => {
    const state = newClassState();
    addClassLeaf(state, 'A');
    addClassLeaf(state, 'B');
    expect(addNoteOn(state, 'A', 'right', 't', { implicitTarget: true })).toBe('__note_0');
    expect(noteView(state.diagram.getNoteRecords()[0])).toMatchObject({ target: 'B' });
  });

  it('an undefined target also uses the last entity', () => {
    const state = newClassState();
    addClassLeaf(state, 'A');
    addNoteOn(state, undefined, 'left', 't', PLAIN);
    expect(noteView(state.diagram.getNoteRecords()[0])).toMatchObject({ target: 'A', position: 'left' });
  });

  it('returns undefined with no last entity and adds nothing', () => {
    const state = newClassState();
    expect(addNoteOn(state, undefined, 'right', 't', PLAIN)).toBeUndefined();
    expect(state.diagram.getNoteRecords()).toEqual([]);
  });

  it('returns undefined for an unknown host without creating a record', () => {
    const state = newClassState();
    addClassLeaf(state, 'A');
    expect(addNoteOn(state, 'Nope', 'right', 't', PLAIN)).toBeUndefined();
    expect(state.diagram.getNoteRecords()).toEqual([]);
  });

  it('a Host::member target becomes a tip on the host', () => {
    const state = newClassState();
    addClassLeaf(state, 'A');
    expect(addNoteOn(state, 'A::m()', 'right', 't', PLAIN)).toBe('__note_0');
    expect(noteView(state.diagram.getNoteRecords()[0])).toMatchObject({ target: 'A', ports: ['m()'] });
    expect(state.diagram.getNoteRecords()[0]!.entity?.getLeafType()).toBe(LeafType.TIPS);
  });
});
