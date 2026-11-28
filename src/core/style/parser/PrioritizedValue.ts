/**
 * PrioritizedValue — one property value with the priority it was merged in
 * at: a light value, a dark (`@media`) one, or both (PrioritizedValue.java:
 * 38-54). The parser-side counterpart of `DarkString`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java
 */

/**
 * Both light-only, both dark-only, or either already combined: the first
 * test of `mergeWith` (PrioritizedValue.java:116).
 */
function sameKindOrCombined(a: PrioritizedValue, b: PrioritizedValue): boolean {
  const bothLightOnly = a.getDark() === undefined && b.getDark() === undefined;
  return bothLightOnly || (a.getLight() === undefined && b.getLight() === undefined);
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:55 */
export class PrioritizedValue {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:57-65 */
  private constructor(
    private readonly light: string | undefined,
    private readonly dark: string | undefined,
    private readonly priority: number,
  ) {}

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:67-69 */
  static light(value: string, priority: number): PrioritizedValue {
    return new PrioritizedValue(value, undefined, priority);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:71-73 */
  static dark(value: string, priority: number): PrioritizedValue {
    return new PrioritizedValue(undefined, value, priority);
  }

  /** Undefined if never given a light declaration. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:75-78 */
  getLight(): string | undefined {
    return this.light;
  }

  /** Undefined if never given a dark (`@media`) declaration. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:80-83 */
  getDark(): string | undefined {
    return this.dark;
  }

  /** The light value if there is one, else the dark one. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:85-92 */
  getValue(): string | undefined {
    return this.light ?? this.dark;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:94-96 */
  getPriority(): number {
    return this.priority;
  }

  /**
   * Merges this incoming value with `existing`, as `DarkString#mergeWith`:
   * same kind (or either already combined) → strictly higher priority wins,
   * `existing` on a tie; light-only with dark-only → one value carrying
   * both, at the light side's priority.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:98-127
   */
  mergeWith(existing: PrioritizedValue | undefined): PrioritizedValue {
    if (existing === undefined) return this;

    if (sameKindOrCombined(this, existing)) return this.priority > existing.priority ? this : existing;

    if (this.dark === undefined && existing.light === undefined)
      return new PrioritizedValue(this.light, existing.dark, this.priority);

    if (existing.dark === undefined && this.light === undefined)
      return new PrioritizedValue(existing.light, this.dark, existing.priority);

    return this.priority > existing.priority ? this : existing;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:133-135 */
  shiftPriority(delta: number): PrioritizedValue {
    return new PrioritizedValue(this.light, this.dark, this.priority + delta);
  }

  /** Java prints a missing half as `null`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/PrioritizedValue.java:137-140 */
  toString(): string {
    return `${this.light ?? 'null'}/${this.dark ?? 'null'} (${String(this.priority)})`;
  }
}
