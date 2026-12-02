# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T9 | Re-measure every engine and the member, check the d.ts, comment on #313, #222, #307, #250 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T8 | [x] |

## T9

1. If any `src/` change landed after batch 5's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. Otherwise
   batch 5's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then `cmp` `dist/*.d.ts` with `/tmp/dsq-base-dts/`: no change (stop condition 5).
4. The SVG snapshot one last time against `/tmp/dsq-svg-base`: every difference in the journal, in all five modes.
5. **Re-measure #250** with its fixtures and `scripts/oracle-render.sh`. Record still failing / now passing with the
   diff count.
6. **D4 field question:** search first (`gh issue list --search "descriptionArrowTagCascade in:body"`), then comment
   on #313: `descriptionCascadeArrowColor` and `descriptionArrowTagCascade` (d.ts lines) are caller-only after this
   step, the same question as the `state*` fields. File a new `needs-ruling` issue only if #313 is closed.
7. **Comment on #222** with `gh issue comment 222 --body-file <file>`: step 3's result (the builder source, the core
   query sites, the files retired, the theme-read count before and after, the snapshot per mode), #250's line, what is
   left for #308, and that the umbrella stays open. Comment once on #307 and once on #250 with their own lines. No
   comment may contain a `plans/<x>/README.md` path other than this brief's.
8. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review (D2's
   entity-less fallback, D4's caller tier), follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, and the fitness
  test passes.
- Given GitHub, then #222, #307 and #250 carry the result, and #313 carries the description fields.

Observability: N/A. Rollback: Reversible (comments can be edited).
