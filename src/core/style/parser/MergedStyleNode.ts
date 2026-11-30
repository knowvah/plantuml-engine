/**
 * MergedStyleNode — one node of the canonical, merged style tree: at most one
 * node per (selector name, `*`-or-not) pair at a level (MergedStyleNode.java:
 * 47-90). Building it from a {@link RawStyleSheet} expands comma lists into
 * independent nodes and folds repeated declarations of the same path and
 * `*`-ness (last property wins, children accumulate). A plain and a starred
 * declaration of one name stay two slots. `@media` content folds into the
 * same node as a dark {@link PrioritizedValue}.
 *
 * Translation notes:
 * - `EnumMap<SName|PName, …>` → `Map` kept in ordinal order with
 *   {@link enumMapPut}: iteration order is part of the flattened load order.
 * - `IdentityHashMap<RawStyleRule, …>` → `Map` keyed by object identity.
 * - Mutable while merging (`mergeRule`, `mergeAll`), as upstream.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java
 */
import type { AutomaticCounter } from '../AutomaticCounter.js';
import { enumMapPut } from '../enum-map.js';
import { PNAMES, type PName } from '../PName.js';
import { SNAMES, type SName } from '../SName.js';
import { PrioritizedValue } from './PrioritizedValue.js';
import type { RawSelector, RawSelectorKind } from './RawSelector.js';
import type { RawStyleRule } from './RawStyleRule.js';
import type { RawStyleSheet } from './RawStyleSheet.js';

type OwnValuesCache = Map<RawStyleRule, Map<PName, PrioritizedValue>>;

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:91 */
export class MergedStyleNode {
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:97 */
  private readonly namedChildren = new Map<SName, MergedStyleNode>();
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:98-99 */
  private readonly starredNamedChildren = new Map<SName, MergedStyleNode>();
  /** `LinkedHashMap`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:100 */
  private readonly otherChildren = new Map<string, MergedStyleNode>();
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:101 */
  private readonly starredOtherChildren = new Map<string, MergedStyleNode>();
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:102 */
  private readonly otherChildKinds = new Map<string, RawSelectorKind>();
  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:103 */
  private readonly properties = new Map<PName, PrioritizedValue>();

  /** Whether the selector that led here carried a `*`. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:105-117 */
  private constructor(private readonly star: boolean) {}

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:119-121 */
  static newTopLevelContainer(): MergedStyleNode {
    return new MergedStyleNode(false);
  }

  /**
   * Merges one raw declaration, recursively, into this node (its parent
   * selector). `counter` must be the same across one sheet; `dark` says the
   * rule sits inside an `@media` block.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:123-148
   */
  mergeRule(rule: RawStyleRule, counter: AutomaticCounter, dark: boolean): void {
    this.mergeRuleCached(rule, counter, dark, new Map());
  }

  /**
   * Every top-level rule of `raw`; an `@media` block's children go to the
   * dark half, its condition text is not inspected.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:150-175
   */
  mergeAll(raw: RawStyleSheet, counter: AutomaticCounter): void {
    for (const rule of raw.getRules()) {
      if (!rule.isMediaBlock()) {
        this.mergeRule(rule, counter, false);
        continue;
      }
      for (const nested of rule.getChildren()) this.mergeRule(nested, counter, true);
    }
  }

  /**
   * `ownValuesCache` draws each property of one raw rule its priority once,
   * however many comma alternatives revisit it.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:177-217
   */
  private mergeRuleCached(rule: RawStyleRule, counter: AutomaticCounter, dark: boolean, cache: OwnValuesCache): void {
    if (rule.isMediaBlock()) throw new Error('An @media block is not a selector; merge its children instead');

    const ownValues = MergedStyleNode.ownValuesOf(rule, counter, dark, cache);

    for (const selector of rule.getSelectors()) {
      const child = this.getOrCreateChild(selector, rule.isStar());
      for (const [key, value] of ownValues)
        enumMapPut(child.properties, PNAMES, key, value.mergeWith(child.properties.get(key)));
      for (const nested of rule.getChildren()) child.mergeRuleCached(nested, counter, dark, cache);
    }
  }

  /**
   * Priorities drawn in the rule's file order; the map itself is an `EnumMap`.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:202-209
   */
  private static ownValuesOf(
    rule: RawStyleRule,
    counter: AutomaticCounter,
    dark: boolean,
    cache: OwnValuesCache,
  ): Map<PName, PrioritizedValue> {
    const cached = cache.get(rule);
    if (cached !== undefined) return cached;

    const ownValues = new Map<PName, PrioritizedValue>();
    for (const [key, value] of rule.getProperties()) {
      const priority = counter.getNextInt();
      enumMapPut(
        ownValues,
        PNAMES,
        key,
        dark ? PrioritizedValue.dark(value, priority) : PrioritizedValue.light(value, priority),
      );
    }
    cache.set(rule, ownValues);
    return ownValues;
  }

  /** `star` picks the child slot. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:219-247 */
  private getOrCreateChild(selector: RawSelector, star: boolean): MergedStyleNode {
    const sname = selector.getSName();
    if (selector.getKind() === 'NAME' && sname !== undefined) {
      const children = star ? this.starredNamedChildren : this.namedChildren;
      let child = children.get(sname);
      if (child === undefined) {
        child = new MergedStyleNode(star);
        enumMapPut(children, SNAMES, sname, child);
      }
      return child;
    }

    const key = selector.canonicalOtherKey();
    const children = star ? this.starredOtherChildren : this.otherChildren;
    let child = children.get(key);
    if (child === undefined) {
      child = new MergedStyleNode(star);
      children.set(key, child);
      this.otherChildKinds.set(key, selector.getKind());
    }
    return child;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:249-257 */
  getOtherChildKind(canonicalKey: string): RawSelectorKind | undefined {
    return this.otherChildKinds.get(canonicalKey);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:259-262 */
  getNamedChildren(): ReadonlyMap<SName, MergedStyleNode> {
    return this.namedChildren;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:264-272 */
  getStarredNamedChildren(): ReadonlyMap<SName, MergedStyleNode> {
    return this.starredNamedChildren;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:274-277 */
  getOtherChildren(): ReadonlyMap<string, MergedStyleNode> {
    return this.otherChildren;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:279-282 */
  getStarredOtherChildren(): ReadonlyMap<string, MergedStyleNode> {
    return this.starredOtherChildren;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:284-291 */
  getProperties(): ReadonlyMap<PName, PrioritizedValue> {
    return this.properties;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:293-295 */
  getProperty(name: PName): PrioritizedValue | undefined {
    return this.properties.get(name);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:297-299 */
  isStar(): boolean {
    return this.star;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:301-306 */
  toString(): string {
    const sb: string[] = [];
    this.print(sb, 0);
    return sb.join('');
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/parser/MergedStyleNode.java:308-317 */
  private print(sb: string[], indent: number): void {
    const pad = '  '.repeat(indent);
    for (const [key, value] of this.properties) sb.push(`${pad}${key} = ${value.toString()}\n`);
    for (const children of [
      this.namedChildren,
      this.starredNamedChildren,
      this.otherChildren,
      this.starredOtherChildren,
    ])
      for (const [key, child] of children as ReadonlyMap<string, MergedStyleNode>) {
        sb.push(`${pad}[${key}${child.star ? ' *' : ''}] {\n`);
        child.print(sb, indent + 1);
        sb.push(`${pad}}\n`);
      }
  }
}
