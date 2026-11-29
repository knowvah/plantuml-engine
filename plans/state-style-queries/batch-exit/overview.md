# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T11 | Re-measure every engine and the members, check the d.ts, file the D4 question, comment on #222 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T10 | [x] |

## T11

1. If any `src/` change landed after batch 5's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. Otherwise
   batch 5's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then `cmp` `dist/*.d.ts` with `/tmp/ssq-base-dts/`: no change (stop condition 5).
4. The SVG snapshot one last time against `/tmp/ssq-svg-base`: every difference in the journal, in all five modes.
5. **Re-measure the members** with each issue's repro and `scripts/oracle-render.sh`: #292, #238, #244, #243. Record
   still failing / now passing with the diff count.
6. **File the D4 question** as a `needs-ruling` + `parity` issue: the `state*` graph fields of the public `Theme` are
   now read only when a caller sets them (list them, with their d.ts lines); keep them as caller knobs, or delete them
   from the type (a d.ts change, the #156 precedent). Apply the driver's filing rules (search first).
7. **Activity's arrow font (D1):** render `activityDiagram { arrow { FontStyle bold } }` on a labelled activity arrow
   through `scripts/oracle-render.sh` and the port. If they differ, file it under the #292 ruling (`queue:held`,
   `Blocked by #222.` since the umbrella owns the mechanism), else journal that it matches.
8. **Comment on #222** with `gh issue comment 222 --body-file <file>`: step 2's result (the skin param, the core query
   sites, the files retired, the theme-read count before and after, the snapshot result per mode), the members table,
   the issues filed, that #307 and #308 can take this brief as the worked example, and that the umbrella stays open.
   Comment once on each member with its own line of that table.
9. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review (D2's
   dispatch location, D4's caller tier), follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, and the
  fitness test passes.
- Given GitHub, then #222 and each member carry the result, and the D4 issue exists with `needs-ruling`.

Observability: N/A. Rollback: Reversible (issues can be closed; comments edited).
