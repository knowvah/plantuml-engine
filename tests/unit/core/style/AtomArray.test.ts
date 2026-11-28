/**
 * AtomArray — ported from upstream `style/AtomArrayTest.java` case by case.
 * @see ~/git/plantuml/src/test/java/net/sourceforge/plantuml/style/AtomArrayTest.java
 */
import { describe, expect, it } from 'vitest';
import { AtomArray } from '../../../../src/core/style/AtomArray.js';
import { StyleAtom } from '../../../../src/core/style/StyleAtom.js';

const ROOT = StyleAtom.of('root');
const ELEMENT = StyleAtom.of('element');
const ARROW = StyleAtom.of('arrow');
const NODE = StyleAtom.of('node');
const FOO = StyleAtom.ofStereotype('foo');
const BAR = StyleAtom.ofStereotype('bar');

function expectSorted(atoms: AtomArray): void {
  for (let i = 0; i + 1 < atoms.size(); i++) expect(atoms.get(i).compareTo(atoms.get(i + 1))).toBeLessThan(0);
}

describe('AtomArray (AtomArrayTest.java)', () => {
  it('empty is empty', () => {
    expect(AtomArray.empty().size()).toBe(0);
    expect(AtomArray.empty().isEmpty()).toBe(true);
  });

  it('of() with no arguments is the empty instance', () => {
    expect(AtomArray.of()).toBe(AtomArray.empty());
  });

  it('of() sorts its arguments into ascending natural order', () => {
    const atoms = AtomArray.of(NODE, ROOT, ARROW, ELEMENT);
    expect(atoms.size()).toBe(4);
    expectSorted(atoms);
    expect(atoms.toString()).toBe('[arrow, element, node, root]');
  });

  it('of() dedups repeated atoms, same as TreeSet.add', () => {
    const atoms = AtomArray.of(ROOT, ELEMENT, ROOT, ELEMENT, ROOT);
    expect(atoms.size()).toBe(2);
    expect(atoms.contains(ROOT)).toBe(true);
    expect(atoms.contains(ELEMENT)).toBe(true);
  });

  it('of() throws on a null atom', () => {
    expect(() => AtomArray.of(ROOT, null)).toThrow('atom');
  });

  it("SName atoms sort before stereotype atoms, per StyleAtom's total order", () => {
    const atoms = AtomArray.of(FOO, ARROW);
    expect(atoms.size()).toBe(2);
    expect(atoms.get(0).isName()).toBe(true);
    expect(atoms.get(1).isName()).toBe(false);
  });

  it('plus() with a new atom grows the collection by one', () => {
    const before = AtomArray.of(ROOT);
    const after = before.plus(ELEMENT);
    expect(before.size()).toBe(1);
    expect(after.size()).toBe(2);
    expect(after.contains(ROOT)).toBe(true);
    expect(after.contains(ELEMENT)).toBe(true);
  });

  it('plus() with an atom already present is a no-op, returning the same instance', () => {
    const atoms = AtomArray.of(ROOT, ELEMENT);
    expect(atoms.plus(ROOT)).toBe(atoms);
  });

  it('plus() keeps ascending order regardless of insertion position', () => {
    const atoms = AtomArray.of(ROOT).plus(NODE).plus(ELEMENT).plus(ARROW);
    expectSorted(atoms);
    expect(atoms.size()).toBe(4);
  });

  it('building the same set one atom at a time or in one of() call agree', () => {
    const built = AtomArray.of(ROOT).plus(NODE).plus(ARROW).plus(ELEMENT);
    const direct = AtomArray.of(ELEMENT, ARROW, NODE, ROOT);
    expect(built.equals(direct)).toBe(true);
  });

  it('plus(a, b) and plus(a, b, c) sort, dedup and merge (AtomArray.java:121-138)', () => {
    expect(AtomArray.of(ROOT).plus(NODE, ARROW).toString()).toBe('[arrow, node, root]');
    expect(AtomArray.of(ROOT).plus(FOO, ROOT, ARROW).toString()).toBe('[arrow, root, .foo]');
    expect(AtomArray.empty().plus(BAR, BAR, BAR).toString()).toBe('[.bar]');
  });

  it('plusAll() unions two disjoint collections', () => {
    const merged = AtomArray.of(ROOT, ELEMENT).plusAll(AtomArray.of(ARROW, NODE));
    expect(merged.size()).toBe(4);
    for (const atom of [ROOT, ELEMENT, ARROW, NODE]) expect(merged.contains(atom)).toBe(true);
    expectSorted(merged);
  });

  it('plusAll() dedups atoms shared by both collections', () => {
    expect(AtomArray.of(ROOT, ELEMENT, ARROW).plusAll(AtomArray.of(ARROW, NODE)).size()).toBe(4);
  });

  it('plusAll() with an empty argument returns this unchanged', () => {
    const atoms = AtomArray.of(ROOT, ELEMENT);
    expect(atoms.plusAll(AtomArray.empty())).toBe(atoms);
  });

  it('plusAll() called on an empty collection returns the other collection', () => {
    const other = AtomArray.of(ROOT, ELEMENT);
    expect(AtomArray.empty().plusAll(other)).toBe(other);
  });

  it('plusAll() mixing SName and stereotype atoms merges both families correctly', () => {
    const merged = AtomArray.of(ROOT, ELEMENT, FOO).plusAll(AtomArray.of(ARROW, BAR));
    expect(merged.size()).toBe(5);
    expect(merged.contains(FOO)).toBe(true);
    expect(merged.contains(BAR)).toBe(true);
    expect(merged.toString()).toBe('[arrow, element, root, .bar, .foo]');
  });

  it('contains() is false for an atom that was never added', () => {
    expect(AtomArray.of(ROOT, ELEMENT).contains(ARROW)).toBe(false);
  });

  it('get() returns atoms in the same order the iterator does', () => {
    const atoms = AtomArray.of(NODE, ROOT, ARROW, ELEMENT);
    let i = 0;
    for (const atom of atoms) expect(atom).toBe(atoms.get(i++));
    expect(i).toBe(atoms.size());
  });

  it('iterator() on an empty collection has no elements', () => {
    expect([...AtomArray.empty()]).toEqual([]);
  });

  it('equals()/hashCode() agree for the same set built via different paths', () => {
    const a = AtomArray.of(ROOT, ELEMENT, ARROW);
    const b = AtomArray.of(ARROW, ROOT).plus(ELEMENT);
    const c = AtomArray.of(ROOT).plusAll(AtomArray.of(ARROW, ELEMENT));
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(true);
    expect(a.hashCode()).toBe(b.hashCode());
    expect(a.hashCode()).toBe(c.hashCode());
    expect(a.keyString()).toBe(b.keyString());
    expect(a.keyString()).toBe('arrow element root');
  });

  it('equals() is false for different sets, including a strict subset', () => {
    const a = AtomArray.of(ROOT, ELEMENT, ARROW);
    expect(a.equals(AtomArray.of(ROOT, ELEMENT))).toBe(false);
    expect(a.equals(AtomArray.of(ROOT, ELEMENT, NODE))).toBe(false);
    expect(a.equals('not an AtomArray')).toBe(false);
  });

  it('hasStereotype() is false for an empty or SName-only array', () => {
    expect(AtomArray.empty().hasStereotype()).toBe(false);
    expect(AtomArray.of(ROOT).hasStereotype()).toBe(false);
    expect(AtomArray.of(NODE, ROOT, ARROW, ELEMENT).hasStereotype()).toBe(false);
  });

  it('hasStereotype() is true as soon as one stereotype atom is present', () => {
    expect(AtomArray.of(FOO).hasStereotype()).toBe(true);
    expect(AtomArray.of(ROOT, ELEMENT, FOO).hasStereotype()).toBe(true);
    expect(AtomArray.of(BAR, ROOT, FOO, ELEMENT).hasStereotype()).toBe(true);
    expect(AtomArray.of(ROOT).plus(FOO).hasStereotype()).toBe(true);
  });

  it('hashCode() is Arrays.hashCode over the SName ordinals', () => {
    // Arrays.hashCode([root]) = 31 * 1 + ordinal(root)
    expect(AtomArray.of(ROOT).hashCode()).toBe(31 + ROOT.hashCode());
  });
});
