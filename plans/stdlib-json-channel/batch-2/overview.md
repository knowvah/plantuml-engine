# Batch 2: the async path and the packages

Serial, inline. T4's emitters produce the `json` field T3's `RemoteBundle.asBundleData()` returns; T3 lands the type
first, so T4 depends on T3.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Prefetch discovers `%load_json` bracket literals; `BackedIncludeStore` + `RemoteBundle` carry JSON; rows under `render()` | inline | `src/core/backed-include-store.ts`, `src/core/include-prefetch-walk.ts`, `src/core/include-targets.ts` or a new `src/core/stdlib-json-prefetch.ts`, `src/core/stdlib-content.ts`, `src/core/tim/StdlibRemote.ts`, `src/core/include-resolver.ts` (divergence note), `tests/helpers/stdlib-assets-registry.ts`, `tests/unit/core/tim/stdlib-json-async.test.ts`, `tests/unit/core/tim/stdlib-json-fixtures.test.ts`, `docs/catalog.md` | T2 | [x] |
| T4 | Package emitters write `json` (eager + remote); stdlib-aws carries `awslib14/all.json` | inline | `scripts/build-stdlib-packages/{emit-module,emit-remote-manifest,types}.ts`, `tests/unit/stdlib-packages.test.ts` | T3 | [x] |

Specs: [T3-async-path.md](T3-async-path.md), [T4-package-emitters.md](T4-package-emitters.md). Close the batch with
the README gates.

Observability: N/A. Rollback: Reversible.
