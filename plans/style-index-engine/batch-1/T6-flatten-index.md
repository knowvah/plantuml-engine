# T6: `LegacyStyleFlattener`, `StyleIndex`

**Java:** `style/LegacyStyleFlattener.java` (148), `style/StyleIndex.java` (236).

**Writes:** `src/core/style/{LegacyStyleFlattener,StyleIndex}.ts`, `src/core/style/Style.ts` (add `getQuery()` and a
`StyleQuery` constructor path; keep `getSignature()` until T8), tests.

Notes:
- `flatten` walks the `MergedStyleNode` tree, emitting one `Style` per node with properties; a stereotype-scoped
  node's values carry `Specificity.atOrder(priority).withStereotypeCount(n)` (`LegacyStyleFlattener.java:134-142`, read
  the exact lines). An unrecognised selector word becomes a stereotype tag.
- `StyleIndex.withLoaded`/`withMuted` fold an exact-same-query style into the existing entry **in place**
  (`StyleIndex.java:130-170`); the trie is built lazily (`:171-185`); the two caches (`:102`, `:199-217`).
- Caches: Java `ConcurrentHashMap<StyleQuery, Style>` → `Map<string, Style>` keyed by `StyleQuery#keyString()`;
  the shared one lives on the index instance, never at module level.

## Acceptance
- Given the `plantuml.skin` text, when parsed (T5), flattened and loaded, then `getAllStyles()` has the same queries in
  the same order as the old `StyleStorage` holds for the plain half, and the property values agree. Journal every
  difference with the upstream line that explains it (the old engine's legacy-then-plain order is expected to differ).
- Given an index cloned into two builders, when one diagram's stereotyped query is resolved, then the other builder's
  per-diagram cache is empty (no cross-diagram leak).
- Given two declarations with the same query (`root { FontColor black }` then `@media (dark) { root { FontColor
  white } }`), then `getAllStyles()` holds one merged entry with both halves.

Observability: N/A. Rollback: Reversible.
