# Batch 0: brief, baseline

Commit the brief and save what later batches compare with.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, capture the snapshot base, save `dist/*.d.ts` | inline | `plans/class-scale-export/` | — | [x] |

## T0

1. Commit `plans/class-scale-export/` (`docs(plans): add the class-scale-export brief`, `Refs: #344`).
2. Capture `/tmp/cse-base` with the README's four-shard command, writing to `/tmp/cse-base` instead of `/tmp/cse-now`.
3. Copy `probes/{class,elk,engines,pages}` to `/tmp/cse-p/`, render each directory's oracles beside its sources, and run
   `probes` on each. Journal the rows above 0: 43 of 47, 4 of 4, 8 of 8, 12 of 13.
4. `npm run build`, then `mkdir -p /tmp/cse-base-dts && cp dist/*.d.ts /tmp/cse-base-dts/`.
5. Run the README gates, tick, and commit.

## Acceptance
- Given the base, when the gates run, then all pass and the probe counts are journaled.
- Given `/tmp/cse-base`, when it is compared with itself, then 0 inputs changed and none is missing.

Observability: N/A. Rollback: Reversible.
