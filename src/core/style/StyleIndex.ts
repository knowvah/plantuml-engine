/**
 * StyleIndex — every loaded {@link Style}, indexed by its query's atoms in a
 * {@link StyleAtomTrie}, so a query visits only the declarations that can match it.
 *
 * Immutable, as upstream (StyleIndex.java:61-64): {@link StyleIndex.withLoaded} and
 * {@link StyleIndex.withMuted} return a new index, so a builder cloned from a cached skin never
 * leaks a later diagram's `<style>` into the cached instance.
 *
 * Translation notes:
 * - `ConcurrentHashMap<StyleQuery, Style>` → `Map<string, Style>` keyed by
 *   {@link StyleQuery.keyString} (equal exactly when `StyleQuery#equals` holds).
 * - `sharedMergedStyleCache` lives on the index instance, never at module level; it holds
 *   stereotype-free queries only (java:91-101). Stereotyped queries go to the caller's
 *   per-diagram cache. JS is single-threaded, so the lazy trie and the caches need no locking;
 *   the caches are only ever filled, never invalidated, which is sound because the index is
 *   immutable (java:86-89).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:66-236
 */
import { MergeStrategy } from './MergeStrategy.js';
import type { Style } from './Style.js';
import { StyleAtomTrie } from './StyleAtomTrie.js';
import type { StyleQuery } from './StyleQuery.js';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:66 */
export class StyleIndex {
  /** @see StyleIndex.java:68 */
  private static readonly EMPTY = new StyleIndex([]);

  /** Lazily built on the first query (StyleIndex.java:72-78). */
  private trieCache: StyleAtomTrie<Style> | undefined;

  /** Stereotype-free merged styles, by query key. @see StyleIndex.java:80-102 */
  private readonly sharedMergedStyleCache = new Map<string, Style>();

  /** @see StyleIndex.java:104-106 */
  private constructor(private readonly allStyles: readonly Style[]) {}

  /** @see StyleIndex.java:108-110 */
  static empty(): StyleIndex {
    return StyleIndex.EMPTY;
  }

  /**
   * A new index with `newStyle` folded into the entry of the exact same query, else appended
   * (StyleIndex.java:112-129 explains why the fold happens at load time).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:130-135
   */
  withLoaded(newStyle: Style): StyleIndex {
    const updated = [...this.allStyles];
    mergeOrAppend(updated, newStyle);
    return new StyleIndex(updated);
  }

  /** Each style folded in turn, as {@link withLoaded}; `this` for none. @see StyleIndex.java:143-152 */
  withMuted(newStyles: Iterable<Style>): StyleIndex {
    const added = [...newStyles];
    if (added.length === 0) return this;

    const updated = [...this.allStyles];
    for (const modifiedStyle of added) mergeOrAppend(updated, modifiedStyle);
    return new StyleIndex(updated);
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:171-182 */
  private trie(): StyleAtomTrie<Style> {
    let result = this.trieCache;
    if (result === undefined) {
      result = new StyleAtomTrie<Style>();
      for (const style of this.allStyles) {
        const asDeclaration = style.getQuery();
        result.insert(asDeclaration.getAtoms(), asDeclaration.getLevelConstraint(), style);
      }
      this.trieCache = result;
    }
    return result;
  }

  /** Every loaded style whose query is a subset of `query`'s, in trie walk order. @see StyleIndex.java:183-189 */
  findMatching(query: StyleQuery): readonly Style[] {
    return this.trie().findMatching(query);
  }

  /**
   * The merged style for `query`, memoised: on this index for a stereotype-free query, in
   * `perDiagramCache` otherwise. `undefined` (uncached) when nothing matches (java:207-212).
   * Package-private upstream.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:191-218
   */
  getMergedStyle(query: StyleQuery, perDiagramCache: Map<string, Style>): Style | undefined {
    const cache = query.hasStereotype() ? perDiagramCache : this.sharedMergedStyleCache;
    const key = query.keyString();

    const cached = cache.get(key);
    if (cached !== undefined) return cached;

    const computed = this.computeMergedStyle(query);
    if (computed !== undefined) cache.set(key, computed);

    return computed;
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:220-229 */
  private computeMergedStyle(query: StyleQuery): Style | undefined {
    let mergedStyle: Style | undefined;
    for (const style of this.findMatching(query))
      mergedStyle =
        mergedStyle === undefined ? style : mergedStyle.mergeWith(style, MergeStrategy.OVERWRITE_EXISTING_VALUE);
    return mergedStyle;
  }

  /** Every style ever loaded or muted into this index, in that order. @see StyleIndex.java:231-234 */
  getAllStyles(): readonly Style[] {
    return this.allStyles;
  }
}

/**
 * `newStyle` merged in place into the element of `list` with the exact same query (keeping its
 * position, as `LinkedHashMap#put` on an existing key), else appended. Mutates `list`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:154-169
 */
function mergeOrAppend(list: Style[], newStyle: Style): void {
  const signature = newStyle.getQuery();
  for (let i = 0; i < list.length; i++) {
    const existing = list[i] as Style;
    if (existing.getQuery().equals(signature)) {
      list[i] = existing.mergeWith(newStyle, MergeStrategy.OVERWRITE_EXISTING_VALUE);
      return;
    }
  }
  list.push(newStyle);
}
