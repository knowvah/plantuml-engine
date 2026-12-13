# description-svek-driver (dsd)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #335 (umbrella #301, step 3 of 4: **description** onto the core svek driver). Planned
unattended on 2026-12-12 at `feature/parity-queue` `fecaeab4c`. The worked examples are `plans/svek-driver-core/`
(step 1) and `plans/state-svek-driver/` (step 2).

## Objective

Upstream lays out component, usecase and deployment diagrams through the one driver every cuca diagram uses:
`CucaDiagramFileMakerSvek#getTextBlock` → `GraphvizImageBuilder` → `DotStringFactory`. No simplifier runs for
`DESCRIPTION` (`CucaDiagramFileMakerSvek.java:66-70`). Description still classifies its AST, builds its own
`DotInputGraph` and reads the result back through its own copies. By the end of this step:

- Description lays out only through the core driver, and its lines draw through core `drawEdges` (D3).
- Its six pinned forks of this layer are gone, and core holds the arms they carried (D5, D6).
- Phantom groups and uids come from the core diagram (D8).
- #252, #254 (description half), #236 and #278 hold (D9). Every DOT-parity gate stays EQUAL. No conformant row is lost.

## Starting state, measured 2026-12-12 on `fecaeab4c`

| What | Today |
|---|---|
| Pipeline | `layout.ts:334` `layoutDescription(ast, theme, measurer)` → `layout-classify.ts` → `runLayout` (`layout.ts:95`, calls `layoutGraph`) → `buildGeoAndEdges` (`:214`). `renderer.ts` draws from `DescriptionGeometry`; `renderer-edge.ts` already draws with core `SvekEdge`, from its own inputs. |
| Pinned forks (`tests/architecture/svek-driver.test.ts` `STEP_COUNTS.description`) | `GraphvizImageBuilder` 3 (`layout-classify`, `layout-geo-post`, `layout-helpers-types`), `SvekNode` 2 (`layout-helpers-shape-endpoint`, `layout-leaf-type`), `CucaDiagramFileMakerSvek` 1 (`link-order`) |
| General pin (`cuca-fork-pin.json`) | 203 entries, 17 under `src/diagrams/description/`. The image, cluster-header and note rows (#302, #303, #304) stay. |
| Core driver fed description's model | 913 of 1,294 inputs give the same DOT; the rest are in [gaps.md](gaps.md) |
| Gates | Description DOT parity: 357 goldens, `size-backlog.json` (2), `label-size-backlog.json`. Survey: component 272 conformant / 4 diverged, usecase 93 / 1 oracle-error. The four diverged rows (`gevozu`, `kezodo`, `sunuju`, `vimulo`) are JLaTeXMath formulas. |
| Member probes | `ptw-nested` `maxDiffs: 39` (`package-title-wrap.authored.test.ts:121`, #278). #252, #254 and #236 have no gate row yet. |
| `dist/*.d.ts` | It must not move (stop condition 5). |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `description-svek-driver/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines, or a function over 30 NLOC / CCN 10 / 5 params.
  `src/core/svek/SvekEdge.ts` (585) must never grow.
- `npm run svg:survey` takes about 16 minutes. Run it in the background and wait on its log. Above load ~20, rerun with
  `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **Java at the pin** (D11): `git -C ~/git/knowvah/plantuml show b066ee08c:src/main/java/net/sourceforge/plantuml/<path>`.
- **Core against description's DOT** (retired at T12: since then it compares core with core, so only runs before T12
  mean anything): `npx tsx plans/description-svek-driver/measurements/list-inputs.mts > /tmp/dsd-inputs.txt`,
  then `npx tsx plans/description-svek-driver/measurements/spike-core-dot.mts --list /tmp/dsd-inputs.txt` (or name the
  `.puml` files; `-v` prints both graphs).
- **Snapshot:** `npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts capture /tmp/dsd-base` (T1, once, all
  five engines), then `… compare /tmp/dsd-base --engines description` after each task. Drop `--engines` at batch close
  and whenever a core file changed. If `/tmp/dsd-base` is gone, recapture: `git checkout <T1 sha> -- src`, capture,
  `git checkout HEAD -- src`.
- **Jar-ward:** `npx tsx plans/state-svek-driver/measurements/jar-ward.mts /tmp/dsd-base <compare-output-file>`. Every
  row must be equal or lower. A conformant row must stay at 0. `not-in-base` rows are fixtures this mission added.
- **DOT parity:** `npx vitest run tests/oracle/description-parity.ratchet.test.ts`. For core edits, also the
  `activity-legacy-`, `cheneer-`, `state-`, `class-` and `object-dot-parity.test.ts` files beside it.
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs fecaeab4c` (exit 1 = a loss).
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar; or a snapshot diff moves away from the jar; and
   you cannot state its mechanism with upstream `file:line`.
2. A pinned golden would have to be re-captured or removed, or a DOT-parity backlog entry would have to rise.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D12. Amend `decisions.md` with the date, then halt. Examples: an input still reaches
   `newrank` after T3 (D10); keeping a conformant row needs a leaf, cluster or note to draw through a core image
   (#302/#303/#304); the ELK adapter cannot answer from the core model (D7).
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry, or a signed row in `oracle/accepted-divergences.json`.

**These are not stops** (journal each):
- A file outside a task's write-set inside this repository. Change it and journal why.
- A core module that disagrees with upstream once description reaches it. Fix it to the Java, quote the line, and run
  the snapshot over all five engines.
- A unit test that reaches into a retired description helper. Rewrite it against the core class, asserting the same
  values.
- An upstream branch description does not reach: port it with a unit test that drives it directly.
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #<umbrella>.` when an open umbrella owns it, else `queue:ready` + `parity`), with the measurement and
  `file:line`, then continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the snapshot needs it, with one commit per green step.
