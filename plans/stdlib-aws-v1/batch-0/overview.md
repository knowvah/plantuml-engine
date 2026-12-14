# Batch 0: brief, baseline

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit the brief, confirm the starting state | inline | `plans/stdlib-aws-v1/` | — | [x] |

## T0

1. Commit `plans/stdlib-aws-v1/` (`docs(plans): add the stdlib-aws-v1 brief`, `Refs: #226`).
2. Run `npx jiti scripts/vendor-stdlib.ts --verify`, so the copied bytes are known good. Journal the result.
3. `npm run build`, then `mkdir -p /tmp/sa1-base-dts && cp dist/*.d.ts /tmp/sa1-base-dts/`.
4. Copy `packages/stdlib-aws/generated` to `/tmp/sa1-base-generated`.
5. Close the batch with the README gates and journal the test counts.

## Acceptance
- Given the base, when the gates run, then all pass and the counts are journaled.
- Given `--verify`, then it reports no mismatch for `aws`.

Observability: N/A. Rollback: Reversible.
