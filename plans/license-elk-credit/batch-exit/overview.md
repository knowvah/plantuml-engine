# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Re-measure every engine, check the d.ts, comment on #282, write the summary | orchestrator | `docs/parity-report.md`, `tests/oracle/svg-conformance/parity-*.json`, this brief | T2 | [x] |

## T3

1. If any `src/` change landed after batch 2's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`; 0 lost in every engine. Otherwise
   batch 2's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then `diff -r /tmp/lec-base-dts dist` limited to `*.d.ts`: no change (stop condition 5).
4. Comment on #282 (`gh issue comment 282 --body-file plans/license-elk-credit/issue-comment.md`):
   - the line printed, its position (D1), and that nothing credits elkjs (D2, with the grep result);
   - the three re-signed rows, numbers before (159 / 188) and after, and the new page size;
   - the commit range, and that the issue stays open until the branch merges (`Refs`, not `Closes`).
5. Write the README "Mission summary" (tasks, pre-squash commit shas, row numbers before and after, decisions flagged
   for review: D1 position and D4 signature form), tick the batches, run the README gates, commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, and #282
  carries the summary comment.
- Given the authored ratchet, then the three license rows are re-signed and every other row is unchanged.

Observability N/A — no new observable operations. Rollback Reversible.
