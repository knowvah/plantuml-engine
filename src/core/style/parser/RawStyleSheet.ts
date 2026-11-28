/**
 * RawStyleSheet — the literal result of parsing one .skin file: the CSS
 * variables (`--name: value;`, keyed without `--`) and the top-level blocks
 * in file order, `var(--name)` already substituted (RawStyleSheet.java:41-52).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleSheet.java
 */
import type { RawStyleRule } from './RawStyleRule.js';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleSheet.java:53 */
export class RawStyleSheet {
  /** Package-private upstream. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleSheet.java:55-61 */
  constructor(
    private readonly variables: ReadonlyMap<string, string>,
    private readonly rules: readonly RawStyleRule[],
  ) {}

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleSheet.java:63-66 */
  getVariables(): ReadonlyMap<string, string> {
    return this.variables;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleSheet.java:68-71 */
  getRules(): readonly RawStyleRule[] {
    return this.rules;
  }

  /** Java `Map#toString`: `{k=v, …}`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/RawStyleSheet.java:73-79 */
  toString(): string {
    const vars = [...this.variables].map(([k, v]) => `${k}=${v}`).join(', ');
    return `variables={${vars}}\n${this.rules.map((rule) => rule.toString()).join('')}`;
  }
}
