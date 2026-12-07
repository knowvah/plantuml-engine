# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T12 | Re-measure every engine, check the d.ts, file the step issues, comment on #301 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T11 | [x] |

## T12

1. If any `src/` change landed after batch 5's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. Otherwise
   batch 5's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/sdc-base-dts/`: no change (stop condition 5).
4. The snapshot one last time over all five engines against `/tmp/sdc-base`: 0 differences.
5. **File the step issues (D1)**, state first, so the queue takes it first. Search open issues for each upstream class
   first (filing rules). Each is labelled `parity` and `queue:held`, its body starts "Re-mirror umbrella #301, step N
   of 4" and ends "Blocked by #301.":
   - step 2, **state**: lay state out through core `CucaDiagramFileMakerSvek`/`GraphvizImageBuilder`, porting
     `CucaDiagramSimplifierState` and `GroupMakerState` (`svek/GroupMakerState.java:150-152`) and choosing how state's
     leaf sizes reach the core driver before #303 (D6); retire state's copies; members #201 and the state half of #254.
   - step 3, **description**: the same for description; members #252, #254, #236, #278, and the `renderer-uid.ts`
     phantom-uid residual from #301's comment of 2026-11-29.
   - step 4, **class**: the same for class; members #199 and the class half of #254.
   Each body lists the files to retire (the engine's entries in `cuca-fork-pin.json` for this layer's classes, counted
   today, and `tests/architecture/svek-driver.test.ts`'s pinned table), its members, this brief as the worked example
   (`plans/svek-driver-core/`), and the done-when from #301 it carries ("every member's done-when holds, no conformant
   row is lost, every DOT-parity gate stays EQUAL, the four gates pass, and the engine has no fork of this layer's
   classes"). Name #312 on the state and description step issues as a member that is not svek work (D8). Then add
   `Step: #<step issue>.` to each member issue (comment if you cannot edit).
6. **Comment on #301** with `gh issue comment 301 --body-file <file>`: the classes ported into core (with the survey's
   unreachable-method list), what moved in legacy activity and Chen EER (files retired, fork counts before and after),
   the snapshot input count and result, any core fix, the step issues, anything filed, and that the issue stays open
   until the branch merges and steps 2-4 land. Do not put a `plans/<x>/README.md` path in a blocked comment (the
   driver greps for it).
7. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, the snapshot is
  clean, and the activity-legacy and cheneer fork counts of this layer are 0.
- Given GitHub, then the three step issues exist in order, each member names its step, and #301 carries the summary.

Observability: N/A. Rollback: Reversible (issues can be closed; comments edited).