- Author extra `.puml` probes under `tests/fixtures/` for a branch you touch, each with its oracle.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Route a leaf type to a core image instead of the D2 adapter when T11 shows equal dimensions on every input.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: snapshot, survey](batch-1/overview.md) | T1, T2 | [x] |
| [2: what core lacks](batch-2/overview.md) | T3-T7 | [x] |
| [3: the model core reads](batch-3/overview.md) | T8-T11 | [x] |
| [4: the move](batch-4/overview.md) | T12-T16 | [x] |
| [5: members](batch-5/overview.md) | T17-T19 | [x] |
| [6: fitness pin](batch-6/overview.md) | T20 | [x] |
| [exit](batch-exit/overview.md) | T21 | [x] |
| [squash](batch-squash/overview.md) | T22 | [x] |

## Done when (step 3 of #301, from #335)

- [x] `STEP_COUNTS.description` is gone: description joins `ON_CORE`. The final `cuca-fork-pin.json` is a subset of the
      base's: entries only lost.
- [x] Description lays out only through core `CucaDiagramFileMakerSvek` (ELK excepted, D7). No description file calls
      `layoutGraph`.
- [x] `ptw-nested` is in `ZERO`. The #252 and #254 fixtures and #236's five have gate rows at 0 diffs.
- [x] `assignPhantomUids` and the `Plasma` exemption are gone.
- [x] Every DOT-parity gate is EQUAL, and no backlog entry rose. 0 conformant losses in every engine against
      `fecaeab4c`. `dist/*.d.ts` is unchanged.
- [x] #335 carries the status comment, and #336 carries anything this step learned for class.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

## Pre-flight (planning, 2026-12-12, base `fecaeab4c`)

- [x] Every Modify and Read path named in the brief exists; every other path is a file the mission creates, and its
      parent directory exists (`tests/fixtures/` holds the new fixture directories).
- [x] `npm test -- --maxWorkers=4` green at `fecaeab4c`: 2541 test files passed, 1 skipped; 56840 tests passed,
      6 expected-fail, 7 skipped, 6 todo; coverage 97.3 / 93.2 / 97.74 / 98.25.
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out and contains `origin/main`; the brief creates no other branch.
- [x] Working tree clean apart from this brief and `.plan-mission-progress.md` (deleted at hand-off).
- [x] Every task spec carries an observability line and a rollback classification.
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- [x] `list-inputs.mts` and `spike-core-dot.mts` run and give the totals in `gaps.md`.
- [x] `prettier --check plans/description-svek-driver` passes.
- `typecheck`, `build` and `format:check` (whole tree) were not run at planning; T0 runs them on the base.

## Documents

- [decisions.md](decisions.md): D1 to D12, operational readiness.
- [gaps.md](gaps.md): the spike's gap list, with the Java line and the task for each.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief. It is deliberately not
regenerated: the SessionStart hook compares it with the live `.claude/settings.json`.

## Mission summary

**Outcome.** Component, usecase and deployment diagrams lay out through core `CucaDiagramFileMakerSvek` and draw their
lines with core `SvekEdge`. No description file calls `layoutGraph`, and description joins `ON_CORE`. The ELK path keeps
its engine (#305) and reads the core diagram. Uids and phantom groups come from core. 23 description files and three
core ones are retired. #236 is implemented; #252, #254 (description half) and #278 are fixed on the branch and stay open until the
merge. `jar-ward` exits 1: the 36 fixtures this mission added have no base row to compare with (journal row 37); over
the base rows it reports 4 closer and none further.

**Tasks and pre-squash shas** (tag `description-svek-driver/pre-squash`). All 23 tasks are done; none is blocked.

| batch | tasks | close sha |
|---|---|---|
| 0 | T0 | `00420383f` |
| 1 | T1, T2 | `dd8197b90` |
| 2 | T3-T7 | `5a33df7f3` |
| 3 | T8-T11 | `ff117d8c8` |
| 4 | T12-T16 | `5048e000f` |
| 5 | T17-T19 | `dec385fba` |
| 6 | T20 | `7d1b2cfcd` |
| exit | T21 | `42bcce09a` |

**Measured.** Survey: 0 lost against `fecaeab4c`; component 272 conformant / 4 diverged, usecase 93 / 1 oracle-error, as
on the base. Snapshot: 4 base rows closer to the jar, none further. The other engines have 0 diffs, except five class
rows that embed a description diagram. `dist/*.d.ts` is byte-identical. Gate counts are in the journal's last rows.

**Fork counts.** `STEP_COUNTS.description` 3/2/1 to none. General pin 203 to 192; description 17 to 6, all owned by
#302, #303 and #304.

**Decisions flagged for review.**
- T12 to T16 are one commit, and so are T18 and T19: no step between was green (journal rows 27 and 33).
- The batch 4 and 5 surveys were folded into batch 6's (rows 31 and 36).
- A port-only seam, `svekFrame`, was added beside `leafImageOf` and `minMaxOf` (row 27).
- A caller's theme still reaches lines and notes through `description-caller-links.ts` and `description-caller-note.ts`,
  but not the new label entity (#312).

**Follow-ups.** #350 (`StripeSimple`: an unknown sprite alone on a line, thirteen engines). #336 carries what this step
learned for class.
