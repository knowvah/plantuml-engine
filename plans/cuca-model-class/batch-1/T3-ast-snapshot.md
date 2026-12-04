# T3: the AST snapshot harness; capture the base

**Model:** `plans/cuca-model-description/measurements/ast-snapshot.mts` (cmde D5, 259 lines). Copy it to
`plans/cuca-model-class/measurements/ast-snapshot.mts` and change only what class needs.

## Steps

1. Plugin filter `class` instead of `description`; types from `src/diagrams/class/ast.ts`. Keep the routing
   (`registry.resolve` with `commandCutsOf` and `isBlockEmpty`), the stores, the `in.puml` filename, the `cache`/
   `fixture` input kinds and slugs, `DROPPED_KEYS = {entity, link}`, `NULLED_KEYS = {leaf}`.
2. `derivedVisibility(ast)` per page (D5): `computeRemovedIds(page)`, `computeRemovedRanks(page)`,
   `computeHiddenIds(filterRemovedEntities(page))`, the note ids `markHiddenNotes` would mark hidden, and for each
   classifier the two `memberPortionSuppressed` answers exactly as `layout.ts:150-160` computes them (read the code;
   call the same functions with the same arguments, including `lastGlobalSeq`). Sorted arrays, so the JSON is stable.
3. Capture to `/tmp/cmc-ast-base` and run `compare`: 0.
4. **Prove the harness sees what it must** (cmde journal 6 method): a throwaway edit to a classifier display (expect
   most inputs to differ at `$.ast.classifiers.N.display`) and a throwaway empty `computeHiddenIds` (expect only
   `derived` paths to differ). Revert both; journal the counts and the first differing path of each.
5. Journal the input counts per cache directory and fixtures. Commit the script (scope `class`, `Refs: #311`).

## Acceptance

- Given the T2 tree, when `capture` then `compare` run, then `compare` prints 0 and exits 0.
- Given a throwaway display edit, then `compare` exits 1 and names `$.ast...display` first.
- Given a throwaway empty hidden set, then every difference it lists is under `$.derived`.

Observability: N/A. Rollback: Reversible (the script is a measurement, deleted with the brief's directory later).
