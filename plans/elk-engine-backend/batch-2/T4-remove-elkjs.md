# T4 — remove elkjs

## Context

Ruling 2026-11-24: elkjs leaves `package.json` and the bundle, and `elkjs-backend.ts` goes with it. After T3 nothing
under `src/` reaches it. D6 lists the modules only it used. Dead-code rule: grep before deleting.

## Task

1. `git grep -n -E "elkjs-(backend|graph|json|options|worker)" -- src tests scripts` must name only the files
   deleted below (and the boundary test's elkjs assertion). Anything else: stop and journal it.
2. Port the seam cases T1 did not already cover (D6) from the elkjs tests into `elk-engine-backend.test.ts`, then
   delete `tests/unit/elk/elkjs-backend.test.ts`, `elkjs-graph.test.ts`, `elkjs-json.test.ts`, and
   `src/core/elk/elkjs-backend.ts`, `elkjs-graph.ts`, `elkjs-json.ts`, `elkjs-options.ts`, `elkjs-worker.d.ts`.
3. `elk-object.ts`: delete every export with no importer left (`git grep` each). Retarget the `elk-worker.js:<line>`
   citations in it and in `proxy/core/options/CoreOptions.ts` to ELK's Java
   (`~/git/knowvah/elk/plugins/org.eclipse.elk.core/src/org/eclipse/elk/core/options/CoreOptions.java`, with
   `file:line` read from that file). Field ids and types stay exactly as they are.
4. `npm uninstall elkjs`. `vite.config.ts`: drop `/^elkjs(\/|$)/` from `external` and its comment lines.
   `elk-import-boundary.test.ts`: drop the elkjs assertion; keep a guard that no `src/` file names `elkjs`.
5. Comment-only edits that name elkjs, all wording (reword to elk-engine, or to "the ELK backend" where the
   backend does not matter): `src/core/elk/elk-backend.ts:1-12,34,52`, `layout-services.ts:8-9,91`,
   `proxy/core/RecursiveGraphLayoutEngine.ts:19`, `src/core/render-options.ts:82-88`,
   `tests/unit/elk/elk-backend.contract.ts:1-12` (keep "ELK 0.12.2", the jar's, decisions.md Conflicts 2),
   `tests/unit/elk/CucaDiagramFileMakerElk.test.ts:4,599,662`, `MyElkDrawing.test.ts:3,297,440`,
   `MyElkEdge.test.ts:578,735,762,795`, `tests/unit/cheneer/elk.test.ts:4`,
   `tests/unit/description/description-elk.test.ts:7`, `tests/oracle/svg-conformance/render-fixture*.ts`
   (`prepareElkOnce` docs), `render-fixture-class.test.ts:229` (a test title), `scripts/svg-conformance-census.ts:
   427`. Do **not** touch `src/diagrams/version/License.ts:121-122` or `tests/unit/version/License.test.ts:115`
   (stop 7, #282).
6. `npm run catalog`; gates; `npm run build`, then `ls -l dist/` against T0's sizes, and journal the ELK chunk.
   `grep -l elkjs dist/*` prints nothing.
7. Commit: `refactor(elk): remove elkjs and its backend`, footer `Refs: #265`.

## Write-set

`package.json`, `package-lock.json`, `vite.config.ts`, `src/core/elk/elkjs-*.ts` (deleted), `src/core/elk/
elk-object.ts`, `src/core/elk/proxy/core/options/CoreOptions.ts`, the comment-only files in step 5,
`tests/unit/elk/elkjs-*.test.ts` (deleted), `tests/unit/elk/elk-engine-backend.test.ts`,
`tests/unit/elk/elk-import-boundary.test.ts`, `docs/catalog.md`.

## Acceptance

- Given the tree, when `git grep -n elkjs -- src tests scripts vite.config.ts package.json` runs, then it prints
  only the License lines left for #282 (`src/diagrams/version/License.ts:122`, `tests/unit/version/License.test.ts`)
  and the boundary guard's own pattern.
- Given `npm ls elkjs`, then it prints `(empty)`.
- Given the gates, then all pass, with coverage at or above the base.

Observability: N/A. Rollback: Reversible (revert restores the dependency and the modules).
