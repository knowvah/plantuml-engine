/**
 * AtomArray — an immutable, sorted, duplicate-free collection of
 * {@link StyleAtom}, backed by a plain array instead of a `TreeSet`
 * (AtomArray.java:42-71). The sort order is StyleAtom's natural order, so two
 * arrays built from the same atoms in any order hold an identical backing
 * array; adding an atom already present is a silent no-op, as `TreeSet.add`.
 *
 * Translation notes:
 * - `equals`/`hashCode` (`Arrays.equals`/`Arrays.hashCode`) are kept;
 *   {@link AtomArray.keyString} is the canonical JS `Map` key.
 * - `Arrays.binarySearch` is a local helper with the same return contract.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java
 */
import type { StyleAtom } from './StyleAtom.js';

const compare = (a: StyleAtom, b: StyleAtom): number => a.compareTo(b);

/**
 * `Arrays.binarySearch(Object[], Object)`: the index when found, else
 * `-(insertionPoint) - 1`.
 */
function binarySearch(data: readonly StyleAtom[], key: StyleAtom): number {
  let low = 0;
  let high = data.length - 1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    const cmp = data[mid]!.compareTo(key);
    if (cmp < 0) low = mid + 1;
    else if (cmp > 0) high = mid - 1;
    else return mid;
  }
  return -(low + 1);
}

/** Drops adjacent duplicates of an already sorted array, in place; returns the new size. */
function dedupSorted(sorted: StyleAtom[]): number {
  let size = 0;
  for (let i = 0; i < sorted.length; i++)
    if (size === 0 || sorted[size - 1]!.compareTo(sorted[i]!) !== 0) sorted[size++] = sorted[i]!;
  return size;
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:72 */
export class AtomArray implements Iterable<StyleAtom> {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:74-75 */
  private static readonly EMPTY = new AtomArray([]);

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:77-81 */
  private constructor(private readonly data: readonly StyleAtom[]) {}

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:83-86 */
  static empty(): AtomArray {
    return AtomArray.EMPTY;
  }

  /**
   * Every one of `atoms`, sorted and deduplicated; `atoms` is never modified.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:88-106
   */
  static of(...atoms: (StyleAtom | null | undefined)[]): AtomArray {
    if (atoms.length === 0) return AtomArray.EMPTY;

    const sorted: StyleAtom[] = [];
    for (const atom of atoms) {
      if (atom === null || atom === undefined) throw new Error('atom');
      sorted.push(atom);
    }
    sorted.sort(compare);
    sorted.length = dedupSorted(sorted);
    return new AtomArray(sorted);
  }

  /**
   * The three upstream arities: `plus(atom)` (java:108-119) binary-search
   * inserts; `plus(a1, a2)` (java:121-125) and `plus(a1, a2, a3)`
   * (java:127-138) sort and dedup, then merge.
   */
  plus(atom1: StyleAtom, atom2?: StyleAtom, atom3?: StyleAtom): AtomArray {
    if (atom2 === undefined) return this.plusOne(atom1);
    const sorted = atom3 === undefined ? [atom1, atom2] : [atom1, atom2, atom3];
    sorted.sort(compare);
    sorted.length = dedupSorted(sorted);
    return this.plusSorted(sorted);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:108-119 */
  private plusOne(atom: StyleAtom): AtomArray {
    const found = binarySearch(this.data, atom);
    if (found >= 0) return this;

    const insertAt = -found - 1;
    return new AtomArray([...this.data.slice(0, insertAt), atom, ...this.data.slice(insertAt)]);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:140-146 */
  plusAll(other: AtomArray | undefined): AtomArray {
    if (other === undefined || other.isEmpty()) return this;
    if (this.isEmpty()) return other;

    return this.plusSorted(other.data);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:148-171 */
  private plusSorted(newAtoms: readonly StyleAtom[]): AtomArray {
    const data = this.data;
    const merged: StyleAtom[] = [];
    let i = 0;
    let j = 0;
    while (i < data.length && j < newAtoms.length) {
      const cmp = data[i]!.compareTo(newAtoms[j]!);
      if (cmp < 0) merged.push(data[i++]!);
      else if (cmp > 0) merged.push(newAtoms[j++]!);
      else {
        merged.push(data[i++]!);
        j++;
      }
    }
    while (i < data.length) merged.push(data[i++]!);
    while (j < newAtoms.length) merged.push(newAtoms[j++]!);

    return new AtomArray(merged);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:173-175 */
  contains(atom: StyleAtom | undefined): boolean {
    return atom !== undefined && binarySearch(this.data, atom) >= 0;
  }

  /**
   * Every SName atom sorts before every stereotype atom, so the last element
   * settles it.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:177-184
   */
  hasStereotype(): boolean {
    return this.data.length > 0 && !this.data[this.data.length - 1]!.isName();
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:186-188 */
  size(): number {
    return this.data.length;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:190-192 */
  isEmpty(): boolean {
    return this.data.length === 0;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:194-197 */
  get(index: number): StyleAtom {
    return this.data[index]!;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:199-216 */
  [Symbol.iterator](): Iterator<StyleAtom> {
    return this.data[Symbol.iterator]();
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:218-223 */
  equals(obj: unknown): boolean {
    if (!(obj instanceof AtomArray)) return false;
    if (this.data.length !== obj.data.length) return false;
    return this.data.every((atom, i) => atom.equals(obj.data[i]));
  }

  /** `Arrays.hashCode(Object[])`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:225-228 */
  hashCode(): number {
    let result = 1;
    for (const atom of this.data) result = (Math.imul(31, result) + atom.hashCode()) | 0;
    return result;
  }

  /** Port-only canonical key: equal exactly when {@link equals} holds. */
  keyString(): string {
    return this.data.map((atom) => atom.keyString()).join(' ');
  }

  /** `Arrays.toString`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/AtomArray.java:230-233 */
  toString(): string {
    return `[${this.data.map((atom) => atom.toString()).join(', ')}]`;
  }
}
