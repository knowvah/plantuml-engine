/**
 * cmde T7: description notes are `NOTE` leaves with core links (`CommandFactoryNoteOnEntity.java`), free notes
 * refuse an existing code (`CommandFactoryNote.java:206-209`), and a note on link reaches `getLastLink()`
 * (`CommandFactoryNoteOnLink.java`). Ticks derived by hand from upstream's creation order.
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import type { ParseRefusal } from '../../../src/core/parse-refusal.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { descriptionAst } from './parse-description-ast.js';
import { linkView, nodeView } from '../../helpers/description-view.js';

function parse(lines: readonly string[]): DescriptionDiagramAST {
  return descriptionAst(parseDescription({ lines, type: 'description' }));
}

function refusal(lines: readonly string[]): ParseRefusal {
  const result = parseRefusalOf(parseDescription({ lines, type: 'description' }));
  if (result === undefined) throw new Error('expected a refusal');
  return result;
}

function node(ast: DescriptionDiagramAST, id: string): DescriptiveNode {
  const found = ast.nodes.find((n) => n.id === id);
  if (found === undefined) throw new Error(`no node ${id}`);
  return found;
}

describe('notes through the diagram', () => {
  it('creates the attached note as a NOTE leaf GMN<n> and one dashed link from its host', () => {
    // A 1, getUniqueSequence("GMN") 2, the note leaf 3, its link 4.
    const ast = parse(['[A]', 'note right of A : n']);
    const note = node(ast, 'GMN2');
    expect([note.entity!.getLeafType(), nodeView(note).creationIndex]).toEqual([LeafType.NOTE, 3]);
    const link = ast.links[0]!;
    expect([linkView(link).creationIndex, link.link!.getEntity1(), link.link!.getEntity2()]).toEqual([
      4,
      node(ast, 'A').entity,
      note.entity,
    ]);
    expect(link.link!.getType().getStyle().toString()).toContain('DASHED');
  });

  it('makes a free note a NOTE leaf the link reaches', () => {
    const ast = parse(['note "x" as N', 'N .. [A]']);
    const n = node(ast, 'N').entity!;
    expect(n.getLeafType()).toBe(LeafType.NOTE);
    expect(ast.links[0]!.link!.getEntity1()).toBe(n);
  });

  it('refuses a note on an unknown host (Not known: X) as the jar does', () => {
    const r = refusal(['component A', 'note left of compo: x']);
    expect([r.line, r.message]).toEqual([1, 'Not known: compo']);
  });

  it('refuses a note on link with no link before it (No link defined)', () => {
    expect(refusal(['component A', 'note on link : x']).message).toBe('No link defined');
  });

  it('puts a note on link on the last link that does not touch a note, as getLastLink does', () => {
    const ast = parse(['component A', 'component B', 'A --> B', 'note right of A : n', 'note on link : x']);
    expect(ast.links.map((l) => linkView(l).linkNote)).toEqual(['x', undefined]);
    expect(ast.links[0]!.link!.getNote()?.getDisplay().asList().map(String)).toEqual(['x']);
  });
});
