# Batch 2: measure, switch, remove elkjs

Serial and inline: T3 acts on T2's report, and T4 deletes what T2 needs. One commit each.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | A/B render of the 93 ELK fixtures through both backends; jar diff counts where they differ | inline | `plans/elk-engine-backend/measurements/elk-ab.mts`, `…/ab-report.md`, `…/ab-report.json` | T1 | [x] |
| T3 | `loadElk()` → elk-engine; boundary test; vite external; re-pins per D9; playground e2e case | inline | `src/core/elk/load-elk.ts`, `tests/unit/elk/elk-import-boundary.test.ts`, `vite.config.ts`, `tests/e2e/graph-diagrams.spec.ts`, pins/baselines only if T2 lists a row | T2 | [x] |
| T4 | Delete elkjs: dependency, `elkjs-*` modules and tests, stale comments | inline | `package.json`, `package-lock.json`, `src/core/elk/elkjs-*.ts`, `tests/unit/elk/elkjs-*.test.ts`, comment-only edits listed in T4, `docs/catalog.md` | T3 | [x] |

Specs: [T2-ab-measure.md](T2-ab-measure.md) · [T3-switch.md](T3-switch.md) · [T4-remove-elkjs.md](T4-remove-elkjs.md).

Close the batch with the README gates, `npm run test:e2e` included, and the census of every type with an ELK row
(T3 lists the commands).
