# Batch 1: the sync channel

Serial, inline: T2's reader feeds T1's store, and T2's fixture test needs T1's seam. Not parallel (one checkout, and
T2 depends on T1's interface).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | `BundleData.json`, `Stdlib.getJsonResource` lookup, `IncludeStore` seam, preprocessor wiring | inline | `src/core/tim/StdlibStore.ts`, `src/core/tim/IncludeStore.ts`, `src/core/preprocessor.ts`, `src/core/tim/builtin/{TimEnvironment,LoadJson}.ts` (JSDoc), `tests/unit/core/tim/stdlib-json-lookup.test.ts`, `docs/catalog.md` | T0 | [x] |
| T2 | Read the JSON channel from `assets/stdlib`; hold the 22 rows + edge rows under `renderSync` | inline | `scripts/build-stdlib-packages/read-bundle.ts`, `scripts/stdlib-assets-store.ts`, `tests/helpers/fixture-include-store.ts`, `tests/fixtures/stdlib-json/`, `tests/unit/core/tim/stdlib-json-fixtures.test.ts` | T1 | [x] |

Specs: [T1-sync-lookup.md](T1-sync-lookup.md), [T2-assets-channel.md](T2-assets-channel.md). Close the batch with the
README gates.

Observability: N/A. Rollback: Reversible (per task, in the spec).
