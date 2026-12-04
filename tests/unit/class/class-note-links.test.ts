/**
 * cmc T7: notes and tips build their core links as the note commands do, notes on links and `constraint on links`
 * act on the diagram's core links, and `ClassDiagram#checkFinalError` runs on the model before the projection.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:339-375
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryTipOnEntity.java:212-238
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnLink.java:194-221
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandConstraintOnLinks.java:92-100
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/ClassDiagram.java:73-89
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import type { Link } from '../../../src/core/abel/Link.js';
import { Position } from '../../../src/core/abel/Position.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import { parseClass as parseClassRaw } from '../../../src/diagrams/class/parser.js';
import { parseClass } from './parse-helper.js';

function parse(...lines: string[]): ClassDiagramAST {
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

function refusalOf(...lines: string[]): string | undefined {
  return parseRefusalOf(parseClassRaw({ lines, type: 'class', linePositions: lines.map((_, i) => i) }))?.message;
}

function leaf(ast: ClassDiagramAST, id: string): Entity {
  const entity = ast.classifiers.find((c) => c.id === id)?.entity;
  if (entity === undefined) throw new Error(`no entity ${id}`);
  return entity;
}

function linksOf(ast: ClassDiagramAST, id: string): readonly Link[] {
  return leaf(ast, id).getDiagram().getLinks();
}

const ends = (link: Link): string => `${link.getEntity1().getName()}->${link.getEntity2().getName()}`;

describe('attached notes: the dashed link through addLink', () => {
  it.each([
    ['right', 'A->', 1, true],
    ['left', '->A', 1, true],
    ['bottom', 'A->', 2, false],
    ['top', '->A', 2, false],
  ])('note %s of A: direction %s, length %i, horizontal solitary %s', (side, direction, length, solitary) => {
    const ast = parse('class A', `note ${side} of A : text`);
    const links = linksOf(ast, 'A');
    expect(links).toHaveLength(1);
    const link = links[0]!;
    const note = ast.notes[0]!.entity!;
    expect(note.getLeafType()).toBe(LeafType.NOTE);
    expect(ends(link)).toBe(direction.startsWith('A') ? `A->${note.getName()}` : `${note.getName()}->A`);
    expect(link.getLength()).toBe(length);
    expect(link.isHorizontalSolitary()).toBe(solitary);
    // A = 1, the GMN phantom = 2, the note = 3, its link = 4 (`fezugi-39-fujo327`).
    expect(ast.notes[0]!.creationIndex).toBe(3);
    expect(link.getUid()).toBe('lnk4');
  });
});

describe('member tips: one TIPS leaf per host and side', () => {
  const tips = ['class A {', 'm()', 'n()', '}', 'note right of A::m()', 'one', 'end note'];

  it('two tips on one side share the TIPS leaf and its one invisible link', () => {
    const ast = parse(...tips, 'note right of A::n()', 'two', 'end note');
    const links = linksOf(ast, 'A');
    expect(links).toHaveLength(1);
    const tipsLeaf = links[0]!.getEntity2();
    expect(tipsLeaf.getLeafType()).toBe(LeafType.TIPS);
    expect(tipsLeaf.getName()).toBe('A$$$RIGHT');
    expect(links[0]!.getType().isInvisible()).toBe(true);
    expect([...tipsLeaf.getTips().keys()]).toEqual(['m()', 'n()']);
    // A = 1, the TIPS leaf = 2, its link = 3; the second tip ticks nothing (`sanusa-54-keda128`).
    expect(ast.notes.map((n) => n.tipGroupPhantomIndex)).toEqual([2, undefined]);
    expect(links[0]!.getUid()).toBe('lnk3');
  });

  it('a left tip links the TIPS leaf to the host (CommandFactoryTipOnEntity.java:229-238)', () => {
    const ast = parse('class A {', 'm()', '}', 'note left of A::m()', 'one', 'end note');
    expect(linksOf(ast, 'A').map(ends)).toEqual(['A$$$LEFT->A']);
  });

  it('`left to right direction` names the quark and picks the direction by the rotated side (RIGHT turns BOTTOM)', () => {
    const ast = parse('left to right direction', ...tips);
    expect(linksOf(ast, 'A').map(ends)).toEqual(['A$$$BOTTOM->A']);
  });
});

describe('note commands that refuse', () => {
  it('a multi-line note on an unknown host refuses `Not known` at its closer', () => {
    expect(refusalOf('class A', 'note left of nosuch', 'x', 'end note')).toBe('Not known: nosuch');
  });

  it('`constraint on links` with one link refuses (CommandConstraintOnLinks.java:94-96)', () => {
    expect(refusalOf('A --> B', 'constraint on links: x')).toBe('Cannot put constraint on two last links');
  });
});

describe('notes on links and constraints on the core links', () => {
  it('`note on link` adds the note to the last link', () => {
    const ast = parse('A --> B', 'note on link: x');
    const note = linksOf(ast, 'A')[0]!.getNote();
    expect(note?.getDisplay().asList()).toEqual(['x']);
    expect(note?.getPosition()).toBe(Position.BOTTOM);
    expect(ast.relationships[0]!.linkNote).toBe('x');
  });

  it("`note on link` after a tip lands on the tip's invisible link, which has no record (getLastLink skips NOTE only)", () => {
    const ast = parse('class A {', 'm()', '}', 'class B', 'A --> B', 'note right of A::m()', 'tip', 'end note');
    const withNote = parse(
      ...['class A {', 'm()', '}', 'class B', 'A --> B', 'note right of A::m()', 'tip', 'end note'],
      'note on link: x',
    );
    expect(ast.relationships[0]!.linkNote).toBeUndefined();
    expect(withNote.relationships[0]!.linkNote).toBeUndefined();
    expect(linksOf(withNote, 'A').map((l) => l.getNote() !== undefined)).toEqual([false, true]);
  });

  it('`constraint on links` sets one constraint on the two last links and their records', () => {
    const ast = parse('A --> B', 'A --> C', 'constraint on links: c');
    const [l1, l2] = linksOf(ast, 'A');
    expect(l1!.getLinkConstraint()).toBe(l2!.getLinkConstraint());
    expect(l1!.getLinkConstraint()).not.toBeUndefined();
    expect(ast.relationships.map((r) => r.linkConstraint?.text)).toEqual(['c', 'c']);
  });
});

describe('checkFinalError on the model', () => {
  it('`useIntermediatePackages false` packs the core group and the projection follows', () => {
    const ast = parse('!pragma useIntermediatePackages false', 'class a.b.C');
    const a = ast.namespaces.find((n) => n.id === 'a')!;
    expect(a.entity?.isPacked()).toBe(true);
    expect(ast.namespaces.map((n) => [n.id, n.display, n.packed === true, n.creationIndex])).toEqual([
      ['a', 'a', true, 2],
      ['a.b', 'a.b', false, 3],
    ]);
  });

  it('a length-1 link shortens the other links between the same entities, on the model and the records', () => {
    const ast = parse('A -> B', 'B --> A');
    expect(linksOf(ast, 'A').map((l) => l.getLength())).toEqual([1, 1]);
    expect(ast.relationships.map((r) => r.length)).toEqual([1, 1]);
  });
});
