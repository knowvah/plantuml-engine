# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T14 | Re-measure every engine, check the d.ts, comment on #334, #335, #336 and the members | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T13 | [x] |

## T14

1. If any `src/` change landed after batch 6's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs d2dbfba4c`: 0 lost in every engine.
   Otherwise batch 6's close stands; journal that. Journal state's conformant count, base to now.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/ssd-base-dts/`: no change (stop condition 5).
4. Run the snapshot one last time over all five engines, then `jar-ward.mts`: exit 0. Legacy activity, Chen EER,
   description and class show 0 diffs, or only journaled core fixes.
5. **Comment on #334** with `gh issue comment 334 --body-file <file>`. Do not put a `plans/<x>/README.md` path in a
   blocked comment (the driver greps for it). Cover:
   - what core gained (the four classes, the seams and the issues that retire them, the merge, the kermor arm);
   - the state files retired, and the fork counts before and after (`STEP_COUNTS.state` 13 → 0, general pin);
   - the snapshot and `jar-ward` totals;
   - the members' results;
   - what was filed;
   - that the issue stays open until the branch merges.
6. **Comment on #335 and #336**, each with what this step learned that applies to it: the seam shapes D2/D4, the
   read-back pattern, and the core arms of #329 and #254 ready for their halves. **Comment on #201, #254, #275 and
   #329** with their state result. Do not close any of them: issues close when the branch merges.
7. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `d2dbfba4c`, `dist/*.d.ts` is unchanged, `jar-ward`
  exits 0, and state forks no class of this layer.
- Given GitHub, then #334, #335, #336 and the four members carry their comments.

Observability: N/A. Rollback: Reversible (comments can be edited).
