# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, re-measure the starting state, snapshot `dist/*.d.ts` | orchestrator | `plans/python-preprocessor-port/` | — | [x] |

## T0

1. Commit `plans/python-preprocessor-port/` and `.agent-notes/ppp-plan.md`
   (`docs(plans): add the python-preprocessor-port brief`, `Refs: #214`).
2. Re-measure the README's "Starting state" table on the base. Journal row 1 with the five rows' verdicts (from
   `tests/oracle/svg-conformance/parity-{sequence,unknown,usecase,class}.json`), the two routing pins
   (`routing-conformance.test.ts:958,1258`), and the upstream fixture counts at the pin:
   `git -C ~/git/knowvah/plantuml ls-tree -r --name-only b066ee08c -- src/test/resources/python src/test/resources/vega/python`.
3. `npm run build`, then `mkdir -p /tmp/ppp-base-dts && cp dist/*.d.ts /tmp/ppp-base-dts/`. At every batch close from
   batch 5, `diff -r /tmp/ppp-base-dts dist` (after `npm run build`) must print nothing (stop condition 4). If
   `/tmp/ppp-base-dts` is gone, rebuild it from a checkout of `94bb84511`'s `src`.
4. Close the batch with the README gates. The survey is skipped (no `src/` change); journal that. Tick, and commit.

## Acceptance
- Given the base, when the gates run, then all pass and the counts above are journaled.

Observability: N/A. Rollback: Reversible.
