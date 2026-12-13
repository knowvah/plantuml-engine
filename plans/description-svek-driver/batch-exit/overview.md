# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T21 | Re-measure every engine, check the d.ts, comment on #335, #336 and the members | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T20 | [x] |

## T21

1. If any `src/` change landed after batch 6's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs fecaeab4c`: 0 lost in every engine.
   Otherwise batch 6's close stands; journal that. Journal the component and usecase counts, base to now.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/dsd-base-dts/`: no change (stop condition 5).
4. Run the snapshot one last time over all five engines, then `jar-ward.mts`: exit 0 over the base rows. The four other
   engines show 0 diffs, or only journaled core fixes.
5. **Comment on #335** with `gh issue comment 335 --body-file <file>`. Do not put a `plans/<x>/README.md` path in a
   blocked comment (the driver greps for it). Cover what core gained, the files retired, the fork counts before and
   after, the snapshot and `jar-ward` totals, the members' results, what was filed, and that the issue stays open until
   the branch merges.
6. **Comment on #336** with what this step learned for class: the edge-end ports (class has `applyKalEdgePorts`), the
   `StringWithArrow` port, `together`, and the shared pass type. **Comment on #236, #252, #254 and #278** with their
   result. Do not close any of them: issues close when the branch merges.
7. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `fecaeab4c`, `dist/*.d.ts` is unchanged, `jar-ward`
  exits 0, and description forks no class of this layer.
- Given GitHub, then #335, #336 and the four members carry their comments.

Observability: N/A. Rollback: Reversible (comments can be edited).
