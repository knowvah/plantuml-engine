/**
 * RawStyleRule — one `selector { ... }` block exactly as written: its
 * selector alternatives (or an `@media` block's raw condition), the
 * properties declared directly in it, and its nested blocks. A literal,
 * unmerged reading (RawStyleRule.java:46-57). Mutable while the parser
 * builds it (`putProperty`, `addChild`), as upstream.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java
 */
import type { PName } from '../PName.js';
import type { RawSelector } from './RawSelector.js';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:58 */
export class RawStyleRule {
  /** `LinkedHashMap`: file order, a re-put keeps its slot. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:63 */
  private readonly properties = new Map<PName, string>();
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:64 */
  private readonly children: RawStyleRule[] = [];

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:66-70 */
  private constructor(
    private readonly selectors: readonly RawSelector[],
    private readonly star: boolean,
    private readonly mediaCondition: string | undefined,
  ) {}

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:72-74 */
  static forSelectors(selectors: readonly RawSelector[], star: boolean): RawStyleRule {
    return new RawStyleRule(selectors, star, undefined);
  }

  /** `rawCondition` is the at-rule header, e.g. `media (prefers-color-scheme:dark)`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:76-79 */
  static forMedia(rawCondition: string): RawStyleRule {
    return new RawStyleRule([], false, rawCondition);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:81-83 */
  isMediaBlock(): boolean {
    return this.mediaCondition !== undefined;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:85-88 */
  getMediaCondition(): string | undefined {
    return this.mediaCondition;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:90-93 */
  getSelectors(): readonly RawSelector[] {
    return this.selectors;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:95-98 */
  isStar(): boolean {
    return this.star;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:100-102 */
  putProperty(name: PName, value: string): void {
    this.properties.set(name, value);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:104-107 */
  getProperties(): ReadonlyMap<PName, string> {
    return this.properties;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:109-111 */
  addChild(child: RawStyleRule): void {
    this.children.push(child);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:113-115 */
  getChildren(): readonly RawStyleRule[] {
    return this.children;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:117-122 */
  toString(): string {
    const sb: string[] = [];
    this.print(sb, 0);
    return sb.join('');
  }

  /** `sb.append(selectors)` prints a Java `List`: `[a, b]`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleRule.java:124-142 */
  private print(sb: string[], indent: number): void {
    const pad = '  '.repeat(indent);
    sb.push(pad);
    if (this.mediaCondition !== undefined) sb.push(`@${this.mediaCondition}`);
    else sb.push(`[${this.selectors.join(', ')}]${this.star ? ' *' : ''}`);
    sb.push(' {\n');
    for (const [key, value] of this.properties) sb.push(`${pad}  ${key} = ${value}\n`);
    for (const child of this.children) child.print(sb, indent + 1);
    sb.push(`${pad}}\n`);
  }
}
