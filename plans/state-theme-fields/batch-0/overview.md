# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, take the baselines | inline | this brief, journal | — | [x] |

## T0

1. Commit this directory: `docs(plans): add the state-theme-fields brief`.
2. `npm run build`, then copy `dist/*.d.ts` to `/tmp/stf-base-dts/`.
3. `theme-snapshot.mts capture /tmp/stf-base`, then `compare`; `field-equivalents.mts capture /tmp/stf-equivalents.json`.
4. Run the quality gates. Journal the counts, the coverage and the mission start time.

## Acceptance
- Given the untouched `src`, when `compare` runs right after `capture`, then it prints `diffs 0`.
- Given the untouched `src`, when `field-equivalents.mts capture` runs, then it prints `rows 19, missed 0`.
- Given the gates, then each exits 0 and its count is in the journal.

Observability: N/A. Rollback: Reversible.
