# T3 — switch `loadElk()` to elk-engine

## Context

`load-elk.ts` is the only module under `src/` that names elkjs, through one dynamic `import()`. A fitness test
enforces that (`tests/unit/elk/elk-import-boundary.test.ts`, cdd8 D1). D3 keeps the same shape for elk-engine.
`render()` loads a backend only for a diagram that requires ELK, and `renderSync` needs `options.elk`
(`src/core/elk/layout-services.ts:80-103`). Neither changes.

## Task

1. Tests first:
   - Retarget `elk-import-boundary.test.ts`: exactly one value import of `@knowvah/elk-engine` (or a subpath) under
     `src/`, in `src/core/elk/load-elk.ts`, as `import('@knowvah/elk-engine')`. Type-only imports (`import type`,
     `typeof import(...)`) are not edges. Keep the comment-stripping. Until T4, also keep the old elkjs assertion
     green: elkjs now has **no** importer under `src/`, so assert that. `elkjs-backend.ts` imports nothing from
     elkjs; check before asserting.
   - Add a Playwright case to `tests/e2e/graph-diagrams.spec.ts`: type a `!pragma layout elk` class diagram (two
     classes, one edge) into the playground, wait for the preview SVG to hold both class names, and assert no
     error page. The playground renders through `render()` (`demo/app.ts:30`), so this exercises the lazy load
     in a browser with no worker. Follow the neighbouring helpers' style.
2. `load-elk.ts`: `const module = await import('@knowvah/elk-engine'); return createElkEngineBackend(module);`. Drop
   the `/// <reference>` to `elkjs-worker.d.ts`. Rewrite the JSDoc: elk-engine, synchronous, no worker, works in a
   Web Worker too.
3. `vite.config.ts:57-62`: add `'@knowvah/elk-engine'` to `external`, and keep `/^elkjs(\/|$)/` until T4. Update the
   comment. After `npm run build`, `grep -o 'import("@knowvah/elk-engine")' dist/*.js` must print the import, and
   the core chunk must not contain elk-engine code.
4. Act on `ab-report.md`. With every row `identical`, nothing is re-pinned: journal that. Otherwise, re-pin each row
   whose count fell (D9), using the family's own pin mechanism (the ratchet README or baseline JSON beside its
   test). Diff each baseline JSON afterwards, and revert any entry that rose.
5. Gates, plus the census of each type with an ELK golden. Each run writes its own file (the flag is `--json
   <path>`, `scripts/svg-conformance-census-json.ts:86-104`):
   `npx jiti scripts/svg-conformance-census.ts class --json tests/oracle/svg-conformance/census-class.json`, and
   the same for `object`, `c4`, `component` and `unknown` (the `svg-description` goldens sit under `c4/`,
   `component/` and `unknown/`). Run them one at a time. `git diff` on those JSONs should change only
   `generatedAt`/`measuredAgainstCommit` unless T2 listed a row; any `diffCount` that rose is stop 1.
6. Commit: `feat(elk): lay out !pragma layout elk with @knowvah/elk-engine`, footer `Refs: #265`.

## Write-set

`src/core/elk/load-elk.ts`, `tests/unit/elk/elk-import-boundary.test.ts`, `vite.config.ts`,
`tests/e2e/graph-diagrams.spec.ts`, census JSONs, and the pins of rows T2 listed (if any).

## Read-set

`src/core/elk/load-elk.ts`, `layout-services.ts:80-103`, `tests/unit/elk/elk-import-boundary.test.ts`,
`vite.config.ts:50-65`, `tests/e2e/graph-diagrams.spec.ts:1-60`, `demo/app.ts:1-60`, `tests/unit/index-elk.test.ts`,
`ab-report.md`.

## Interface contract

Unchanged: `loadElk(): Promise<ElkBackend>`, `RenderOptions.elk`, `LayoutServices.elk`.

## Acceptance

- Given `await loadElk()`, when the contract suite runs on it, then it passes (the T1 suite, now through `loadElk`).
- Given the playground, when an ELK class diagram is typed, then the preview shows both classes and no error page.
- Given `npm run build`, when `dist/` is grepped, then it has `import("@knowvah/elk-engine")` and the core chunk
  has no elk-engine code.
- Given every ELK row, when `npm test` runs, then each ratchet and fixture test passes at its pin, or at a pin that
  fell (D9).

Observability: N/A — no new observable operations. Rollback: Reversible (revert; `loadElk` returns elkjs again).
