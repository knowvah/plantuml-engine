/**
 * cmc T4: the page lifecycle: `pageDiagramFactory` builds one fresh diagram per call, `beginPage` shares the diagram's
 * record lists with the parse-time AST, and `finishPage` runs `checkFinalError`, the projection, the final-error copy,
 * the closing phantom sweep and the stereotype-label filter, once, in that order.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/ClassDiagram.java:73-89
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:464
 */
import { describe, expect, it } from 'vitest';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { openNamespaceBlock } from '../../../src/diagrams/class/class-group-entities.js';
import { addFreeNote } from '../../../src/diagrams/class/class-note-entities.js';
import { beginPage, finishPage, pageDiagramFactory } from '../../../src/diagrams/class/class-page-finish.js';
import { addClassLeaf, newClassState } from '../../helpers/class-model.js';
import { parseClass } from './parse-helper.js';
import { tickOfRecord } from '../../helpers/class-link-view.js';

const BLOCK: UmlSource = { lines: [], type: 'class' };

describe('pageDiagramFactory', () => {
  it('builds a class diagram, and a different one on every call', () => {
    const make = pageDiagramFactory(BLOCK);
    const first = make().diagram;
    const second = make().diagram;
    expect(first.getDiagramType()).toBe('CLASS');
    expect(second).not.toBe(first);
  });

  it('gives each diagram its own model: a leaf in one is unknown to the next', () => {
    const make = pageDiagramFactory(BLOCK);
    const first = make().diagram;
    const quark = first.quarkInContext(true, 'A');
    expect(quark.getName()).toBe('A');
    expect(make().diagram.quarkInContext(true, 'A')).not.toBe(quark);
  });

  it('starts every diagram with its uid counter at the first tick', () => {
    const make = pageDiagramFactory(BLOCK);
    const a = make().diagram;
    a.getUniqueSequenceValue();
    a.getUniqueSequenceValue();
    expect(make().diagram.getUniqueSequenceValue()).toBe(1);
  });
});

describe('beginPage', () => {
  it('binds the AST to its diagram and points its classifiers and notes at the diagram records', () => {
    const diagram = pageDiagramFactory(BLOCK)().diagram;
    const ast = beginPage(diagram, { classifiers: [], notes: [], namespaces: [], relationships: [], pageStart: 7 });
    expect(ast.diagram).toBe(diagram);
    expect(ast.pageStart).toBe(7);
    expect(ast.classifiers).toBe(diagram.getClassifierRecords());
    expect(ast.notes).toBe(diagram.getNoteRecords());
  });

  it('a record bound afterwards is visible through the AST in bind order', () => {
    const state = newClassState();
    addClassLeaf(state, 'B');
    addClassLeaf(state, 'A');
    addFreeNote(state, 'N', 't', {});
    expect(state.ast.classifiers.map((c) => c.id)).toEqual(['B', 'A']);
    expect(state.ast.notes.map((n) => n.id)).toEqual(['N']);
  });
});

describe('finishPage', () => {
  it('projects the model: classifiers, namespaces and notes with their ticks', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'p');
    addClassLeaf(state, 'A');
    state.diagram.fileMember(state.diagram.getCurrentGroup().getQuark(), 'p.A');
    const ast = finishPage(state);
    expect(ast).toBe(state.ast);
    expect(ast.classifiers.map((c) => c.id)).toEqual(['p.A']);
    expect(ast.namespaces.map((n) => [n.id, tickOfRecord(n), n.classifiers])).toEqual([['p', 1, ['p.A']]]);
  });

  it('numbers the phantom groups of a free note after its leaf (the closing sweep)', () => {
    const state = newClassState();
    addFreeNote(state, 'a.N', 't', {});
    const ast = finishPage(state);
    expect(ast.namespaces.map((n) => [n.id, tickOfRecord(n)])).toEqual([['a', 2]]);
    expect(ast.notes.map((n) => [n.id, tickOfRecord(n)])).toEqual([['a.N', 1]]);
  });

  it('filters a classifier stereotype through the core hide/show answers', () => {
    const shown = parseClass({ lines: ['class A <<one>> <<two>>'], type: 'class' });
    expect(shown.classifiers[0]?.visibleStereotypeLabels).toEqual(['one', 'two']);
    const hidden = parseClass({ lines: ['class A <<one>> <<two>>', 'hide <<two>> stereotype'], type: 'class' });
    expect(hidden.classifiers[0]?.visibleStereotypeLabels).toEqual(['one']);
  });

  it('leaves visibleStereotypeLabels unset on a classifier without a stereotype', () => {
    const state = newClassState();
    addClassLeaf(state, 'B');
    expect(finishPage(state).classifiers[0]?.visibleStereotypeLabels).toBeUndefined();
  });

  it('copies a link shortened by checkFinalError onto its relationship record', () => {
    const ast = parseClass({ lines: ['class A', 'class B', 'A -> B', 'A --> B'], type: 'class' });
    expect(ast.relationships.map((r) => [r.from, r.to, r.link?.getLength(), r.length])).toEqual([
      ['A', 'B', 1, 1],
      ['A', 'B', 1, 1],
    ]);
  });

  it('keeps the arrow length when no link is shortened', () => {
    const ast = parseClass({ lines: ['class A', 'class B', 'A --> B'], type: 'class' });
    expect(ast.relationships.map((r) => [r.link?.getLength(), r.length])).toEqual([[2, 2]]);
  });

  it('under useIntermediatePackages false packs a single-child group and prefixes the child display once', () => {
    const ast = parseClass({
      lines: ['!pragma useIntermediatePackages false', 'package a {', 'package b {', 'class X', '}', '}'],
      type: 'class',
    });
    expect(ast.namespaces.map((n) => [n.id, n.packed, n.display, tickOfRecord(n)])).toEqual([
      ['a', true, 'a', 1],
      ['a.b', undefined, 'a.b', 2],
    ]);
  });

  it('leaves groups unpacked by default', () => {
    const ast = parseClass({ lines: ['package a {', 'package b {', 'class X', '}', '}'], type: 'class' });
    expect(ast.namespaces.map((n) => [n.id, n.packed, n.display])).toEqual([
      ['a', undefined, 'a'],
      ['a.b', undefined, 'b'],
    ]);
  });
});
