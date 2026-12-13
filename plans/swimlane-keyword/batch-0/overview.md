# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state | inline | `plans/swimlane-keyword/` | — | [x] |

## T0

1. Commit `plans/swimlane-keyword/` (`docs(plans): add the swimlane-keyword brief`, footer `Refs: #231`).
2. Run the probe measurer. It must print `rows 76 zero 2 jarError 10 neutral 2 invalid 0 oursError 68`.
   (`jarError` is 10, not 11: the tool does not know the message `late` carries, so it prints `draws` for that row.)
3. Run `render-hash.mts /tmp/swk-base.json` (1045 rows at planning) and keep the file for T2 to T4.
4. Run the README gates and journal the counts.

## Acceptance

- Given the base, when the measurer runs, then it prints that line.
- Given the base, when the gates run, then all pass and the counts are journaled.

Observability: N/A, no new observable operations. Rollback: Reversible.
