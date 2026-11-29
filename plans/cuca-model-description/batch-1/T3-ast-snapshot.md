# T3: the AST snapshot (decisions.md D5)

**Writes:** `plans/cuca-model-description/measurements/ast-snapshot.mts`.

## Steps

1. Start from `plans/cuca-model-state/measurements/ast-snapshot.mts` (copy, do not import: that brief is a dated
   record). Change the plugin filter to `description` (`src/diagrams/description/index.ts:102`) and the cache inputs to
   every row directory under **every** `test-results/dot-cache/*/` whose first block resolves to `description`; keep
   the fixture walk. Rows of other engines are skipped silently (not recorded), unlike the state script's cache rows.
   Print counts per cache directory and for fixtures.
2. Serialise `resolution.ast` (or the refusal) with the state script's `stable()`; drop keys `entity` and `link`. Every
   page is inside `ast.pages`.
3. Add a `derived` section per page from one function, `derivedVisibility(page)`, whose body at T3 calls today's
   `effectiveHiddenIds(page.nodes, page.hideShowRules ?? [], page.links)` and `effectiveRemovedIds(page.nodes,
   page.links, page.removeUnlinked === true)` exactly as `layout.ts:228,402` do, plus the indexes of links layout drops
   (`link.removed === true`, `layout-dot-tree.ts:423`). Output sorted id arrays. Comment at the top of the function:
   "T8 replaces this body with reads of the projection's flags; `compare` must still print 0".
4. `capture <dir>` writes `<dir>/<kind>/<slug>.json`; `compare <dir>` prints `DIFF <slug> <path> <base> <new>` per
   input and a total, exits 1 on any difference. Capture to `/tmp/cmde-ast-base`, run `compare` once to prove 0, and
   journal the counts.

## Acceptance

- Given the T2 tree, when `capture` then `compare` run, then `compare` prints 0 differences and exits 0.
- Given a throwaway edit that appends `X` to every element's display in `parse-helpers.ts#makeNode` (reverted after),
  when `compare` runs, then it exits 1 and names `$.ast.nodes.0.display` (or the first such path). Journal that you ran
  it.
- Given a throwaway edit that makes `effectiveHiddenIds` return an empty set (reverted after), when `compare` runs, then
  every `hnh-desc-hide-*` fixture differs in its `derived` section.

Observability: N/A. Rollback: Reversible.
