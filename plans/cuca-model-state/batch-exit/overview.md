# Exit

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T11 | Re-measure every engine and #274, check the d.ts, file the step issues, comment on #299 | orchestrator | `docs/parity-report.md`, `parity-*.json`, this brief | T10 | [x] |

## T11

1. If any `src/` change landed after batch 5's close survey, rerun `npm run svg:survey` and
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. Otherwise
   batch 5's close stands; journal that.
2. `npm run parity:dashboard`. If `docs/parity-report.md` differs only in timestamps, leave it at HEAD and journal it.
3. `npm run build`, then compare `dist/*.d.ts` with `/tmp/cms-base-dts/`: no change (stop condition 5).
4. The AST snapshot one last time against `/tmp/cms-ast-base`: 0 unexplained differences.
5. **Re-measure #274** with the issue's repro and `scripts/oracle-render.sh`, and record still failing / now passing
   with the diff count (T6 decided which layer owns it).
6. **File the step issues (D1)**, description first so the queue takes it first. Each is labelled `parity` and
   `queue:held` (the driver's umbrella rule, `.claude/mission-driver.sh:70`), its body starts "Re-mirror umbrella
   #299, step N of 3" and ends "Blocked by #299.":
   - step 2, **description**: move the description engine onto the core cuca model the way this mission moved state
     (a `DescriptionDiagram` port onto `CucaDiagram`, the parser's actions through it, the AST as a projection,
     `HideOrShow`, `Plasma` names); members #272, #273.
   - step 3, **class**: the same for class (`ClassDiagram`, `class-namespace-resolve.ts`, the 13 hide-fold files);
     members #203, #277.
   Each body lists the files to retire (the engine's entries in `cuca-fork-pin.json` for this layer's classes, counted
   today), its members, this mission's brief as the worked example (`plans/cuca-model-state/`), and the done-when
   from #299 it carries ("every member's done-when holds, no conformant row is lost, the four gates pass, and the
   engine has no fork of this layer's classes"). Then add `Step: #<step issue>.` to each member issue (comment if you
   cannot edit).
7. **Comment on #299** with `gh issue comment 299 --body-file <file>`: step 1's verdict (the method list, anything
   ported into core), what moved in state (files retired, forks 19 → 0, the AST snapshot input count and result), any
   core fix, #274's outcome, the step issues, anything filed, and that the issue stays open until the branch merges
   and steps 2-3 land.
8. Write the README "Mission summary": tasks, pre-squash commit shas, gate counts, decisions flagged for review,
   follow-ups. Tick the batches, run the README gates, and commit.

## Acceptance
- Given the final tree, then every engine shows 0 lost against `<base>`, `dist/*.d.ts` is unchanged, and the state
  fork count of this layer is 0.
- Given GitHub, then the two step issues exist in order, each member names its step, #274 names its owner, and #299
  carries the summary.

Observability: N/A. Rollback: Reversible (issues can be closed; comments edited).
