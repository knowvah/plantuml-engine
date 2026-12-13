# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state | inline | `plans/empty-nested-signoff/` | — | [x] |

## T0

1. Commit `plans/empty-nested-signoff/` (`docs(plans): add the empty-nested-signoff brief`, footer `Refs: #229`).
2. Run `npx tsx plans/json-family-followons/tools/residue.mts json empty-nested --authored`. It must print
   `nodeMax=9.375 pathMax=9.901 dw=1.000 dh=9.000` (stop 1).
3. Run the README gates and journal the counts.

## Acceptance

- Given the base, when the residue tool runs, then it prints the README's four values.
- Given the base, when the gates run, then all pass and the counts are journaled.

Observability: N/A, no new observable operations. Rollback: Reversible.
