/**
 * StyleQuery — what a {@link StyleAtomTrie} is asked to resolve: the
 * element's tags (its {@link SName} set plus any stereotypes) and its
 * {@link LevelConstraint} (StyleQuery.java:48-55). Immutable: every
 * `with*`/`add*` returns a new query.
 *
 * Translation notes:
 * - Java's overloads (`withStereotype(String)`/`(Stereotype)`, `add` with
 *   1-3 names, `mergeWith(StyleQuery)`/`(List<Style>)`) are single methods
 *   dispatching on argument shape.
 * - `equals`/`hashCode` are kept; {@link StyleQuery.keyString} is the
 *   canonical JS `Map` key, equal exactly when `equals` holds.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java
 */
import { AtomArray } from './AtomArray.js';
import { LevelConstraint } from './LevelConstraint.js';
import type { SName } from './SName.js';
import { StyleAtom } from './StyleAtom.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { GUILLEMET_NONE } from '../stereo/StereotypeDecoration.js';
import type { Stereostyles } from '../abel/Stereostyles.js';
import type { Url } from '../url/Url.js';

/** The one member of `Style` that `mergeWith(List<Style>)` reads (StyleQuery.java:199-205). */
interface QueriedStyle {
  getQuery(): StyleQuery;
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:56 */
export class StyleQuery {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:58-64 */
  private constructor(
    private readonly atoms: AtomArray,
    private readonly levelConstraint: LevelConstraint,
  ) {}

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:66-71 */
  static of3(...names: SName[]): StyleQuery {
    let atoms = AtomArray.empty();
    for (const name of names) atoms = atoms.plus(StyleAtom.of(name));
    return new StyleQuery(atoms, LevelConstraint.none());
  }

  /** No tag, no depth constraint. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:73-76 */
  static empty(): StyleQuery {
    return StyleQuery.of3();
  }

  /**
   * `withStereotype(String)` (java:78-93) adds one cleaned stereotype atom;
   * `withStereotype(Stereotype)` (java:95-107) folds in every
   * `getLabels(Guillemet.NONE)` label, identity for `null` or a stereotype
   * with no style names.
   */
  withStereotype(stereotype: string | Stereotype | undefined): StyleQuery {
    if (typeof stereotype === 'string')
      return new StyleQuery(this.atoms.plus(StyleAtom.ofStereotype(stereotype)), this.levelConstraint);

    if (stereotype === undefined || stereotype.getStyleNames().length === 0) return this;
    const labels = stereotype.getLabels(GUILLEMET_NONE);
    return labels.reduce<StyleQuery>((result, s) => result.withStereotype(s), this);
  }

  /**
   * As {@link withStereotype}, plus the special `stereotype` SName: resolves
   * the CSS-class-like rule for the stereotype itself.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:109-129
   */
  forStereotypeItself(stereo: Stereotype | undefined): StyleQuery {
    if (stereo === undefined || stereo.getStyleNames().length === 0) return this;

    const labels = stereo.getLabels(GUILLEMET_NONE);
    if (labels.length === 0) return this;

    const withStereotypeTag = this.atoms.plus(StyleAtom.of('stereotype'));
    const result = new StyleQuery(withStereotypeTag, this.levelConstraint);
    return labels.reduce<StyleQuery>((r, name) => r.withStereotype(name), result);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:131-144 */
  withStereostyles(stereostyles: Stereostyles): StyleQuery {
    if (stereostyles.isEmpty()) return this;
    return stereostyles.getStyleNames().reduce<StyleQuery>((result, name) => result.withStereotype(name), this);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:146-153 */
  addLevel(level: number): StyleQuery {
    return new StyleQuery(this.atoms, LevelConstraint.of(level, this.levelConstraint.isStar()));
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:155-163 */
  addStar(): StyleQuery {
    return new StyleQuery(this.atoms, LevelConstraint.of(this.levelConstraint.getLevel(), true));
  }

  /** The 1-, 2- and 3-name overloads. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:165-176 */
  add(name1: SName, name2?: SName, name3?: SName): StyleQuery {
    const atom2 = name2 === undefined ? undefined : StyleAtom.of(name2);
    const atom3 = name3 === undefined ? undefined : StyleAtom.of(name3);
    return new StyleQuery(this.atoms.plus(StyleAtom.of(name1), atom2, atom3), this.levelConstraint);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:178-183 */
  addSNames(...names: SName[]): StyleQuery {
    let result = this.atoms;
    for (const name of names) result = result.plus(StyleAtom.of(name));
    return new StyleQuery(result, this.levelConstraint);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:185-190 */
  addClickable(url: Url | undefined): StyleQuery {
    if (url === undefined) return this;
    return new StyleQuery(this.atoms.plus(StyleAtom.of('clickable')), this.levelConstraint);
  }

  /**
   * `mergeWith(StyleQuery)` (java:192-203, package-private): every atom of
   * both, deepest level, starred if either is. `mergeWith(List<Style>)`
   * (java:205-215): this query unioned in turn with each style's query.
   */
  mergeWith(other: StyleQuery | readonly QueriedStyle[]): StyleQuery {
    if (other instanceof StyleQuery) {
      const result = this.atoms.plusAll(other.atoms);
      const mergedLevel = Math.max(this.levelConstraint.getLevel(), other.levelConstraint.getLevel());
      const mergedStar = this.levelConstraint.isStar() || other.levelConstraint.isStar();
      return new StyleQuery(result, LevelConstraint.of(mergedLevel, mergedStar));
    }
    return other.reduce<StyleQuery>((result, style) => result.mergeWith(style.getQuery()), this);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:217-225 */
  hasStereotype(): boolean {
    return this.atoms.hasStereotype();
  }

  /** Package-private upstream. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:227-229 */
  getAtoms(): AtomArray {
    return this.atoms;
  }

  /** Package-private upstream. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:231-233 */
  getLevelConstraint(): LevelConstraint {
    return this.levelConstraint;
  }

  /**
   * Every stereotype atom, in ascending order.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:235-245
   */
  getStereotypes(): ReadonlySet<string> {
    const result = new Set<string>();
    for (const atom of this.atoms) if (!atom.isName()) result.add(String(atom.getStereotype()));
    return result;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:247-253 */
  equals(obj: unknown): boolean {
    if (!(obj instanceof StyleQuery)) return false;
    return this.atoms.equals(obj.atoms) && this.levelConstraint.equals(obj.levelConstraint);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:255-258 */
  hashCode(): number {
    return (Math.imul(this.atoms.hashCode(), 31) + this.levelConstraint.hashCode()) | 0;
  }

  /** Port-only canonical key: equal exactly when {@link equals} holds. */
  keyString(): string {
    return `${this.atoms.keyString()}|${this.levelConstraint.toString()}`;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleQuery.java:260-263 */
  toString(): string {
    return `${this.atoms.toString()} ${this.levelConstraint.toString()}`;
  }
}
