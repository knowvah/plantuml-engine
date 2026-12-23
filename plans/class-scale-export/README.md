# class-scale-export (cse)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #344 (umbrella; members #344, #198, #406). Planned unattended on 2026-12-22 at
`feature/parity-queue` `0c2827e17`.

## Objective

Upstream scales a diagram once, at export: `TextBlockExporter#exportTo` measures the chrome-composed block plus its
margin, takes `scale * dpi / 96`, and `SvgGraphics#format` multiplies every number. The class engine scales its own
geometry instead, before the chrome exists. So the title, margins and canvas stay at 1x (#344), an ELK diagram is not
scaled at all (#198), and a scaled SVG sprite crashes in `USegment#affine`, which upstream never calls (#406).
By the end of this mission:

- Class draws at 1x and core `TextBlockExporter.ts#exportTo` scales it once, as state, sequence, description and
  activity already do (D1).
- Each `newpage` page exports itself, with its own scale, dimension and margin (D3).
- `scaleClassGeometry`, its four files, `class-layout-scale-resolve.ts` and every `scaleK` in class are gone (D2).

## Starting state, measured 2026-12-22 on `0c2827e17`

| What | Today |
|---|---|
| Pipeline | `layout.ts#layoutClass` ends with `resolveClassScaleFactor` then `scaleClassGeometry`; chrome and ELK never see the factor |
| Scale code | 5 source files (715 lines); `ScaledTheme` or `scaleK` in 31 class source files |
| Repros | `skinparam dpi 100` + title: 90 diffs. `scale 2` + title: 90. #198: 209. #406: error page, both forms |
| [probes/](probes/) | 72 inputs in four sets, 65 above 0 |
| Spike | [measurements/spike.patch](measurements/spike.patch): all 72 at 0. Of 12,491 corpus and fixture inputs, 17 change (all class), 16 stay at 0 and one goes from 15 to 6 |
| `dist/*.d.ts` | The spike leaves both files byte-identical |

The spike proves the design. It is not the implementation: it has casts, no tests, and leaves `scaleK` at 1 everywhere.
Read it next to the Java, then write each task test-first.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt, and
  tags `class-scale-export/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines, or a function over 30 NLOC / CCN 10 / 5 params. `src/index.ts` is at
  500 and `renderer-note.ts` at 515; `assemble-svg.ts` is at 460 and `TextBlockExporter.ts` at 458.

## Measurement commands

Type every command literally, from the repo root.

- **Java at the pin** (D8): `git -C ~/git/knowvah/plantuml show 1b659af4e:src/main/java/net/sourceforge/plantuml/<path>`.
- **Snapshot** (every engine, ELK included; about one minute):
  ```sh
  S=plans/class-scale-export/measurements/scale-snapshot.mts
  for i in 0 1 2 3; do npx tsx $S capture /tmp/cse-now --shard $i/4 > /tmp/cse-now.$i.log 2>&1 & pids[$i]=$!; done
  for i in 0 1 2 3; do wait ${pids[$i]} || echo "shard $i failed: /tmp/cse-now.$i.log"; done
  npx tsx $S compare /tmp/cse-base /tmp/cse-now   # exit 1 = a row further from the jar, or a missing one
  ```
  T0 captures `/tmp/cse-base` once. If it is gone: `git checkout <T0 sha> -- src`, capture, `git checkout HEAD -- src`.
- **Probes:** `npx tsx $S probes <dir>`, where `<dir>` holds each `.puml` with its jar `.svg`.
- **Every engine, at the exit:** `npm run svg:survey` in the background (about 16 minutes), then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs 0c2827e17` (exit 1 = a loss). Above load ~20,
  use `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with upstream
   `file:line`.
2. A pinned golden would have to be re-captured or removed. The unit tests named in the task files are not goldens.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D9. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository.
7. A row would need a new `DIVERGENCES.md` entry, or a signed row in `oracle/accepted-divergences.json`.

**These are not stops** (journal each):
- A file outside a task's write-set inside this repository. Change it and journal why.
- A unit test that asserts scaled class geometry or passes `scaleK`. Rewrite it against the assembled SVG or the 1x
  value, with the number taken from the jar or from today's 1x output.
- A residual with a separable mechanism: file it under the driver's filing rules, with the measurement and `file:line`.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the snapshot needs it, with one commit per green step.
- Author extra probes for a branch you touch, each with its oracle.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: the shared exporter layer](batch-1/overview.md) | T1, T2 | [x] |
| [2: the move](batch-2/overview.md) | T3, T4 | [x] |
| [3: pages](batch-3/overview.md) | T5 | [x] |
| [4: retire `scaleK`](batch-4/overview.md) | T6, T7, T8 | [x] |
| [5: fitness test](batch-5/overview.md) | T9 | [x] |
| [exit](batch-exit/overview.md) | T10 | [x] |
| [squash](batch-squash/overview.md) | T11 | [x] |

## Done when (from #344, #198, #406)

- [x] Both #344 repros, the #198 probe, and the #406 repro with its `dpi` form are gate rows at 0 diffs. So are a scaled
      class with an emoji and one with an SVG sprite.
- [x] `scaleClassGeometry` does not exist, and no file under `src/diagrams/class/` names `scaleK`.
- [x] `puml/theme_same_as_legacy#svg` is off the vega ratchet's expected failures.
- [x] 0 conformant losses in every engine against `0c2827e17`. `dist/*.d.ts` is unchanged.
- [x] #344, #198 and #406 carry their status comments.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

## Mission summary (2026-12-23)

Class draws at 1x and core `exportTo` scales it once. #344, #198 and #406 are fixed, and stay open until the branch merges.

| Task | Commit before the squash |
|---|---|
| T0 | `ad52284e0` |
| T1 | `1b04fba01` |
| T2 | `72b29e5e0` |
| T3 | `f5416d499` |
| T4 | `9390cdd9b` |
| T5 | `dbd5b2555` |
| T6, T7, T8 | `5ff6ce116` |
| T9 | `dce792d8f` |
| T10 | `1fa29b497`, `5e18f8be3`, `32bbae27d`, and the commit that holds this summary |

`git tag class-scale-export/pre-squash` keeps them.

**Gates** (all exit 0; `npm test` counts):

| Batches | Commit | Files passed | Tests passed |
|---|---|---|---|
| 1 | `423601e87` | 2632 | 59399 |
| 2, 3 | `dbd5b2555` | 2629 | 59420 |
| 4 | `5ff6ce116` | 2629 | 59417 |
| 5, exit | `32bbae27d` | 2630 | 59443 |

- Snapshot, 12,491 inputs against the base: 18 changed, 0 further from the jar, 0 missing.
- Survey against `0c2827e17`: 29 files, 6,318 rows, 0 verdicts moved: 6,145 conformant, 84 structural-match, 87 diverged and 2 oracle-error, before and after.
- `dist/*.d.ts`: byte-identical to the base.
- Gate rows: 98 inputs in `tests/fixtures/class-scale-export/`, all at 0.

**To review:**

- Description and activity now draw the diagram border. The exit task allowed the fix here; it took about 25 lines.
- T6 to T8 are one commit, because the files call each other (journal row 18).
- Batch 2 was gated with batch 3, and batch 5 with the exit (rows 15 and 30). The first exit run was red on one unit test, fixed in `32bbae27d` (row 33). T0's `npm test` was stopped before it finished (row 8).
- The gates ran on a frozen copy of the checkout, with 6 to 8 vitest workers, on a machine another queue kept above load 70 (row 2).
- `npm run codeql` was not run. The brief does not list it, and it is due before a push.

**Follow-ups:**

- #409: 14 more engines draw no diagram border.
- The published doc comments of the border fields in `dispatcher-types.ts` and `theme-graph-colors-b.ts` are out of date. Correcting them changes `dist/*.d.ts`, which this brief forbids (row 6).

## Pre-flight (planning, 2026-12-22, base `0c2827e17`)

- [x] `npm test` green: 2631 test files passed, 1 skipped; 59374 tests passed, 4 expected-fail, 7 skipped, 28 todo;
      coverage 97.48 / 93.7 / 97.91 / 98.39.
- [x] `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build` exit 0. `npm run codeql` was not run.
- [x] `--branch feature/parity-queue` is checked out and contains `origin/main`; the brief creates no other branch.
- [x] Working tree clean apart from this brief.
- [x] No Irreversible change: nothing to acknowledge.
- [x] Every Modify and Read path named in the brief exists; every other path is a file the mission creates.
- [x] Every task spec carries an observability line and a rollback classification.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- [x] The spike ran the full suite: the only failures are the tests that T2 and T3 name, the generated catalog, and three
      that need a git checkout.
- [x] In the spike, a `describeAuthoredRows` gate over the probes passed 68 of 68, comments included.

## Documents

- [decisions.md](decisions.md): D1 to D9, operational readiness, what is out of scope.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief. It is deliberately not
regenerated: the SessionStart hook compares it with the live `.claude/settings.json`.
