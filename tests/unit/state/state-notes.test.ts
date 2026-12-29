/**
 * Feature family: notes-on-state — attached (single-line and multi-line,
 * with/without the `{`/`}` bracket form), freestanding, and `note on link`.
 * T2 gap: the pre-existing parser swallowed every `note` line via the
 * generic ignore rule; this is a from-scratch port of
 * CommandFactoryNoteOnEntity / CommandFactoryNote / CommandFactoryNoteOnLink
 * for the state engine.
 */
import { describe, it, expect } from 'vitest';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { parseAst } from '../../helpers/parse-ast.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import type { ParseRefusal } from '../../../src/core/parse-refusal.js';
import { linkNoteText, linkNotePositionOf } from '../../helpers/state-model.js';
import { noteBackColor, noteText } from '../../helpers/state-view.js';

function parse(source: string): StateDiagramAST {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'state' };
  return parseAst(statePlugin, block);
}

function toBlock(source: string): UmlSource {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  return { lines, type: 'state' };
}

// ---------------------------------------------------------------------------
// Single-line attached notes
// ---------------------------------------------------------------------------

describe('single-line attached note', () => {
  it('note left of A : text attaches to A with position=left', () => {
    const ast = parse('A --> B\nnote left of A : a note');
    expect(ast.notes).toHaveLength(1);
    expect(ast.notes?.[0]).toMatchObject({ target: 'A', position: 'left' });
    expect(noteText(ast.notes?.[0])).toBe('a note');
  });

  it('note with no "of <State>" falls back to lastEntity', () => {
    // Pass THREE replays declarations only (`CucaDiagram.java:160-166`), so a
    // state only a link made is not `lastEntity`: `B` needs a declaration.
    const ast = parse('state B\nnote right : trailing note');
    expect(ast.notes?.[0]).toMatchObject({ target: 'B', position: 'right' });
  });

  it('a bare note with no lastEntity refuses "Nothing to note to" (T9b, was a silent drop)', () => {
    // Upstream's shared `CommandFactoryNoteOnEntity#executeInternal`
    // (`command/note/CommandFactoryNoteOnEntity.java:293-303`) returns an
    // EXECUTION-error refusal here, not a silently-empty diagram — see
    // `unknown-bucket-routing-repair-t9b.test.ts` for the full mechanism.
    const result = parseState(toBlock('note top : orphan note'));
    expect((result as ParseRefusal).refused).toBe(true);
    expect((result as ParseRefusal).kind).toBe('execution');
    expect((result as ParseRefusal).message).toBe('Nothing to note to');
  });

  it('explicit "of <State>" targets the named state, not the last one', () => {
    const ast = parse('A --> B\nnote left of A : text');
    expect(ast.notes?.[0]?.target).toBe('A');
  });

  it('quoted note target', () => {
    const ast = parse('state "My State" as MS\nnote bottom of MS : quoted target note');
    expect(ast.notes?.[0]?.target).toBe('MS');
  });
});

// ---------------------------------------------------------------------------
// Multi-line attached notes (end note / bracket forms)
// ---------------------------------------------------------------------------

describe('multi-line attached note', () => {
  it('note <pos> of <State> ... end note accumulates lines with newlines', () => {
    const ast = parse(`
      A --> B
      note right of B
        line one
        line two
      end note
    `);
    expect(ast.notes?.[0]).toMatchObject({ target: 'B', position: 'right' });
    expect(noteText(ast.notes?.[0])).toBe('line one\nline two');
  });

  it('note <pos> of <State> { ... } bracket form closes with a bare }', () => {
    const ast = parse(`
      A --> B
      note left of A {
        bracketed note
      }
    `);
    expect(ast.notes?.[0]).toMatchObject({ target: 'A' });
    expect(noteText(ast.notes?.[0])).toBe('bracketed note');
  });

  it('a } inside a bracket-note block does not close an enclosing composite', () => {
    const ast = parse(`
      state Outer {
        A --> B
        note left of A {
          inner note
        }
      }
    `);
    const outer = ast.states.find((s) => s.id === 'Outer');
    expect(outer?.children.map((c) => c.id)).toEqual(['A', 'B']);
    expect(noteText(ast.notes?.[0])).toBe('inner note');
  });
});

