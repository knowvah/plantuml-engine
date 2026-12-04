/**
 * cmc T4b: `openNamespaceBlock` / `isEmptyGroup` / `collapseIfEmpty` drive core `gotoGroup`, `membersOf` and the
 * empty-group-as-leaf stand-in, directly on a bare page state.
 *
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:344-374
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandPackage.java:110
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandNamespaceEmpty.java:83
 */
import { describe, expect, it } from 'vitest';
import { collapseIfEmpty, isEmptyGroup, openNamespaceBlock } from '../../../src/diagrams/class/class-group-entities.js';
import { tickOf } from '../../../src/diagrams/class/class-parse-entities.js';
import { addClassLeaf, newClassState } from '../../helpers/class-model.js';
import { parseClass } from './parse-helper.js';

describe('openNamespaceBlock', () => {
  it('opens a fresh package: record id, display, quark name, current group', () => {
    const state = newClassState();
    const record = openNamespaceBlock(state, 'p', 'Pretty');
    expect(record).toMatchObject({ id: 'p', display: 'Pretty', quarkName: 'p', classifiers: [] });
    const group = state.diagram.getCurrentGroup();
    expect(group.isGroup()).toBe(true);
    expect(group.getQuark().getName()).toBe('p');
    expect(record?.entity).toBe(group);
  });

  it('shows the quark name when the display equals the id', () => {
    const state = newClassState();
    expect(openNamespaceBlock(state, 'p', 'p')?.display).toBe('p');
  });

  it('keeps the given display for the one-line package form and shows the qualified name for namespace', () => {
    const pkg = newClassState();
    expect(openNamespaceBlock(pkg, 'p', 'p', 'package')?.display).toBe('p');
    const ns = newClassState();
    const record = openNamespaceBlock(ns, 'a.b', 'ignored', 'namespace');
    expect(record).toMatchObject({ id: 'a.b', display: 'a.b', quarkName: 'b' });
  });

  it('re-entering a group returns the same record and burns no uid', () => {
    const state = newClassState();
    const first = openNamespaceBlock(state, 'p', 'First');
    const tick = tickOf(state.diagram.getCurrentGroup());
    state.diagram.endGroup();
    const again = openNamespaceBlock(state, 'p', 'Second');
    expect(again).toBe(first);
    expect(again?.display).toBe('First');
    expect(tickOf(state.diagram.getCurrentGroup())).toBe(tick);
  });

  it('mutes an existing leaf in place: its record leaves the classifiers and it keeps its uid', () => {
    const state = newClassState();
    const leaf = addClassLeaf(state, 'X');
    const uid = leaf.getUid();
    expect(state.diagram.getClassifierRecords().map((c) => c.id)).toEqual(['X']);
    const record = openNamespaceBlock(state, 'X', 'X');
    expect(state.diagram.getClassifierRecords()).toEqual([]);
    expect(state.diagram.getCurrentGroup()).toBe(leaf);
    expect(leaf.isGroup()).toBe(true);
    expect(leaf.getUid()).toBe(uid);
    expect(record).toMatchObject({ id: 'X', display: 'X', classifiers: [] });
  });

  it('throws IllegalStateException on a name the separator makes bad (CommandPackage.java:204)', () => {
    const state = newClassState();
    expect(() => openNamespaceBlock(state, 'a..b', 'a..b')).toThrow('IllegalStateException');
    expect(state.executionRefusal).toBeUndefined();
    expect(state.diagram.getCurrentGroup().getQuark().isRoot()).toBe(true);
  });

  it('nests: the child record id is qualified and the quark parent is the open group', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'a', 'a');
    const child = openNamespaceBlock(state, 'b', 'b');
    expect(child).toMatchObject({ id: 'a.b', quarkName: 'b' });
    expect(state.diagram.getCurrentGroup().getQuark().getParent()?.getName()).toBe('a');
  });
});

