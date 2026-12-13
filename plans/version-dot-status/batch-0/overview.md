# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state | inline | `plans/version-dot-status/` | — | [x] |

## T0

1. Commit `plans/version-dot-status/` (`docs(plans): add the version-dot-status brief`, footer `Refs: #232`).
2. Run `npx tsx plans/version-dot-status/measurements/probe.mts`. It must print `base … 79 weighted 120` and
   `next … 97 weighted 130`.
3. Run `npm run build` and copy `dist/*.d.ts` to `/tmp/vds-base-dts/`.
4. Run `build-authored-baseline.mts` without `--write` and keep its output as `/tmp/vds-authored-base.txt`.
5. Run the README gates and journal the counts.

## Acceptance

- Given the base, when the probe runs, then it prints those numbers.
- Given the base, when the gates run, then all pass and the counts are journaled.

Observability: N/A, no new observable operations. Rollback: Reversible.
