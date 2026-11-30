/**
 * LevelConstraint — the `depth(n)` / `*` side of a style declaration or
 * query, used on both sides of a match exactly as the legacy
 * the pre-c9d62097ff5 `matchAllImpl` used its level/star pair
 * (LevelConstraint.java:38-72): on a declaration, `star` turns `depth(n)`
 * into "this level or deeper"; on a query, `star` marks an
 * ancestor-inheritance lookup, which only starred declarations satisfy.
 *
 * Translation note: upstream encodes the accepted levels as a `long`
 * bitmask (`acceptedLevelsMask`, java:113-122). JS bitwise operators are
 * 32-bit, so {@link LevelConstraint.matches} tests the same set
 * arithmetically: one bit `1L << n` ⇔ `level === n`; every bit from `n`
 * upward `-1L << n` ⇔ `level >= n` (levels are 0..63, java:96-97).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java
 */

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:73 */
export class LevelConstraint {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:75 */
  static readonly NO_LEVEL = -1;
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:76 */
  private static readonly NONE = new LevelConstraint(LevelConstraint.NO_LEVEL, false);
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:77 */
  private static readonly NONE_STAR = new LevelConstraint(LevelConstraint.NO_LEVEL, true);

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:82-85 */
  private constructor(
    private readonly level: number,
    private readonly star: boolean,
  ) {}

  /** No `depth(n)` constraint: matches at any level. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:87-90 */
  static none(): LevelConstraint {
    return LevelConstraint.NONE;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:92-98 */
  static of(level: number, star: boolean): LevelConstraint {
    if (level === LevelConstraint.NO_LEVEL) return star ? LevelConstraint.NONE_STAR : LevelConstraint.NONE;
    if (level < 0 || level >= 64) throw new Error(`depth level out of range (must be 0..63): ${String(level)}`);
    return new LevelConstraint(level, star);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:100-102 */
  getLevel(): number {
    return this.level;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:104-106 */
  hasLevel(): boolean {
    return this.level !== LevelConstraint.NO_LEVEL;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:108-110 */
  isStar(): boolean {
    return this.star;
  }

  /**
   * Whether this constraint, read as a declaration, accepts a query at
   * `queryLevel`: the `acceptedLevelsMask() & (1L << queryLevel)` test.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:113-122
   */
  private acceptsLevel(queryLevel: number): boolean {
    if (!this.hasLevel()) return true;
    return this.star ? queryLevel >= this.level : queryLevel === this.level;
  }

  /**
   * True if `declaration` matches `query`, per the pre-c9d62097ff5 `matchAllImpl`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:124-141
   */
  static matches(declaration: LevelConstraint, query: LevelConstraint): boolean {
    if (declaration.hasLevel()) {
      if (!query.hasLevel()) return false;
      if (!declaration.acceptsLevel(query.level)) return false;
    }

    if (query.star && !declaration.star) return false;

    return true;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:143-149 */
  equals(obj: unknown): boolean {
    if (!(obj instanceof LevelConstraint)) return false;
    return this.level === obj.level && this.star === obj.star;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:151-154 */
  hashCode(): number {
    return this.level * 2 + (this.star ? 1 : 0);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/LevelConstraint.java:156-160 */
  toString(): string {
    if (!this.hasLevel()) return this.star ? '*' : '';
    return `depth(${String(this.level)})${this.star ? '*' : ''}`;
  }
}
