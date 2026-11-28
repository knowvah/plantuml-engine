/**
 * StyleAtomTrie — the set-trie of c9d62097ff5 (StyleAtomTrie.java): subset
 * match on atoms, level constraint as a side-condition, walk order.
 */
import { describe, expect, it } from 'vitest';
import { AtomArray } from '../../../../src/core/style/AtomArray.js';
import { LevelConstraint } from '../../../../src/core/style/LevelConstraint.js';
import type { SName } from '../../../../src/core/style/SName.js';
import { StyleAtom } from '../../../../src/core/style/StyleAtom.js';
import { StyleAtomTrie } from '../../../../src/core/style/StyleAtomTrie.js';
import { StyleQuery } from '../../../../src/core/style/StyleQuery.js';

const atomsOf = (...names: SName[]): AtomArray => AtomArray.of(...names.map((n) => StyleAtom.of(n)));

describe('StyleAtomTrie', () => {
  it('returns every declaration whose atoms are a subset of the query, in walk order (java:123-137)', () => {
    const trie = new StyleAtomTrie<string>();
    trie.insert(atomsOf('root'), LevelConstraint.none(), 'root');
    trie.insert(atomsOf('root', 'element'), LevelConstraint.none(), 'root.element');
    trie.insert(atomsOf('root', 'element').plus(StyleAtom.ofStereotype('foo')), LevelConstraint.none(), 'foo');

    const withFoo = StyleQuery.of3('root', 'element', 'classDiagram', 'class_').withStereotype('foo');
    // depth-first over the query's sorted atoms [class_, classDiagram, element, root, .foo]:
    // element → root (root.element) → .foo (foo), then root (root). Not insertion order.
    expect(trie.findMatching(withFoo)).toEqual(['root.element', 'foo', 'root']);

    const withoutFoo = StyleQuery.of3('root', 'element', 'classDiagram', 'class_');
    expect(trie.findMatching(withoutFoo)).toEqual(['root.element', 'root']);
  });

  it('entries on one path keep insertion order; the empty path matches every query', () => {
    const trie = new StyleAtomTrie<number>();
    trie.insert(atomsOf('node'), LevelConstraint.none(), 1);
    trie.insert(AtomArray.empty(), LevelConstraint.none(), 0);
    trie.insert(atomsOf('node'), LevelConstraint.none(), 2);
    expect(trie.findMatching(StyleQuery.of3('node'))).toEqual([0, 1, 2]);
    expect(trie.findMatching(StyleQuery.empty())).toEqual([0]);
  });

  it('checks the level constraint on each candidate (java:126-129)', () => {
    const trie = new StyleAtomTrie<string>();
    trie.insert(atomsOf('node'), LevelConstraint.of(2, false), 'depth2');
    trie.insert(atomsOf('node'), LevelConstraint.of(1, true), 'depth1*');
    trie.insert(atomsOf('node'), LevelConstraint.none(), 'any');
    expect(trie.findMatching(StyleQuery.of3('node').addLevel(2))).toEqual(['depth2', 'depth1*', 'any']);
    expect(trie.findMatching(StyleQuery.of3('node').addLevel(3))).toEqual(['depth1*', 'any']);
    expect(trie.findMatching(StyleQuery.of3('node').addLevel(3).addStar())).toEqual(['depth1*']);
    expect(trie.findMatching(StyleQuery.of3('node'))).toEqual(['any']);
  });
});
