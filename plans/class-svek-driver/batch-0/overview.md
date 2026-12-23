# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, re-measure the starting state, snapshot `dist/*.d.ts` | orchestrator | `plans/class-svek-driver/` | — | [x] |

## T0

1. Commit `plans/class-svek-driver/` (`docs(plans): add the class-svek-driver brief`, `Refs: #336`).
2. Re-measure the README's "Starting state" table on the base and journal it as row 1: `STEP_COUNTS.class`, the general
   pin's class entries by upstream class, the golden and backlog counts, the survey counts, and the #199 probes' state.
3. `npm run build`, then `mkdir -p /tmp/csd-base-dts && cp dist/*.d.ts /tmp/csd-base-dts/`.
4. Close the batch with the README gates. The survey is skipped (no `src/` change); journal that. Tick, and commit.

## Acceptance
- Given the base, when the gates run, then all pass and the counts above are journaled.
- Given the build, then `/tmp/csd-base-dts/` holds every `dist/*.d.ts`.

Observability: N/A. Rollback: Reversible.
