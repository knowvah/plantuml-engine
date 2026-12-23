# Exit

Measure every engine, then report.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T10 | Survey, `dist/*.d.ts`, the issue comments, the residual | inline | `docs/parity-report.md`, `parity-*.json`, this brief | T9 | [x] |

## T10

1. `npm run svg:survey` in the background, then `verdict-diff.mjs 0c2827e17`: 0 lost in every engine. Journal the
   counts, base to now.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/cse-base-dts/`: no change (stop condition 5).
4. File the residual found in planning, after a search for an existing issue: description and activity draw no
   `diagramBorderColor` or `diagramBorderThickness` border (`core/TextBlockExporter.java:326-343`), 1 diff each. Core
   `diagram-border.ts` now holds the function. Fix it here instead if that takes under ~20 lines and moves no
   conformant row.
5. Comment on #344, #198 and #406 with `gh issue comment <N> --body-file <file>`: the gate rows, the files retired, the
   survey result, and that the issue stays open until the branch merges. Do not close any of them. Do not put a
   `plans/<x>/README.md` path in a blocked comment: the driver greps for it.
6. Write a "Mission summary" in the README: tasks and pre-squash shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `0c2827e17`, and `dist/*.d.ts` is unchanged.
- Given GitHub, then the three issues carry their comments, and the residual is fixed or filed.

Observability: N/A. Rollback: Reversible.
