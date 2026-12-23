# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T19 | Re-measure every engine, check the d.ts, comment on #336, #301 and the members | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T18 | [x] |

## T19

1. If any `src/` change landed after batch 6's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs ebdeed9bb`: 0 lost in every engine. Otherwise
   batch 6's close stands; journal that. Journal the class, object and unknown counts, base to now.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/csd-base-dts/`: no change (stop condition 5).
4. Run the snapshot one last time over all five engines, then `jar-ward.mts`: nothing further from the jar over the base
   rows. The four other engines show 0 diffs, or only journaled core fixes.
5. **Comment on #336** with `gh issue comment 336 --body-file <file>`. Do not put a `plans/<x>/README.md` path in a
   blocked comment (the driver greps for it). Cover what core gained, the files retired, the fork counts before and
   after, the snapshot and `jar-ward` totals, the members' results, what was filed, and that the issue stays open until
   the branch merges.
6. **Comment on #301**: all four steps are on the branch, with the state of each of its done-when lines. **Comment on
   #199, #254, #332, #329 and #270** with their result, and on #302, #303 and #304 with the seams each one now retires
   for class (`leafImageOf`, `minMaxOf`, the string-drawn clusters and notes). Do not close any of them.
7. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `ebdeed9bb`, `dist/*.d.ts` is unchanged, `jar-ward` shows
  no base row further from the jar, and class forks no class of this layer.
- Given GitHub, then the issues above carry their comments.

Observability: N/A. Rollback: Reversible (comments can be edited).
