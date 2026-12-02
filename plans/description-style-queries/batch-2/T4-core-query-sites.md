# T4: core query sites (D3)

**Read first:** `EntityImageDescription.java:120-177` (constructor, `getStyleQuery`, `getStyleName`),
`StyleQueries.java` (`ELEMENT`, `ACTOR_BUSINESS_TITLE`, `STEREOTYPE`, `GROUP`, `PACKAGE_GROUP`), `Cluster.java:287-298,
387-392`, `ClusterHeader.java:120-230`, `GraphvizImageBuilder.java:120-130,230-240`, `SvekEdge.java:816-821`; core
`src/core/svek/image/EntityImageDescription.ts` (its module doc says the style part is unported), `src/core/svek/Cluster.ts:300-330`,
`src/core/svek/ClusterHeader.ts`, `src/core/style/style-reads.ts#linkStylesOf`, `src/core/svek/SvekEdge.ts`.

**Do:**
1. Red: unit tests in `tests/unit/core/` asserting, for small `<style>` sources, the merged `value(PName)` each new
   core function answers: the title query with and without `actor/business`, the stereotype style
   (`forStereotypeItself`), the body query, `Cluster#getStyle` for a package, a `node` group and a null-symbol group
   (`USymbols.PACKAGE`), `ClusterHeader`'s title and stereotype styles, the cardinality style.
2. Green: add them to the core files with upstream names and `@see file:line`; each takes what upstream reads
   (`StyleBuilder`, `Stereotype`, `Colors`, the `USymbol`/`GroupType`, the diagram's `SName`). Where a core class has
   no constructor seam for it, add module functions as ssq T5 did (`EntityImageStateCommon.ts`), each unported member
   still throwing `unported:`.
3. `description-entity-style.ts` calls them instead of its local `StyleQuery.of3(...)` builds. `symbolSNames(node.symbol,
   theme)` becomes the entity's `USymbol#getSNames()` where the entity carries one (journal any symbol whose SNames
   differ, with `USymbols.java` lines).
4. Measure: snapshot 0 in all modes; `tests/unit/core`, `tests/unit/class`, `tests/unit/description`, the whole
   `tests/oracle/svg-conformance`; regenerate the fork pin if a description file now cites a core port.

## Acceptance
- Given each new core function, then its unit test asserts the exact merged value for its upstream query.
- Given the T4 tree, then the snapshot is 0 in all five modes and the survey loses nothing.
- Given `description-entity-style.ts`, then it builds no `StyleQuery` of its own.

Observability: N/A. Rollback: Reversible.
