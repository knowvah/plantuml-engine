# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state | inline | `plans/include-walk-bundle-relative/` | — | [x] |

## T0

1. Commit this directory: `docs(plans): add the include-walk-bundle-relative brief`, footer `Refs: #228`.
2. `npm run build`, then `mkdir -p /tmp/iwb-base-dts && cp dist/*.d.ts /tmp/iwb-base-dts/`.
3. Close the batch with the README gates and journal the test counts.

## Acceptance
- Given the base, when the gates run, then all pass and the counts are journaled.

Observability: N/A. Rollback: Reversible.
