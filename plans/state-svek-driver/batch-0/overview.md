# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, re-measure the starting state, snapshot `dist/*.d.ts` | orchestrator | `plans/state-svek-driver/` | — | [x] |

## T0

1. Commit `plans/state-svek-driver/` (`docs(plans): add the state-svek-driver brief`, `Refs: #334`).
2. Re-measure the README's "Starting state" table on the base. Journal row 1 with:
   - `STEP_COUNTS.state`, and the general pin's state entries by class;
   - the state golden count, and the size, direction and label-size backlog entry counts;
   - the authored-gate rows for `state-edge-emoji` and `hnh-state-two-notes`.
3. `npm run build`, then `mkdir -p /tmp/ssd-base-dts && cp dist/*.d.ts /tmp/ssd-base-dts/`.
4. Close the batch with the README gates. The survey is skipped (no `src/` change); journal that. Tick, and commit.

## Acceptance
- Given the base, when the gates run, then all pass and the counts above are journaled.

Observability: N/A. Rollback: Reversible.
