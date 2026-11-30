/**
 * StyleAtom — one "tag" a style declaration or a query element can carry,
 * under a single total order so a {@link StyleAtomTrie} indexes both
 * families together: an {@link SName} (compared by ordinal, the SNAMES
 * declaration order) or a stereotype name (compared lexicographically).
 * SName atoms always sort before stereotype atoms (StyleAtom.java:38-47).
 *
 * Translation notes:
 * - SName atoms are interned, one per SName, as upstream (`BY_SNAME`,
 *   StyleAtom.java:57-67), so `===` answers for them.
 * - `hashCode` is kept (ordinal / Java `String#hashCode`); JS maps key on
 *   {@link StyleAtom.keyString} instead.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java
 */
import { SNAMES } from './SName.js';
import type { SName } from './SName.js';

/** `SName.ordinal()`: the index in SNAMES (SName.java declaration order). */
const ORDINAL: ReadonlyMap<SName, number> = new Map(SNAMES.map((sname, i) => [sname, i]));

/** `SName.ordinal()`; every SName is in ORDINAL by construction. */
function ordinal(sname: SName): number {
  return ORDINAL.get(sname) as number;
}

/** Java `String#compareTo`: UTF-16 code-unit order, as JS `<` on strings. */
function compareJavaStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** Java `String#hashCode`: `s[0]*31^(n-1) + … + s[n-1]`, in 32-bit int arithmetic. */
function javaStringHashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

/**
 * Lower-cases `name` and drops every `_`/`.` in it, kept in sync with the
 * legacy `StyleSignature` cleaning so a raw stereotype and a cleaned one end
 * up the same atom.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:95-110
 */
function clean(name: string): string {
  let sb = '';
  for (let i = 0; i < name.length; i++) {
    const c = name.charAt(i);
    if (c !== '_' && c !== '.') sb += c.toLowerCase();
  }
  return sb;
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:48 */
export class StyleAtom {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:57-67 */
  private static readonly BY_SNAME: ReadonlyMap<SName, StyleAtom> = new Map(
    SNAMES.map((sname) => [sname, new StyleAtom(sname, undefined)]),
  );

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:69-75 */
  private constructor(
    private readonly sname: SName | undefined,
    private readonly stereotype: string | undefined,
  ) {}

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:77-81 */
  static of(sname: SName): StyleAtom {
    const atom = StyleAtom.BY_SNAME.get(sname);
    if (atom === undefined) throw new Error('sname');
    return atom;
  }

  /**
   * The stereotype text without its leading dot, already lower-cased.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:83-88
   */
  static ofStereotype(stereotype: string): StyleAtom {
    return new StyleAtom(undefined, clean(stereotype));
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:112-114 */
  isName(): boolean {
    return this.sname !== undefined;
  }

  /** Defined only when {@link isName} is true. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:116-119 */
  getSName(): SName | undefined {
    return this.sname;
  }

  /** Defined only when {@link isName} is false. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:121-124 */
  getStereotype(): string | undefined {
    return this.stereotype;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:126-135 */
  compareTo(other: StyleAtom): number {
    if (this.sname !== undefined && other.sname !== undefined) return ordinal(this.sname) - ordinal(other.sname);
    if (this.sname !== undefined) return -1;
    if (other.sname !== undefined) return 1;
    return compareJavaStrings(String(this.stereotype), String(other.stereotype));
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:137-150 */
  equals(obj: unknown): boolean {
    if (this === obj) return true;
    if (!(obj instanceof StyleAtom)) return false;
    if (this.sname !== undefined) return this.sname === obj.sname;
    return obj.sname === undefined && this.stereotype === obj.stereotype;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:152-159 */
  hashCode(): number {
    return this.sname !== undefined ? ordinal(this.sname) : javaStringHashCode(String(this.stereotype));
  }

  /**
   * Port-only canonical key for JS `Map`s: equal exactly when {@link equals}
   * holds (`toString` already is: an SName never starts with a dot).
   */
  keyString(): string {
    return this.toString();
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleAtom.java:161-164 */
  toString(): string {
    return this.sname ?? `.${this.stereotype ?? ''}`;
  }
}
