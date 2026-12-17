# T2 — read the JSON channel from `assets/stdlib`, hold the rows under `renderSync`

## Context

Every harness reaches the stdlib through `scripts/stdlib-assets-store.ts` (`readBundle`, `:66-77`, `.puml` only) via
`tests/helpers/fixture-include-store.ts`, which wraps it in a hand-written `StdlibStore` exposing only
`getPumlResource` — so it must forward T1's `getJsonResource` too. `read-bundle.ts`'s header claims `all.json` is
"never resolvable upstream": wrong (`Stdlib.java:117-138`); correct it. Decisions: D1, D2, D6.

## Task (TDD: the fixture test first, red on the 22 rows)

1. `read-bundle.ts`: add `isSkippedFolder(name)` (`SpmBuilder.java:91-100`: `_examples_` kept, other `_x_` skipped,
   applied to every directory segment of the relative path), `deriveJsonKey(relPath)` (lowercase, `.json` kept) and
   `readBundleJson(assetsStdlibDir, assetFolder): Record<string,string> | undefined` (`undefined` when no file
   qualifies, D1). Same sorted `walkFiles` order. Leave the PUML reader's behaviour alone (D6).
2. `scripts/stdlib-assets-store.ts#readBundle`: set `json` from `readBundleJson` on concrete bundles (aliases carry
   none). Export a `readStdlibAssetsBundles(dir?)` returning the `BundleData[]` (T3's test registry needs it).
3. `tests/helpers/fixture-include-store.ts`: forward `getJsonResource` to the lazily built store.
4. `tests/fixtures/stdlib-json/`:
   - `upstream/<area>__<name>.puml` + `.svg`: the 22 rows of `measurements/baseline-22-rows.txt` (copied from
     `~/git/knowvah/plantuml/src/test/resources/vega/` at the pin, front matter stripped as the probe did), each with
     the oracle SVG from `scripts/oracle-render.sh`.
   - `edge/<row>.puml` (+ `.svg` where the jar draws): the 16 rows of `measurements/edge/`; crash rows have no SVG
     and are listed in the test as crash rows.
5. `tests/unit/core/tim/stdlib-json-fixtures.test.ts`: `renderSync` with the fixture include store, the sprite and
   emoji asset stores and `DeterministicMeasurer` (pattern `tests/unit/repin-1b659af4e-fixtures.test.ts:24-48`);
   upstream rows → `compareSvg(...).diffs` `[]`; edge drawing rows → `[]` too; crash rows → an error page
   (`tests/helpers/error-pages.ts` or `setErrorPageObserver`). Set `vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS })`
   if the listsprite rows need it.
6. Re-run the planning probe; journal the 43-row counts (22 → 0; 15 stay 0; 6 unchanged).

## Write-set
`scripts/build-stdlib-packages/read-bundle.ts`, `scripts/stdlib-assets-store.ts`,
`tests/helpers/fixture-include-store.ts`, `tests/fixtures/stdlib-json/` (create),
`tests/unit/core/tim/stdlib-json-fixtures.test.ts` (create), unit tests for `read-bundle.ts` if one exists
(`grep -rl read-bundle tests/`).

## Read-set
`decisions.md` D1, D2, D6 · `scripts/build-stdlib-packages/read-bundle.ts` · `scripts/stdlib-assets-store.ts:60-114` ·
`tests/helpers/fixture-include-store.ts` · `tests/unit/repin-1b659af4e-fixtures.test.ts` ·
`~/git/plantuml-stdlib/src/main/java/com/plantuml/stdlibencoder/spm/SpmBuilder.java:70-112` ·
`measurements/baseline-22-rows.txt`, `measurements/prototype-seam-rows.txt`, `measurements/edge-report.txt`.

## Interface contract (consumed by T3, T4)

```ts
export function isSkippedFolder(segment: string): boolean;                 // read-bundle.ts
export function deriveJsonKey(relPath: string): string;
export function readBundleJson(assetsStdlibDir: string, assetFolder: string): Record<string, string> | undefined;
export function readStdlibAssetsBundles(assetsStdlibDir?: string): readonly BundleData[];  // stdlib-assets-store.ts
```

## Acceptance

- Given `assets/stdlib/office`, when `readBundleJson(dir, 'office')`, then `{ 'all.json': <file text> }`; for
  `gcp2026` (only `_scripts_/icons_manifest.json`) then `undefined`; for `C4` then `undefined`.
- Given the 22 upstream rows, when rendered with `renderSync` and the fixture store, then each has 0 `compareSvg`
  diffs against its oracle SVG.
- Given the 12 drawing edge rows, then 0 diffs; given the 4 crash rows (`missing_file`, `upper_file`, `no_ext`,
  `alias_missing_key`), then an error page is drawn.
- Given the planning probe re-run, then the 15 rows at 0 stay at 0 and the 6 other rows keep their counts.

Quality bar: 90/90/90; specific assertions. Observability: N/A — no new observable operations. Rollback: Reversible.
Commit: `fix(stdlib): read each bundle's json channel from the vendored assets`, footer `Refs: #249`.
