/**
 * cmc D4: the projection of the page's `ClassDiagram` into the `ClassDiagramAST`: classifiers in bind order,
 * namespaces in quark registration order with uid ticks, notes with their entity's tick, togethers, relationships in
 * `getLinks()` order, the layout engine, and the closing phantom-group sweep.
 *
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:461-464
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:478-481
 */
import { describe, expect, it } from 'vitest';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import { classAstFromDiagram, stampPhantomGroups } from '../../../src/diagrams/class/class-ast-from-diagram.js';
import { openNamespaceBlock } from '../../../src/diagrams/class/class-group-entities.js';
import { addAttachedNote, addFreeNote, addMemberTip } from '../../../src/diagrams/class/class-note-entities.js';
import { parseClass } from './parse-helper.js';
import { addClassLeaf, newClassState } from '../../helpers/class-model.js';

/** An empty base AST, as the projection receives it from the parser. */
function baseAst(): ClassDiagramAST {
  return { classifiers: [], relationships: [], namespaces: [], notes: [] };
}

describe('classAstFromDiagram on a built model', () => {
  it('fills the base in place and returns it', () => {
    const state = newClassState();
    addClassLeaf(state, 'A');
    const base = baseAst();
    expect(classAstFromDiagram(state.diagram, base)).toBe(base);
    expect(base.classifiers.map((c) => c.id)).toEqual(['A']);
  });

  it('lists classifiers in bind order, not alphabetical order', () => {
    const state = newClassState();
    for (const name of ['C', 'A', 'B']) addClassLeaf(state, name);
    const ast = classAstFromDiagram(state.diagram, baseAst());
    expect(ast.classifiers.map((c) => c.id)).toEqual(['C', 'A', 'B']);
  });

  it('adds no layoutEngine, no togethers and no namespaces for a plain diagram', () => {
    const state = newClassState();
    addClassLeaf(state, 'A');
    const ast = classAstFromDiagram(state.diagram, baseAst());
    expect('layoutEngine' in ast).toBe(false);
    expect('togethers' in ast).toBe(false);
    expect(ast.namespaces).toEqual([]);
    expect(ast.relationships).toEqual([]);
    expect(ast.notes).toEqual([]);
  });

  it.each([
    ['elk', true, false],
    ['smetana', false, true],
    ['elk', true, true],
  ])('layoutEngine %s for useElk=%s useSmetana=%s (elk wins)', (engine, elk, smetana) => {
    const state = newClassState();
    state.diagram.setUseElk(elk);
    state.diagram.setUseSmetana(smetana);
    expect(classAstFromDiagram(state.diagram, baseAst()).layoutEngine).toBe(engine);
  });

  it('projects groups in registration order with parentId, uid tick and filed members', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'a', 'a');
    openNamespaceBlock(state, 'b', 'bee');
    addClassLeaf(state, 'X');
    state.diagram.fileMember(state.diagram.getCurrentGroup().getQuark(), 'a.b.X');
    const ast = classAstFromDiagram(state.diagram, baseAst());
    expect(
      ast.namespaces.map((n) => [n.id, n.parentId, n.creationIndex, n.display, n.quarkName, n.classifiers]),
    ).toEqual([
      ['a', undefined, 1, 'a', 'a', []],
      ['a.b', 'a', 2, 'bee', 'b', ['a.b.X']],
    ]);
  });

  it('skips a group drawn as a leaf', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'p');
    state.diagram.bindClassifier(state.diagram.getCurrentGroup(), {
      id: 'p',
      kind: 'descriptive',
      collapsedGroup: true,
    } as never);
    const ast = classAstFromDiagram(state.diagram, baseAst());
    expect(ast.namespaces).toEqual([]);
    expect(ast.classifiers.map((c) => [c.id, c.collapsedGroup])).toEqual([['p', true]]);
  });

  it('stamps the note leaf tick as creationIndex and a tip leader TIPS tick as tipGroupPhantomIndex', () => {
    const state = newClassState();
    const host = addClassLeaf(state, 'A');
    addAttachedNote(state, host, 'right', 'n', { implicitTarget: false });
    addMemberTip(state, { host, hostRaw: 'A', port: 'm()' }, 'left', 't1', { implicitTarget: false });
    addMemberTip(state, { host, hostRaw: 'A', port: 'n()' }, 'left', 't2', { implicitTarget: false });
    const ast = classAstFromDiagram(state.diagram, baseAst());
    // A = 1; GMN = 2, note = 3, note link = 4; TIPS = 5, tip link = 6.
    expect(ast.notes.map((n) => [n.id, n.creationIndex, n.tipGroupPhantomIndex])).toEqual([
      ['__note_0', 3, undefined],
      ['__note_1', undefined, 5],
      ['__note_2', undefined, undefined],
    ]);
  });
});

