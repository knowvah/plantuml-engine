# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state | inline | `plans/else-when-colour/` | — | [x] |

## T0

1. Commit `plans/else-when-colour/` (`docs(plans): add the else-when-colour brief`, footer `Refs: #230`).
2. Run the probe measurer. It must print `rows 35 zero 12 jarError 1 neutral 0 invalid 0 oursError 0`.
3. Run `render-hash.mts /tmp/ewc-base.json` (1009 rows at planning) and keep the file for T2 to T4.
4. Run the README gates and journal the counts.

## Acceptance

- Given the base, when the measurer runs, then it prints that line.
- Given the base, when the gates run, then all pass and the counts are journaled.

Observability: N/A, no new observable operations. Rollback: Reversible.
