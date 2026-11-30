/**
 * RawSelector — one alternative name inside a (possibly comma-separated)
 * selector list, exactly as spelled in a .skin file; a purely syntactic
 * classification (RawSelector.java:40-49).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java
 */
import { retrieve, type SName } from '../SName.js';

/** `RawSelector.Kind`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:52-61 */
export type RawSelectorKind = 'NAME' | 'STEREOTYPE' | 'DEPTH' | 'UNKNOWN';

/** `Integer.parseInt`: optional sign, decimal digits, 32-bit range; `undefined` for a `NumberFormatException`. */
function parseJavaInt(s: string): number | undefined {
  if (!/^[+-]?\d+$/.test(s)) return undefined;
  const n = Number(s);
  return n > 2_147_483_647 || n < -2_147_483_648 ? undefined : n;
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:50 */
export class RawSelector {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:63-73 */
  private constructor(
    private readonly kind: RawSelectorKind,
    private readonly raw: string,
    private readonly sname: SName | undefined,
    private readonly depth: number,
  ) {}

  /** Classifies one already-trimmed token. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:75-93 */
  static classify(raw: string): RawSelector {
    if (raw.startsWith('.')) return new RawSelector('STEREOTYPE', raw, undefined, -1);

    if (raw.startsWith('depth(') && raw.endsWith(')')) {
      const depth = parseJavaInt(raw.substring('depth('.length, raw.length - 1).trim());
      // NumberFormatException: not a depth(...) selector after all (java:84-86)
      if (depth !== undefined) return new RawSelector('DEPTH', raw, undefined, depth);
    }

    const sname = retrieve(raw);
    if (sname === undefined) return new RawSelector('UNKNOWN', raw, undefined, -1);

    return new RawSelector('NAME', raw, sname, -1);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:95-97 */
  getKind(): RawSelectorKind {
    return this.kind;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:99-101 */
  getRaw(): string {
    return this.raw;
  }

  /** Defined only for `NAME`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:103-106 */
  getSName(): SName | undefined {
    return this.sname;
  }

  /** Meaningful only for `DEPTH`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:108-111 */
  getDepth(): number {
    return this.depth;
  }

  /**
   * A normalized key among siblings of the same kind, so `.Foo` and `.foo`
   * merge; not applicable to `NAME`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:113-131
   */
  canonicalOtherKey(): string {
    switch (this.kind) {
      case 'STEREOTYPE':
        return this.raw.substring(1).toLowerCase();
      case 'DEPTH':
        return `depth(${String(this.depth)})`;
      case 'UNKNOWN':
        return this.raw.toLowerCase();
      default:
        throw new Error(`Not applicable to ${this.kind}`);
    }
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawSelector.java:133-136 */
  toString(): string {
    return this.raw;
  }
}