describe('isEmptyGroup', () => {
  it('is true for a group with nothing filed and no child group', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'p');
    expect(isEmptyGroup(state, state.diagram.getCurrentGroup())).toBe(true);
  });

  it('is false once a record id is filed under the group', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'p');
    const group = state.diagram.getCurrentGroup();
    state.diagram.fileMember(group.getQuark(), 'p.A');
    expect(isEmptyGroup(state, group)).toBe(false);
  });

  it('is false when a child group is below it, true for the child itself', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'a', 'a');
    const outer = state.diagram.getCurrentGroup();
    openNamespaceBlock(state, 'b', 'b');
    const inner = state.diagram.getCurrentGroup();
    expect(isEmptyGroup(state, outer)).toBe(false);
    expect(isEmptyGroup(state, inner)).toBe(true);
  });

  it('is false for a group whose child quark is a data-less parent of a deeper name', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'a', 'a');
    const outer = state.diagram.getCurrentGroup();
    openNamespaceBlock(state, 'x.y', 'x.y');
    expect(isEmptyGroup(state, outer)).toBe(false);
  });
});

describe('collapseIfEmpty', () => {
  it('draws an empty package as a descriptive leaf with collapsedGroup, bound and in bind order', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'Pretty');
    const group = state.diagram.getCurrentGroup();
    state.diagram.endGroup();
    const classifier = collapseIfEmpty(state, group);
    expect(classifier).toMatchObject({
      id: 'p',
      display: 'Pretty',
      kind: 'descriptive',
      quarkName: 'p',
      collapsedGroup: true,
      creationIndex: tickOf(group),
      members: [],
    });
    expect(classifier?.entity).toBe(group);
    expect(state.diagram.classifierOf(group)).toBe(classifier);
    expect(state.diagram.getClassifierRecords()).toEqual([classifier]);
  });

  it('files the collapsed record under its parent group and gives it the parent namespace', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'a', 'a');
    const outer = state.diagram.getCurrentGroup();
    openNamespaceBlock(state, 'b', 'b');
    const inner = state.diagram.getCurrentGroup();
    state.diagram.endGroup();
    const classifier = collapseIfEmpty(state, inner);
    expect(classifier).toMatchObject({ id: 'a.b', namespace: 'a', collapsedGroup: true });
    expect(state.diagram.membersOf(outer.getQuark())).toEqual(['a.b']);
  });

  it('carries the group fields onto the leaf record', () => {
    const state = newClassState();
    const ns = openNamespaceBlock(state, 'p', 'p');
    const group = state.diagram.getCurrentGroup();
    Object.assign(ns ?? {}, {
      stereotype: '<<s>>',
      colorSpec: '#red',
      color: '#blue',
      url: { url: 'u' },
      legend: 'L',
      emptyLeafRoundCorner: 7,
      emptyLeafTitleWrapWidth: 40,
    });
    const classifier = collapseIfEmpty(state, group);
    expect(classifier).toMatchObject({
      stereotype: '<<s>>',
      color: '#red',
      url: { url: 'u' },
      legend: 'L',
      emptyLeafRoundCorner: 7,
      emptyLeafTitleWrapWidth: 40,
    });
  });

  it('falls back to the plain color when no colorSpec is set', () => {
    const state = newClassState();
    const ns = openNamespaceBlock(state, 'p', 'p');
    const group = state.diagram.getCurrentGroup();
    Object.assign(ns ?? {}, { color: '#blue' });
    expect(collapseIfEmpty(state, group)?.color).toBe('#blue');
  });

  it('returns undefined for a group with members, and when called a second time', () => {
    const state = newClassState();
    openNamespaceBlock(state, 'p', 'p');
    const full = state.diagram.getCurrentGroup();
    state.diagram.fileMember(full.getQuark(), 'p.A');
    expect(collapseIfEmpty(state, full)).toBeUndefined();
    state.diagram.endGroup();

    openNamespaceBlock(state, 'q', 'q');
    const empty = state.diagram.getCurrentGroup();
    expect(collapseIfEmpty(state, empty)?.id).toBe('q');
    expect(collapseIfEmpty(state, empty)).toBeUndefined();
    expect(state.diagram.getClassifierRecords().map((c) => c.id)).toEqual(['q']);
  });
});

describe('a note muted to a group (CucaDiagram.java:351-357)', () => {
  it('drops the note record, so the group is not drawn twice', () => {
    const ast = parseClass({ lines: ['note as N', 'hello', 'end note', 'package N {', 'class A', '}'], type: 'class' });
    expect(ast.notes.map((n) => n.id)).toEqual([]);
    expect(ast.namespaces.map((n) => n.id)).toEqual(['N']);
    expect(ast.classifiers.map((c) => c.id)).toEqual(['N.A']);
  });
});
