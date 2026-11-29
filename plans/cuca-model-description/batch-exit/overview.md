# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T12 | Re-measure every engine and the members, check the d.ts, comment on #310 and #299 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T11 | [x] |

## T12

1. If any `src/` change landed after batch 5's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. Otherwise
   batch 5's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/cmde-base-dts/`: no change (stop condition 5).
4. The AST snapshot one last time against `/tmp/cmde-ast-base`: 0 unexplained differences.
5. **Re-measure #272 and #273** with their repros (issue bodies) and `scripts/oracle-render.sh`; record passing or the
   traced owner, with the diff and comment counts.
6. **Comment on #310** (`gh issue comment 310 --body-file <file>`): step 1's verdict for description (the method list,
   `AbstractEntityDiagram` ported, state and cheneer reparented), what moved (files retired, forks 9 → N, snapshot
   input count and result), any core fix, #272/#273 outcomes, anything filed, and that the issue closes when the
   branch merges. **Comment on #299** with a three-line status: step 2 landed on the branch, members #272/#273, step 3
   is #311. Comment on #272 and #273 with their outcome.
7. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, and the
  description fork count of this layer is 0 (or each residual names its umbrella).
- Given GitHub, then #310, #299, #272 and #273 carry the outcome.

Observability: N/A. Rollback: Reversible (comments can be edited).