// ---------------------------------------------------------------------------
// Freestanding notes
// ---------------------------------------------------------------------------

describe('freestanding notes', () => {
  it('note "text" as N1 creates an unattached note immediately', () => {
    const ast = parse('note "hi there" as N1');
    // cms T8: the record also carries its NOTE leaf (`StateNote.entity`).
    const { entity, ...note } = ast.notes![0]!;
    expect(note).toEqual({ id: 'N1', scopeId: '', creationIndex: 1 });
    expect(noteText(ast.notes![0])).toBe('hi there');
    expect(entity?.getUid()).toBe('ent0001');
  });

  it('note as N1 ... end note accumulates multi-line text', () => {
    const ast = parse(`
      note as N2
        multi
        line
      end note
    `);
    expect(ast.notes?.[0]).toMatchObject({ id: 'N2' });
    expect(noteText(ast.notes?.[0])).toBe('multi\nline');
  });

  it('a freestanding note has no target/position fields', () => {
    const ast = parse('note "hi" as N1');
    expect(ast.notes?.[0]?.target).toBeUndefined();
    expect(ast.notes?.[0]?.position).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// `#color` override (mission G4 S12: NOTE_COLOR was previously non-capturing
// -- the color token was matched and discarded by every note-opener rule)
// ---------------------------------------------------------------------------

describe('note #color override', () => {
  it('single-line attached note captures a solid #color override', () => {
    const ast = parse('A --> B\nnote left of A #red : a note');
    expect(ast.notes?.[0]).toMatchObject({ target: 'A' });
    expect(noteText(ast.notes?.[0])).toBe('a note');
    expect(noteBackColor(ast.notes?.[0])).toBe('#FF0000');
  });

  it('multi-line attached note (end note form) captures #color', () => {
    const ast = parse(`
      A --> B
      note right of B #FF0000
        text
      end note
    `);
    expect(ast.notes?.[0]).toMatchObject({ target: 'B' });
    expect(noteBackColor(ast.notes?.[0])).toBe('#FF0000');
  });

  it('multi-line attached note (bracket form) captures #color', () => {
    const ast = parse(`
      A --> B
      note left of A #blue {
        bracketed
      }
    `);
    expect(ast.notes?.[0]).toMatchObject({ target: 'A' });
    expect(noteBackColor(ast.notes?.[0])).toBe('#0000FF');
  });

  it('multi-line freestanding note (note as X) captures #color', () => {
    const ast = parse(`
      note as N1 #FFF
        text
      end note
    `);
    expect(ast.notes?.[0]).toMatchObject({ id: 'N1' });
    expect(noteBackColor(ast.notes?.[0])).toBe('#FFFFFF');
  });

  it('single-line freestanding note (note "text" as X) captures #color', () => {
    const ast = parse('note "hi" as N1 #yellow');
    expect(ast.notes?.[0]?.id).toBe('N1');
    expect(noteBackColor(ast.notes?.[0])).toBe('#FFFF00');
  });

  it('a note with no #color override has no color field', () => {
    const ast = parse('note "hi" as N1');
    expect(noteBackColor(ast.notes?.[0])).toBeUndefined();
  });

  it('a #color override still parses correctly alongside a trailing <<stereotype>>', () => {
    const ast = parse('note "hi" as N1 <<important>> #red');
    expect(ast.notes?.[0]).toMatchObject({ id: 'N1' });
    expect(noteBackColor(ast.notes?.[0])).toBe('#FF0000');
  });
});

// ---------------------------------------------------------------------------
// note on link
// ---------------------------------------------------------------------------

describe('note on link', () => {
  it('note on link : text attaches to the last-parsed transition', () => {
    const ast = parse('A --> B\nnote on link : the link note');
    expect(linkNoteText(ast.transitions.find((t) => t.from === 'A' && t.to === 'B'))).toBe('the link note');
  });

  it('note on link scoped inside a composite attaches to the inner transition', () => {
    const ast = parse(`
      state S {
        A --> B
        note on link : inner link note
      }
    `);
    const s = ast.states.find((st) => st.id === 'S');
    expect(linkNoteText(s?.transitions[0])).toBe('inner link note');
  });

  it('note on link with no prior transition is "No link defined" (CommandFactoryNoteOnLink, jar-checked)', () => {
    expect(
      parseState({ lines: ['state A', 'note on link : orphan'] } as unknown as Parameters<typeof parseState>[0]),
    ).toMatchObject({
      refused: true,
      message: 'No link defined',
    });
  });

  it('note on link : text with no explicit position defaults to bottom', () => {
    const ast = parse('A --> B\nnote on link : bottom by default');
    expect(linkNotePositionOf(ast.transitions[0])).toBe('bottom');
  });

  it('note right on link : text captures the explicit position', () => {
    const ast = parse('A --> B\nnote right on link : right side');
    expect(linkNoteText(ast.transitions[0])).toBe('right side');
    expect(linkNotePositionOf(ast.transitions[0])).toBe('right');
  });

  it('multi-line note on link ... end note accumulates text (fotigo-style)', () => {
    const ast = parse(`
      a --> b
      note on link
      Should be red
      end note
    `);
    expect(linkNoteText(ast.transitions[0])).toBe('Should be red');
    expect(linkNotePositionOf(ast.transitions[0])).toBe('bottom');
  });

  it('multi-line note right on link ... end note captures position (tumaba-style)', () => {
    const ast = parse(`
      State1 --> State2
      note right on link
      hi1
      end note
    `);
    expect(linkNoteText(ast.transitions[0])).toBe('hi1');
    expect(linkNotePositionOf(ast.transitions[0])).toBe('right');
  });

  it('multiple note-on-link blocks attach to their own last-parsed transition', () => {
    const ast = parse(`
      a --> b
      note on link
      Should be red
      end note
      a --> c
      note on link
      Should be blue
      end note
    `);
    expect(ast.transitions).toHaveLength(2);
    expect(linkNoteText(ast.transitions[0])).toBe('Should be red');
    expect(linkNoteText(ast.transitions[1])).toBe('Should be blue');
  });
});

// ---------------------------------------------------------------------------
// Multi-line opener implicit-target fallback
// ---------------------------------------------------------------------------

describe('multi-line note opener with no "of <State>" clause', () => {
  it('falls back to lastEntity, same as the single-line form', () => {
    const ast = parse(`
      state B
      note left
        multi-line, no explicit target
      end note
    `);
    expect(ast.notes?.[0]).toMatchObject({ target: 'B' });
  });
});

// ---------------------------------------------------------------------------
// Quoted target text, and a target-less multi-line note with no fallback
// ---------------------------------------------------------------------------

describe('quoted note target text and unresolvable multi-line notes', () => {
  it('a quoted "of" target strips its surrounding quotes', () => {
    const ast = parse('state "Quoted State" as Q\nnote left of "Q" : text');
    expect(ast.notes?.[0]?.target).toBe('Q');
  });

  it('a multi-line note with no "of" clause and no lastEntity refuses "Nothing to note to" (T9b, was a silent drop)', () => {
    const result = parseState(
      toBlock(`
        note left
          orphan multi-line note
        end note
      `),
    );
    expect((result as ParseRefusal).refused).toBe(true);
    expect((result as ParseRefusal).kind).toBe('execution');
    expect((result as ParseRefusal).message).toBe('Nothing to note to');
  });
});
