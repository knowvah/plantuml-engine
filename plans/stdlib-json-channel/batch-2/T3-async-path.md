# T3 — the async path: prefetch discovers JSON bundles

## Context

`render()` runs `prepareIncludeStore` (`include-resolver.ts:311-320`): the prefetch walk (`include-prefetch-walk.ts`
`walkIncludes`, `:152`) text-scans the source and every fetched text (`include-targets.ts#scanText`, `:149`), fills a
`BackedIncludeStore` (`backed-include-store.ts`), and the sync interpreter then reads that store. Two gaps:
`BackedIncludeStore` does not forward T1's `getJsonResource` (so even an eager host `includeStore` loses JSON under
`render()`), and nothing asks a `stdlibRegistry` for a bundle that only `%load_json` names. Decisions: D3, D4, D5.

## Task (TDD: `stdlib-json-async.test.ts` first, red)

1. `StdlibRemote.ts`: `StdlibRemoteManifest.json?: Readonly<Record<string,string>>` (inline text, D5);
   `asBundleData()` (`:251`) returns `json: manifest.json`.
2. Scan: a pure function returning the bracket-literal arguments of `%load_json(` in one text — first argument a
   quoted (`'` or `"`) literal starting with `<` or `>`; strip the first and last character as `LoadJson.java:171`
   does. Not a computed argument (D4). Place it where the 500-line limit allows (README push-forward; suggested new
   `src/core/stdlib-json-prefetch.ts`).
3. Walk: for the root source and each scanned text, for each found name, take the bundle segment (before the first
   `/`; skip if none or not lowercase, D2), resolve the alias chain via `stdlib-content.ts#bundlesFor` (export it),
   and record the `BundleData`s on the `BackedIncludeStore`; await them before `walkIncludes` resolves. A
   `StdlibChunkLoadError` propagates as it does for includes. No registry → nothing recorded.
4. `BackedIncludeStore.getJsonResource(fullname)`: `base?.getJsonResource?.(fullname)` first; if `undefined`, a
   `stdlibStore(...recorded)` lookup (T1's function — one implementation of D2, not a second).
5. `include-resolver.ts` header divergence note: the scan also reads `%load_json` literals, and a computed one is not
   prefetched (the `!include $path` limit). `DIVERGENCES.md` if the prefetch has an entry there.
6. `tests/helpers/stdlib-assets-registry.ts`: a `stdlibRegistry` whose thunks return T2's
   `readStdlibAssetsBundles()` entries (one thunk per bundle name, each resolving to a module-like `{ [name]: bundle }`).
7. Extend `stdlib-json-fixtures.test.ts`: the 22 rows also under `render()` with (a) the eager fixture
   `includeStore` and (b) `stdlibRegistry: stdlibAssetsRegistry()` and no includeStore, each at 0 diffs.
8. `npm run catalog`.

## Write-set
`src/core/tim/StdlibRemote.ts`, `src/core/backed-include-store.ts`, `src/core/include-prefetch-walk.ts`,
`src/core/include-targets.ts` and/or `src/core/stdlib-json-prefetch.ts` (create), `src/core/stdlib-content.ts`,
`src/core/include-resolver.ts`, `tests/helpers/stdlib-assets-registry.ts` (create),
`tests/unit/core/tim/stdlib-json-async.test.ts` (create), `tests/unit/core/tim/stdlib-json-fixtures.test.ts`,
`docs/catalog.md`, `DIVERGENCES.md` (if applicable).

## Read-set
`decisions.md` D3-D5 · `src/core/backed-include-store.ts` · `src/core/include-prefetch-walk.ts:140-260,354-386` ·
`src/core/include-targets.ts:95-200` · `src/core/stdlib-content.ts:55-113` · `src/core/tim/StdlibRegistry.ts:80-130` ·
`src/core/tim/StdlibRemote.ts:90-140,200-253` · `tests/unit/stdlib-registry-prefetch.test.ts:1-60` (registry test idiom).

## Interface contract

```ts
// StdlibRemote.ts — consumed by T4's emitter
interface StdlibRemoteManifest { readonly name: string; readonly aliasOf?: string | undefined;
  readonly files: Readonly<Record<string, string>>; readonly json?: Readonly<Record<string, string>> | undefined; }
// backed-include-store.ts
getJsonResource(fullname: string): string | undefined;   // base first, then registry-resolved bundles (D4)
```

## Acceptance

- Given `render('…%load_json(\'<office/all.json>\')…', { stdlibRegistry })` with `office` registered and no include,
  then the drawn `%size` equals the jar's (`plain` edge row: `1 10`); with no registry, then `0 0`.
- Given an alias registered (`awslib` → `awslib14`) and `'<awslib/all.json>'`, then the jar's `0 29`.
- Given a `RemoteBundle` from `remoteStdlib({ manifest: { name, files: {}, json }, baseUrl })`, when
  `asBundleData()`, then its `json` equals the manifest's, and `render()` resolves it with no fetch call.
- Given the 22 rows under `render()` with the eager store, and with the assets registry, then 0 diffs each.
- Given `%load_json($path)` (computed), then nothing is prefetched and the result is the interpreter's `{}`.

Quality bar: 90/90/90; no new export without a catalog row. Observability: N/A — no new observable operations.
Rollback: Reversible. Commit: `fix(include): prefetch the stdlib bundles that %load_json names`, footer `Refs: #249`.
