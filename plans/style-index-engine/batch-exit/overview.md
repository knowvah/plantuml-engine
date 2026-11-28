# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T19 | Re-measure every engine and the members, check the d.ts, file the step issues and residuals, comment on #222 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T18 | [x] |

## T19

1. If any `src/` change landed after batch 5's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. Otherwise
   batch 5's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/sie-base-dts/`: no change (stop condition 5).
4. **The `sie: upstream … differs` sites** (T9-T12 recipe step 3): measure each with a probe and its jar oracle. Fix
   under the push-forward rule, or file it (`queue:held` + `parity` + `Blocked by #222.` when it is a class,
   description or state site; `queue:ready` + `parity` otherwise), and remove the comment either way.
5. **Re-measure the members** with the issue's own repro and `scripts/oracle-render.sh`: #255, #261, #250, #220,
   #258, #292, #238, #244, #243 (and #221/#245, done in T18). For each, record: still failing / now passing, with the
   diff count. A member that now passes on its own done-when gets a comment with the evidence (it still closes with
   the umbrella; do not close it).
6. **File the step issues (D1)**, in this order so the queue takes them in this order, each labelled `parity` and
   `queue:ready`, body starting "Re-mirror umbrella #222, step N of 4" and ending "Blocked by #222.":
   - step 2, **state**: the state engine queries merged styles per element (`StyleQueries`,
     `StyleBuilder#getMergedStyle`) instead of `style-cascade-state.ts` and the state theme buckets; `Stereogroup` in
     `CommandCreateState`/`CommandCreatePackageState`; members #292, #238, #244, #243;
   - step 3, **description**: the same for `style-cascade-description.ts` and the description `*ByStereo` readers;
     member #250;
   - step 4, **class**: the same for `style-cascade-class-*.ts`, `style-map-theme.ts:66`, the `*ByStereo` maps and the
     skin merge (`SkinParam.java:181-232`, `TitledDiagram.java:159-182`); members #220, #258, #255, #261.
   Each body lists the files to retire (`grep -rl` today), its members with their T19 status, and the done-when from
   #222 that it carries ("every member's done-when holds, no conformant row is lost, the four gates pass"). Then add to
   each member issue a line `Step: #<step issue>.` (comment if you cannot edit).
7. **Comment on #222** with `gh issue comment 222 --body-file <file>`: what step 1 ported (class list, the
   `StyleQueries` count, the callers moved), the storage dumps' source, `cov-err-style` and the `style-2997` gate
   before/after, the `stereogroup` gate, the member table from step 5, the step issues, anything filed, and that the
   issue stays open until the branch merges and steps 2-4 land.
8. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, and no
  `sie: upstream` comment remains in `src/`.
- Given GitHub, then the three step issues exist in order, each member names its step, and #222 carries the summary.

Observability: N/A. Rollback: Reversible (issues can be closed; comments edited).
