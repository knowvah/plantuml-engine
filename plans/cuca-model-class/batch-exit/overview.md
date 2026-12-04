# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T12 | Re-measure every engine and the members, check the d.ts, comment on #311, #299, #203, #277 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T11 | [x] |

## T12

1. If any `src/` change landed after batch 5's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. Otherwise
   batch 5's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/cmc-base-dts/`: no change (stop condition 5).
4. The AST snapshot one last time against `/tmp/cmc-ast-base`: 0 unexplained differences.
5. **Re-measure #203 and #277** with their repros (issue bodies) and `scripts/oracle-render.sh`; record passing or the
   traced owner, with the diff and comment counts.
6. **Umbrella check.** Count the forks of the seven classes across `src/diagrams/{class,description,state}` in the pin.
   For each remaining entry name its owner umbrella. Read #299's done-when and state, line by line, whether it holds.
7. **Comment on #311** (`gh issue comment 311 --body-file <file>`): step 1's verdict for class (the method list,
   `AbstractClassOrObjectDiagram` ported, `ClassDiagram` ported), what moved (files retired, forks 29 -> N, snapshot
   input count and result), any core fix, #203/#277 outcomes, anything filed, and that the issue closes when the branch
   merges. **Comment on #299** with the step-6 verdict (all three steps landed on the branch; members #203, #272,
   #273, #274, #277; done-when line by line). Comment on #203 and #277 with their outcome. No comment may contain a
   `plans/<x>/README.md` path (the driver greps comments for one).
8. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, and the class
  fork count of this layer is 0 (or each residual names its umbrella).
- Given GitHub, then #311, #299, #203 and #277 carry the outcome.

Observability: N/A. Rollback: Reversible (comments can be edited).
