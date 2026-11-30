/**
 * StyleAtomTrie — a set-trie: every declaration is stored under the sorted
 * path of {@link StyleAtom} it requires, and {@link StyleAtomTrie.findMatching}
 * walks it once to return every declaration whose required atom set is a
 * subset of the query's (StyleAtomTrie.java:43-58). `depth(n)`/`*` play no
 * part in the atom alphabet: each stored entry carries its own
 * {@link LevelConstraint}, checked as a side-condition.
 *
 * Result order is the walk's: depth-first over the query's atoms in
 * ascending order, each node's own entries (in insertion order) before its
 * children. It is NOT global insertion order (StyleAtomTrie.java:104-109).
 *
 * Translation note: `HashMap<StyleAtom, TrieNode>` → `Map<string, TrieNode>`
 * keyed by {@link StyleAtom.keyString}; only point lookups, never iterated
 * (StyleAtomTrie.java:63-68), so map order is unobservable.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtomTrie.java
 */
import type { AtomArray } from './AtomArray.js';
import { LevelConstraint } from './LevelConstraint.js';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtomTrie.java:62-71 */
interface TrieNode<T> {
  readonly children: Map<string, TrieNode<T>>;
  readonly rulesHere: Stored<T>[];
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtomTrie.java:73-81 */
interface Stored<T> {
  readonly levelConstraint: LevelConstraint;
  readonly payload: T;
}

/** What {@link StyleAtomTrie.findMatching} reads of a query (`StyleQuery`'s package-private getters). */
export interface TrieQuery {
  getAtoms(): AtomArray;
  getLevelConstraint(): LevelConstraint;
}

const newNode = <T>(): TrieNode<T> => ({ children: new Map(), rulesHere: [] });

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtomTrie.java:59 */
export class StyleAtomTrie<T> {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtomTrie.java:61 */
  private readonly root: TrieNode<T> = newNode();

  /**
   * Stores `payload` under `atoms` (sorted, duplicate-free by construction),
   * matched later only against a query whose level constraint it accepts.
   * Mutates the trie in place, as upstream.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtomTrie.java:86-107
   */
  insert(atoms: AtomArray, levelConstraint: LevelConstraint, payload: T): void {
    let current = this.root;
    for (let i = 0; i < atoms.size(); i++) {
      const key = atoms.get(i).keyString();
      let child = current.children.get(key);
      if (child === undefined) {
        child = newNode();
        current.children.set(key, child);
      }
      current = child;
    }
    current.rulesHere.push({ levelConstraint, payload });
  }

  /**
   * Every stored payload whose atoms are all in `query`'s and whose level
   * constraint accepts the query's, in walk order; no merge, no ranking.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtomTrie.java:109-121
   */
  findMatching(query: TrieQuery): T[] {
    const result: T[] = [];
    StyleAtomTrie.collect(this.root, query.getAtoms(), 0, query.getLevelConstraint(), result);
    return result;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtomTrie.java:123-137 */
  private static collect<T>(
    node: TrieNode<T>,
    queryAtoms: AtomArray,
    fromIndex: number,
    queryLevel: LevelConstraint,
    result: T[],
  ): void {
    for (const stored of node.rulesHere)
      if (LevelConstraint.matches(stored.levelConstraint, queryLevel)) result.push(stored.payload);

    for (let i = fromIndex; i < queryAtoms.size(); i++) {
      const child = node.children.get(queryAtoms.get(i).keyString());
      if (child !== undefined) StyleAtomTrie.collect(child, queryAtoms, i + 1, queryLevel, result);
    }
  }
}
