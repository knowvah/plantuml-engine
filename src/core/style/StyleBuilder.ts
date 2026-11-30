import type { AutomaticCounter } from './AutomaticCounter.js';
import { MergeStrategy } from './MergeStrategy.js';
import type { PName } from './PName.js';
import { darkSchemeStyle, Style } from './Style.js';
import { StyleIndex } from './StyleIndex.js';
import { StyleQuery } from './StyleQuery.js';
import type { Value } from './Value.js';

/**
 * StyleBuilder — a diagram's {@link StyleIndex} plus the priority counter its parser draws from, and
 * the two merge queries every element resolves its style with.
 *
 * Mutation contract (JS is single-threaded; upstream's `ConcurrentHashMap` becomes a plain `Map`):
 * `muteStyle` and `cloneMe` return NEW builders (fresh per-diagram cache, shared immutable index,
 * copied counter); `loadInternal` swaps this builder's index in place and clears its per-diagram
 * cache (StyleBuilder.java:113-122); `getNextInt` mutates the counter. Merged styles are memoised
 * by the index (stereotype-free queries, shared by every builder cloned from it) or in this
 * builder's `perDiagramMergedStyleCache` (stereotyped queries), StyleIndex.java:191-218.
 *
 * Not ported: `printMe` (stderr).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleBuilder.java:45-161
 */
export class StyleBuilder implements AutomaticCounter {
  /** @see StyleBuilder.java:47-52 */
  private index = StyleIndex.empty();
  /** @see StyleBuilder.java:54 */
  private counter = 0;
  /** Keyed by `StyleQuery#keyString`. @see StyleBuilder.java:56-65 */
  private readonly perDiagramMergedStyleCache = new Map<string, Style>();
  /** PORT-ONLY: dark-mode results of {@link getMergedStyle}, per builder ({@link DARK_SCHEME_BUILDERS}). */
  private readonly darkMergedStyleCache = new Map<string, Style>();

  /** Index and counter shared with a new builder. @see StyleBuilder.java:80-86 */
  cloneMe(): StyleBuilder {
    const result = new StyleBuilder();
    if (DARK_SCHEME_BUILDERS.has(this)) DARK_SCHEME_BUILDERS.add(result);
    result.index = this.index;
    result.counter = this.counter;
    return result;
  }

  /**
   * Every bare `.name { … }` declaration (exact query, no SName) folded in load order, else an
   * empty style on that query; a name containing `*` is rejected.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleBuilder.java:88-107
   */
  createStyleStereotype(name: string): Style {
    if (name.includes(Style.STAR)) throw new Error('IllegalArgumentException');

    const signature = StyleQuery.empty().withStereotype(name.toLowerCase());
    let result: Style | undefined;
    for (const style of this.index.getAllStyles())
      if (style.getQuery().equals(signature))
        result = result === undefined ? style : result.mergeWith(style, MergeStrategy.OVERWRITE_EXISTING_VALUE);

    return result ?? new Style(signature, new Map<PName, Value>());
  }

  /** A new builder over this index with `modifiedStyles` folded in. @see StyleBuilder.java:109-114 */
  muteStyle(modifiedStyles: Iterable<Style>): StyleBuilder {
    const result = new StyleBuilder();
    if (DARK_SCHEME_BUILDERS.has(this)) DARK_SCHEME_BUILDERS.add(result);
    result.counter = this.counter;
    result.index = this.index.withMuted(modifiedStyles);
    return result;
  }

  /** In place; a starred query is rejected. @see StyleBuilder.java:116-127 */
  loadInternal(signature: StyleQuery, newStyle: Style): void {
    if (signature.getLevelConstraint().isStar()) throw new Error('IllegalArgumentException');

    this.index = this.index.withLoaded(newStyle);
    this.perDiagramMergedStyleCache.clear();
    this.darkMergedStyleCache.clear();
  }

  /** `++counter`. @see StyleBuilder.java:129-132 */
  getNextInt(): number {
    return ++this.counter;
  }

  /** Every matching declaration merged, memoised (StyleIndex#getMergedStyle). @see StyleBuilder.java:134-136 */
  getMergedStyle(query: StyleQuery): Style | undefined {
    const merged = this.index.getMergedStyle(query, this.perDiagramMergedStyleCache);
    if (merged === undefined || !DARK_SCHEME_BUILDERS.has(this)) return merged;

    const key = query.keyString();
    const cached = this.darkMergedStyleCache.get(key);
    if (cached !== undefined) return cached;
    const dark = darkSchemeStyle(merged);
    this.darkMergedStyleCache.set(key, dark);
    return dark;
  }

  /**
   * As `getMergedStyle`, uncached, with every STARRED matching declaration applied through the
   * ancestor cascade at `ancestorRank` first (0 = the element's own level, more negative = farther
   * up); `undefined` when nothing matches.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleBuilder.java:138-159
   */
  getMergedStyleSpecial(query: StyleQuery, ancestorRank: number): Style | undefined {
    let mergedStyle: Style | undefined;
    for (const style of this.index.findMatching(query)) {
      const key = style.getQuery();
      const tmp = key.getLevelConstraint().isStar() ? style.withAncestorRank(ancestorRank) : style;
      mergedStyle =
        mergedStyle === undefined ? tmp : mergedStyle.mergeWith(tmp, MergeStrategy.OVERWRITE_EXISTING_VALUE);
    }
    return mergedStyle;
  }
}

/**
 * PORT-ONLY: the builders serving a diagram where `SkinParam#isDark` holds (`SkinParam.java:114-116`). Their
 * {@link StyleBuilder#getMergedStyle} answers each colour as `ColorMapper.DARK_MODE` paints it
 * (`TitledDiagram.java:292-294`, `darkSchemeStyle`). Upstream decides at the drawing step from the diagram's final
 * skinparams, so a caller tags a builder from the whole source, not from the declarations run so far; `cloneMe` and
 * `muteStyle` carry the tag. A module-level `WeakSet` (kept from when `StyleBuilder` was in the public d.ts, smc D2).
 * The index's shared cache holds the light merge only; the dark copy is cached per builder.
 * Concurrency: written only while a diagram's own `SkinParam` builds its builders, read by that diagram's render.
 */
const DARK_SCHEME_BUILDERS = new WeakSet<StyleBuilder>();

/** Tags or untags `builder` as a dark-mode diagram's ({@link DARK_SCHEME_BUILDERS}). */
export function setDarkScheme(builder: StyleBuilder, isDark: boolean): void {
  if (isDark) DARK_SCHEME_BUILDERS.add(builder);
  else DARK_SCHEME_BUILDERS.delete(builder);
}