describe('classAstFromDiagram on parsed sources', () => {
  it('projects only the relationships, in link order, leaving note and tip links out', () => {
    const ast = parseClass({
      lines: [
        'class A',
        'class B',
        'note right of A : n',
        'A --> B',
        'B --> A',
        'note right of A::m()',
        't',
        'end note',
      ],
      type: 'class',
    });
    const links = ast.classifiers[0]!.entity!.getDiagram().getLinks();
    expect(links).toHaveLength(4);
    expect(ast.relationships.map((r) => [r.from, r.to])).toEqual([
      ['A', 'B'],
      ['B', 'A'],
    ]);
    expect(ast.relationships.map((r) => r.link)).toEqual([links[1], links[2]]);
  });

  it('a note on a link is not a note record', () => {
    const ast = parseClass({ lines: ['class A', 'class B', 'A --> B', 'note on link : x'], type: 'class' });
    expect(ast.relationships).toHaveLength(1);
    expect(ast.notes).toEqual([]);
  });

  it('projects nested packages with qualified ids, parents and ticks', () => {
    const ast = parseClass({
      lines: ['package a {', 'package b {', 'class X', '}', 'class Y', '}'],
      type: 'class',
    });
    expect(ast.namespaces.map((n) => [n.id, n.parentId, n.creationIndex, n.classifiers])).toEqual([
      ['a', undefined, 1, ['a.Y']],
      ['a.b', 'a', 2, ['a.b.X']],
    ]);
    expect(ast.classifiers.map((c) => [c.id, c.creationIndex])).toEqual([
      ['a.b.X', 3],
      ['a.Y', 4],
    ]);
  });

  it('numbers the parent groups of a dotted class name as its creation builds them', () => {
    const ast = parseClass({ lines: ['class a.b.C', 'class a.D'], type: 'class' });
    expect(ast.namespaces.map((n) => [n.id, n.parentId, n.creationIndex, n.display])).toEqual([
      ['a', undefined, 2, 'a'],
      ['a.b', 'a', 3, 'b'],
    ]);
    expect(ast.classifiers.map((c) => [c.id, c.creationIndex])).toEqual([
      ['a.b.C', 1],
      ['a.D', 4],
    ]);
  });

  it('projects together blocks with groups, then leaves, then notes as members', () => {
    const ast = parseClass({
      lines: ['together {', 'class A', 'class B', 'note right of A : n', '}', 'class C'],
      type: 'class',
    });
    expect(ast.togethers).toEqual([{ id: 't0', members: ['A', 'B', '__note_0'] }]);
  });

  it('nests a together opened inside another with parentId', () => {
    const ast = parseClass({
      lines: ['together {', 'class A', 'together {', 'class B', '}', '}'],
      type: 'class',
    });
    expect(ast.togethers).toEqual([
      { id: 't0', members: ['A'] },
      { id: 't1', parentId: 't0', members: ['B'] },
    ]);
  });

  it('keeps elk when a later pragma asks for smetana', () => {
    const ast = parseClass({ lines: ['!pragma layout elk', '!pragma layout smetana', 'class A'], type: 'class' });
    expect(ast.layoutEngine).toBe('elk');
  });
});

describe('stampPhantomGroups', () => {
  it('numbers each phantom record with the group the closing sweep builds for its quark', () => {
    const state = newClassState();
    addFreeNote(state, 'a.b.N', 't', {});
    const ast = classAstFromDiagram(state.diagram, baseAst());
    expect(ast.namespaces.map((n) => [n.id, n.creationIndex])).toEqual([
      ['a', undefined],
      ['a.b', undefined],
    ]);
    stampPhantomGroups(state.diagram, ast);
    // The note = 1; the sweep builds a = 2, then a.b = 3.
    expect(ast.namespaces.map((n) => [n.id, n.creationIndex])).toEqual([
      ['a', 2],
      ['a.b', 3],
    ]);
    expect(ast.namespaces.every((n) => n.entity?.isGroup() === true)).toBe(true);
  });

  it('leaves an already numbered record alone', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'p');
    const ast = classAstFromDiagram(state.diagram, baseAst());
    stampPhantomGroups(state.diagram, ast);
    expect(ast.namespaces.map((n) => [n.id, n.creationIndex])).toEqual([['p', 1]]);
  });
});
