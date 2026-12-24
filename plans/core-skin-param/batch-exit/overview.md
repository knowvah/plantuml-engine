# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T12 | Survey every engine, check the d.ts, file the residual, comment on #350 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T11 | [x] |

## T12

1. `npm run svg:survey` in the background, then `verdict-diff.mjs` against the base (README): 0 lost in every engine.
   Journal the counts, base to now.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/csp-base-dts/`: no change (stop condition 5).
4. Run the snapshot one last time. Every `DIFF` is journaled.
5. **The title guillemet residual** (D9): measure a stereotype in a title under `skinparam guillemet false` for three other
   engines, search the open issues, then file one (`queue:ready` + `parity`) or comment on the one that holds it. Put its
   number in the `guillemet-regex` row's reason.
6. **Comment on #350** with `gh issue comment 350 --body-file <file>`: the one class, the 15 files deleted (13 copies, listsprite, `timing-font-param.ts`), the probe
   counts before and after, the snapshot and survey totals, what was filed, and that the issue stays open until the branch
   merges. Do not close it.
7. Write a "Mission summary" in the README: tasks, pre-squash shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost, `dist/*.d.ts` is unchanged, and the only `OPEN` row of the gate is
  `guillemet-regex`.
- Given GitHub, then #350 carries its comment, and the residual has an issue number.

Observability: N/A. Rollback: Reversible (comments can be edited).
