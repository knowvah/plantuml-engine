# Batch 6: the fitness pin

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T13 | State joins `ON_CORE`; the general pin only lost state entries | orchestrator | `tests/architecture/svek-driver.test.ts`, `tests/architecture/cuca-fork-pin.json` | T12 | [x] |

## T13

1. Move `state` from `STEP_COUNTS` to `ON_CORE` in `tests/architecture/svek-driver.test.ts`, and update its header
   comment ("ssd T13, 2026-12-..").
2. Add an assertion that no `src/diagrams/state/` file imports `layoutGraph`. Add a negative test that fails on a
   state file citing `GroupMakerState.java` without importing core, as the existing activity-legacy case does.
3. `npx tsx scripts/update-cuca-fork-pin.ts`. Then check the state entries against the base:
   `git show d2dbfba4c:tests/architecture/cuca-fork-pin.json`. Every final state entry must be in the base. Journal
   the removed ones by class. A new entry is stop condition 1's kind: find the file, and retire the copy or import
   core.
4. Close: the task contract's batch close, survey included.

## Acceptance
- Given the final tree, then `svek-driver.test.ts` passes with state in `ON_CORE`, and the negative cases fail as
  designed.
- Given the base and final `cuca-fork-pin.json`, then the final state entries are a subset of the base's.

Observability: N/A. Rollback: Reversible.
