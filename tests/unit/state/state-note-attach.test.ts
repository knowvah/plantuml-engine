/**
 * stdd T5b / ssd T10: a freestanding note becomes its link's opale exactly when core `isOpalisable` says so
 * (`GraphvizImageBuilder.java:132-147`): one visible link, whose other end is not a note.
 */
import { describe, expect, it } from 'vitest';

import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { attachLinkedNotes } from '../../../src/diagrams/state/state-note-attach.js';
import { parseAst } from '../../helpers/parse-ast.js';

function attach(lines: readonly string[]): StateDiagramAST {
  const block: UmlSource = { lines: [...lines], type: 'state' };
  return attachLinkedNotes(parseAst(statePlugin, block));
}

describe('attachLinkedNotes through core isOpalisable', () => {
  it('folds a note`s single link into its attachment, below its source', () => {
    const ast = attach(['note as N', 'hi', 'end note', 'A --> N']);
    expect(ast.notes?.map((n) => [n.id, n.target, n.position])).toEqual([['N', 'A', 'bottom']]);
    expect(ast.transitions).toEqual([]);
  });

  it('leaves a note with two links freestanding, both links kept', () => {
    const ast = attach(['note as N', 'hi', 'end note', 'A --> N', 'B --> N']);
    expect(ast.notes?.map((n) => n.target)).toEqual([undefined]);
    expect(ast.transitions.map((t) => [t.from, t.to])).toEqual([
      ['A', 'N'],
      ['B', 'N'],
    ]);
  });

  it('leaves a note linked only to another note freestanding', () => {
    const ast = attach(['note as N', 'hi', 'end note', 'note as M', 'ho', 'end note', 'N --> M']);
    expect(ast.notes?.map((n) => n.target)).toEqual([undefined, undefined]);
    expect(ast.transitions).toHaveLength(1);
  });
});
