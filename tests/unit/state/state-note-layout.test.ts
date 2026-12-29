/**
 * Unit tests for `state-note-layout.ts`'s pure grouping/rotation logic
 * (mission A4 Phase L iter 9) — the two branches
 * `state-note-attached-dot.test.ts`'s fixture-driven tests don't exercise
 * (no fixture in this corpus's note set uses `left to right direction` or
 * two notes on one side of one host):
 *   - `Position.withRankdir` LR rotation (utils/Position.java:49-66).
 *   - each note is its own DOT node with its own link, on the same side of
 *     the same host too (`CommandFactoryNoteOnEntity.java:328-360`).
 */
import { describe, it, expect } from 'vitest';
import type { StateNote } from '../../../src/diagrams/state/ast.js';
import { buildNoteGraphPartsByScope, sweepOrphanNoteEdges } from '../../../src/diagrams/state/state-note-layout.js';

function note(overrides: Partial<StateNote> & Pick<StateNote, 'id' | 'text' | 'scopeId'>): StateNote {
  return overrides;
}

describe('buildNoteGraphPartsByScope — LR rotation', () => {
  it('rotates right->bottom under left to right direction (minlen stays 1, not 0)', () => {
    const notes: StateNote[] = [note({ id: '__note_0', target: 'X', position: 'right', text: 'hi', scopeId: '' })];
    const parts = buildNoteGraphPartsByScope(notes, 'LR').get('')!;
    expect(parts.candidates).toHaveLength(1);
    // right -> bottom under LR: fromNote=false, minLen=1 (bottom's row, not right's).
    expect(parts.candidates[0]).toMatchObject({ fromNote: false, minLen: 1 });
  });

  it('rotates left->top under left to right direction (fromNote stays true, minlen becomes 1)', () => {
    const notes: StateNote[] = [note({ id: '__note_0', target: 'X', position: 'left', text: 'hi', scopeId: '' })];
    const parts = buildNoteGraphPartsByScope(notes, 'LR').get('')!;
    expect(parts.candidates[0]).toMatchObject({ fromNote: true, minLen: 1 });
  });

  it('TB (default) leaves right/left minlen at 0 — no rotation', () => {
    const notes: StateNote[] = [note({ id: '__note_0', target: 'X', position: 'right', text: 'hi', scopeId: '' })];
    const parts = buildNoteGraphPartsByScope(notes, 'TB').get('')!;
    expect(parts.candidates[0]).toMatchObject({ fromNote: false, minLen: 0 });
  });
});

describe('buildNoteGraphPartsByScope — one node and one link per note', () => {
  it('two notes on the same side of the same host stay two nodes (jar: `CommandFactoryNoteOnEntity.java:328-360`)', () => {
    const notes: StateNote[] = [
      note({ id: '__note_0', target: 'X', position: 'right', text: 'first', scopeId: '' }),
      note({ id: '__note_1', target: 'X', position: 'right', text: 'second', scopeId: '' }),
    ];
    const parts = buildNoteGraphPartsByScope(notes, 'TB').get('')!;
    expect(parts.nodes.map((n) => n.id)).toEqual(['__note_0', '__note_1']);
    expect(parts.candidates.map((c) => c.id)).toEqual(['__noteedge___note_0', '__noteedge___note_1']);
  });

  it('notes in different declaring scopes land in their own scope', () => {
    const notes: StateNote[] = [
      note({ id: '__note_0', target: 'X', position: 'right', text: 'outer', scopeId: '' }),
      note({ id: '__note_1', target: 'X', position: 'right', text: 'inner', scopeId: 'Composite' }),
    ];
    const byScope = buildNoteGraphPartsByScope(notes, 'TB');
    expect(byScope.get('')!.nodes).toHaveLength(1);
    expect(byScope.get('Composite')!.nodes).toHaveLength(1);
  });
});

describe('sweepOrphanNoteEdges — opportunistic per-pass attach', () => {
  it('drops a candidate whose host resolves to a node absent from EVERY pass', () => {
    const notes: StateNote[] = [
      note({ id: '__note_0', target: 'GhostHost', position: 'right', text: 'x', scopeId: '' }),
    ];
    const parts = buildNoteGraphPartsByScope(notes, 'TB').get('')!;
    const acc = { nodes: [{ id: '__note_0' }], edges: [] as { id: string; from: string; to: string }[] };
    const consumed = new Set<(typeof parts.candidates)[number]>();
    sweepOrphanNoteEdges(acc, parts.candidates, consumed, (id) => id);
    expect(acc.edges).toHaveLength(0);
    expect(consumed.size).toBe(0);
  });

  it('a candidate already consumed at an earlier pass is skipped on a later sweep', () => {
    const notes: StateNote[] = [note({ id: '__note_0', target: 'X', position: 'right', text: 'x', scopeId: '' })];
    const parts = buildNoteGraphPartsByScope(notes, 'TB').get('')!;
    const acc = { nodes: [{ id: '__note_0' }, { id: 'X' }], edges: [] as { id: string; from: string; to: string }[] };
    const consumed = new Set<(typeof parts.candidates)[number]>();
    sweepOrphanNoteEdges(acc, parts.candidates, consumed, (id) => id);
    expect(acc.edges).toHaveLength(1);
    // Second sweep (mirrors a later pass sharing the same ctx.consumedNotes)
    // must not add a duplicate edge — the candidate is already consumed.
    sweepOrphanNoteEdges(acc, parts.candidates, consumed, (id) => id);
    expect(acc.edges).toHaveLength(1);
  });
});

describe('state note FontSize from the merged `note` style (smc T4d)', () => {
  // `EntityImageNote.java:188-189` signs `note`; jar oracle `state__casc-control-plain.svg`: note text
  // `font-size="12"`, canvas `width="134"`.
  it('sizes and draws the note at `note { FontSize 12 }`, not the 13pt skin default', async () => {
    const { renderSync } = await import('../../../src/index.js');
    const svg = renderSync(
      '@startuml\n<style>\nnote { FontSize 12 }\n</style>\nstate S\nS --> T\nnote right of S: n\n@enduml\n',
    );
    expect(svg).toContain('fill="#000" font-size="12">n<');
    expect(svg).toContain('width="134px"');
    expect(svg).not.toContain('font-size="13"');
  });
});
