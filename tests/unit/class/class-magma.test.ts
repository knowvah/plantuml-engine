/**
 * The invisible links that arrange a page's unlinked leaves in a square, as class's DOT holds them:
 * `ClassDiagram#checkFinalError` runs `applySingleStrategy`, which puts each group's standalone leaves
 * (`CucaDiagram.java:679-706`, `isStandaloneForArgo`) in one `Magma`, and `Magma#putInSquare` links three or more.
 */
import { describe, expect, it } from 'vitest';

import { parseClassLines } from '../../helpers/class-parse.js';
import { classGraphOf } from '../../helpers/class-solved.js';

/** The invisible edges of the page, as `from->to:minlen`. */
function magmaOf(...lines: string[]): string[] {
  return classGraphOf(parseClassLines(...lines))
    .edges.filter((e) => e.attributes?.invis === true)
    .map((e) => `${e.from}->${e.to}:${e.attributes?.minLen}`);
}

const classes = (...ids: string[]): string[] => ids.map((id) => `class ${id}`);

describe('class magma: standalone leaves in a square', () => {
  it('chains 6 unlinked leaves into a 2 x 3 grid', () => {
    const edges = magmaOf(...classes('A', 'B', 'C', 'D', 'E', 'F'));
    expect(edges.sort()).toEqual(['A->B:0', 'A->D:1', 'B->C:0', 'D->E:0', 'E->F:0']);
  });

  it('does not chain fewer than 3', () => {
    expect(magmaOf(...classes('A', 'B'))).toEqual([]);
  });

  it('leaves out what a relationship touches', () => {
    expect(magmaOf(...classes('A', 'B', 'C', 'D'), 'A --> B')).toEqual([]);
  });

  it('never counts an empty package: it is muted to a leaf only after the links were made (gatula-10-bifu561)', () => {
    expect(magmaOf('package foo {', '}', 'namespace bar {', '}', 'class qux')).toEqual([]);
  });

  it('chains descriptive leaves too', () => {
    expect(magmaOf('allowmixing', 'database foo', 'database bar', 'database qux')).toEqual([
      'foo->bar:0',
      'foo->qux:1',
    ]);
  });
});

describe('class magma: a note is a leaf, and its link is a link', () => {
  it('leaves out a class with a note, so 2 remain', () => {
    expect(magmaOf(...classes('A', 'B', 'C'), 'note right of A : x')).toEqual([]);
  });

  it('chains the 3 others when one of 4 has a note', () => {
    expect(magmaOf(...classes('A', 'B', 'C', 'D'), 'note right of A : x')).toEqual(['B->C:0', 'B->D:1']);
  });

  it('chains a floating note as any other leaf', () => {
    expect(magmaOf(...classes('A', 'B', 'C'), 'note "x" as N1')).toEqual(['A->B:0', 'A->C:1', 'C->N1:0']);
  });

  it('two floating notes and one class are three (nuxoni-26-xala894)', () => {
    expect(magmaOf('class MyClass', 'note "x" as Note1', 'note "y" as Note2')).toHaveLength(2);
  });

  it('counts per group: 2 classes in a package, one with a note, stay unlinked', () => {
    expect(magmaOf('package ns1 {', 'class A', 'class B', 'note right of A : x', '}')).toEqual([]);
  });
});
