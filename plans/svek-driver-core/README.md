# svek-driver-core (sdc)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #301 (umbrella, layer 4 of 8: the svek driver and edges). Planned unattended on 2026-12-04 at
`feature/parity-queue` `16049e62d`. This mission is **step 1** of the umbrella (D1): port into `src/core/` the classes
of this layer that core lacks, and prove them on the two engines already built on core entities, links, images and
clusters (legacy activity, then Chen EER), retiring those two engines' copies. State, then description, then class are
later missions that this one files at exit.

## Objective

Upstream lays out every cuca diagram through one driver: `CucaDiagramFileMakerSvek#getTextBlock` →
`GraphvizImageBuilder#buildImage` → `DotStringFactory` (`createDotString`, `getSvg`, `solve`) over `SvekNode`s and
`SvekEdge`s registered in a `Bibliotekon`, returning a `SvekResult`. The port has no core copy of that driver: five
engines each build their own DOT graph, and legacy activity and Chen EER hold near-identical copies of one another
(`getOrderedLinks`, the dzeta separators, the edge texts, the DOT build, the svek result). By the end:

- `src/core/svek/` holds `GraphvizImageBuilder`, `CucaDiagramFileMaker`/`CucaDiagramFileMakerSvek`,
  `DotStringFactory`, `SvekNode`, `ClusterManager`, `ColorSequence`, `Bibliotekon` (the real class, replacing the
  `abel/` stub), the `SvekResult` class, and `SvekEdge`'s construction half
  (texts, DOT line, solve) beside the drawing half that exists. `src/core/dot/` holds `DotData` and
  `CucaDiagramSimplifierActivity`; `src/core/svek/GroupMakerActivity.ts` moves from the engine (D5).
- Legacy activity and Chen EER lay out and draw through them. Their copies (`activity-legacy-{dot,dot-ends,links,
  spacing,edge-text}.ts`, `layout-geometry.ts`, `renderer-svek-result.ts`; the `cheneer-*` twins) are gone.
- Every activity-legacy and cheneer SVG and DOT graph is byte-identical to the base (D4), and every DOT-parity gate
  stays EQUAL.

Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. The layer: `sourceforge/plantuml/svek/{GraphvizImageBuilder,
CucaDiagramFileMakerSvek,DotStringFactory,SvekNode,SvekEdge,SvekResult,Bibliotekon,GroupMakerActivity}.java`,
`sourceforge/plantuml/dot/{DotData,CucaDiagramSimplifierActivity}.java`.

## Starting state, measured 2026-12-04 on `16049e62d`

| What | Today |
|---|---|
| Core svek | `SvekEdge.ts` (585 lines, drawing half only: `SvekEdgeInput` → `drawU`), `SvekResult.ts` (two constants + `svekDimension`/`svekInkShift`), `GeneralImageBuilder.ts`, `Cluster.ts`, `ClusterHeader.ts`, `EntityImageDegenerated.ts`, `image/*` (58). `abel/Bibliotekon.ts` is a one-method interface stub. |
| Dot-engine seam | `src/core/graph-layout.ts#layoutGraph(DotInputGraph)` → `@knowvah/dot-engine` builder; read-back `graph-layout-svek-read.ts` (the jar's `-Tsvg` text read, DIVERGENCES "RETIRED (lgm-T0b)"). `svek-dot-*.ts` serialise a `DotInputGraph` to DOT text for the parity gates only. |
| Copies of this layer | activity-legacy 12 files / 2,018 lines; cheneer 9 / 1,232; state 13; description 6; class 20 (files whose `@see` names a class of this layer). |
| Fork pin (`tests/architecture/cuca-fork-pin.json`) | 204 entries; this layer's classes core ports today: `SvekEdge` 23, `SvekResult` 8, `Bibliotekon` 4. `GraphvizImageBuilder`, `DotStringFactory`, `SvekNode`, `CucaDiagramFileMakerSvek` are not counted until core ports them. |
| DOT-parity goldens | `oracle/goldens/activity-legacy` 225, `cheneer` 66, `state` 269, `description` 357, `class` 720. |
| Survey | committed `tests/oracle/svg-conformance/parity-*.json` at the base (activity 863 conformant / 14 diverged / 1 structural; state 297/2; class 872/0/2; component 272/4; usecase 92). |
| `dist/*.d.ts` | names no svek type. It must not move (stop condition 5). |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `svek-driver-core/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- **The snapshot (D4) after every task from T3 on**, engines `activity-legacy,cheneer`: 0 differences. At each batch
  close, all five engines: 0 differences, or each one journaled with upstream `file:line` and a survey showing it
  moves toward the jar.
- A task that adds a core class of this layer regenerates `tests/architecture/cuca-fork-pin.json` with
  `npx tsx scripts/update-cuca-fork-pin.ts` **in the same commit** and journals the added entries (the test's own
  header allows this). A task that retires a copy regenerates it too; that diff only removes entries.
- New exports need `npm run catalog` (drift-gated). Run `npm run parity:dashboard` at every batch close.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC / CCN 10 / 5 params.
  `src/core/svek/SvekEdge.ts` is already 585: never add to it; new `SvekEdge` code goes in a sibling (D3).
- `npm run svg:survey` takes about 16 minutes at normal load. Run it in the background and wait on a marker in its log.
  At load above ~20 it times out whole worker blocks: rerun with `SVG_PARITY_TIMEOUT_MS=240000
  SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **Snapshot (T1 writes it):** `npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts capture /tmp/sdc-base`
  (T1, once, all five engines) and `npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts compare /tmp/sdc-base
  --engines activity-legacy,cheneer` (every task from T3; drop `--engines` at batch close). If `/tmp/sdc-base` is gone,
  recapture it with a clean tree: `git checkout <T1 sha> -- src`, capture, then `git checkout HEAD -- src`.
- **DOT parity:** `npx vitest run tests/oracle/activity-legacy-dot-parity.test.ts tests/oracle/cheneer-dot-parity.test.ts`
  (read the collected count).
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   upstream `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D8. Amend `decisions.md` with the date, then halt. Example: a core class cannot reach a
   value the engine copy reads without importing from `src/diagrams/` (D5), or the seam cannot carry a DOT attribute
   `createDotString` writes (D2).
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- A core module that disagrees with upstream once a consumer reaches it. Fix it to the Java, quote the line, and run
  the snapshot over all five engines. Journal it.
- A unit test that reaches into a retired engine helper (`buildActivityLegacyDot`, `solveChen`, `getSeparators`, …).
  Rewrite it against the core class, asserting the same values, and journal each one.
- An upstream branch neither consumer reaches (`alignEdgesAtLabelNodes`, `DotMode.NO_LEFT_RIGHT_AND_XLABEL`, the
  `isOpalisable` note fold): port it with a unit test that drives it directly (CLAUDE.md: the long tail is the
  deliverable).
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #<umbrella>.` when an open umbrella owns its mechanism, else `queue:ready` + `parity`), with the
  measurement and `file:line`, and continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the snapshot needs it; one commit per green step.
- Author extra `.puml` probes for a branch you touch (each with its oracle from `scripts/oracle-render.sh`); add them
  under `tests/fixtures/activity-legacy/` or `tests/fixtures/cheneer/` so the snapshot and the survey cover them.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Rerun a timed-out vitest or survey at lower load before you call the timeout a finding.

## Blast radius

- **Data model / API:** none public. `DotInputGraph`, `DotLayoutResult` and `layoutGraph` are unchanged (D2).
  `dist/*.d.ts` must stay byte-identical (T0 snapshot, exit check).
- **Dependencies:** nothing new. No new service; `@knowvah/dot-engine` is reached only through `layoutGraph`.
- **Behaviour:** identical by construction (D4). Class, description and state keep their own pipelines this mission;
  only shared core files they import (`SvekEdge.ts`, `SvekResult.ts`, `Cluster.ts`, `abel/Link.ts`) may change, and the
  five-engine snapshot guards that.

| File | Action | Task |
|---|---|---|
| `plans/svek-driver-core/measurements/svek-snapshot.mts` | Create | T1 |
| `plans/svek-driver-core/survey.md` | Create | T2 |
| `src/core/dot/DotData.ts`, `src/core/svek/{Bibliotekon,ClusterManager,ColorSequence}.ts`; `src/core/abel/{Bibliotekon,Link,LinkBase}.ts` | Create / Delete / Modify | T3 |
| `src/core/svek/SvekNode.ts` | Create | T4 |
| `src/core/svek/svek-edge-*.ts` siblings (`SvekEdge` construction half, D3) | Create | T5 |
| `src/core/svek/DotStringFactory.ts` | Create | T6 |
| `src/core/svek/GraphvizImageBuilder.ts` | Create | T7 |
| `src/core/svek/{SvekResult,CucaDiagramFileMaker,CucaDiagramFileMakerSvek,GroupMakerActivity}.ts`, `src/core/dot/CucaDiagramSimplifierActivity.ts` | Modify / Create | T8 |
| `src/diagrams/activity-legacy/{layout,layout-elk,renderer,renderer-edge,renderer-cluster,renderer-opale,CucaDiagramSimplifierActivity,GroupMakerActivity,activity-legacy-*}.ts`, `layout-geometry.ts`, `renderer-svek-result.ts` | Modify / Delete | T9a, T9b |
| `src/diagrams/cheneer/{layout,renderer,renderer-edge,cheneer-*}.ts`, `layout-geometry.ts`, `renderer-svek-result.ts` | Modify / Delete | T10 |
| `tests/architecture/svek-driver.test.ts` | Create | T11 |
| `tests/unit/core/svek/*.test.ts`, `tests/unit/core/dot/*.test.ts` (new); `tests/unit/{activity-legacy,cheneer}/*.test.ts` that reach retired helpers | Create / Modify | each task |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json`, `cuca-fork-pin.json` | Modify | every task / batch close |

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: snapshot harness, method survey](batch-1/overview.md) | T1, T2 | [x] |
| [2: the core driver](batch-2/overview.md) | T3-T8 | [x] |
| [3: legacy activity onto the driver](batch-3/overview.md) | T9a, T9b | [x] |
| [4: Chen EER onto the driver](batch-4/overview.md) | T10 | [x] |
| [5: fitness test, retire the stubs](batch-5/overview.md) | T11 | [x] |
| [exit](batch-exit/overview.md) | T12 | [x] |
| [squash](batch-squash/overview.md) | T13 | [x] |

## Done when (step 1 of #301)

- [x] `src/core/` ports every method of `GraphvizImageBuilder`, `CucaDiagramFileMaker`, `CucaDiagramFileMakerSvek`,
      `DotStringFactory`, `SvekNode`, `Bibliotekon`, `ClusterManager`, `ColorSequence`, `DotData`, `SvekResult`,
      `GroupMakerActivity`, `CucaDiagramSimplifierActivity` and `SvekEdge`'s construction (`SvekEdge.java:227-415`,
      `appendLine` `:417-627`, `solveLine` `:675-824`, the dzetas `:1190-1235`, `manageCollision` `:1236-1249`) with a
      `@see`, or journals a method as unreachable from any engine with the reason, after reading it.
- [x] Legacy activity and Chen EER lay out and draw only through those classes; `cuca-fork-pin.json` lists no
      `src/diagrams/{activity-legacy,cheneer}` fork of this layer, and `tests/architecture/svek-driver.test.ts` keeps it so.
- [x] The snapshot shows 0 differences over all five engines against T1's capture; every DOT-parity gate stays EQUAL.
- [x] 0 conformant losses in every engine, base survey against final survey; `dist/*.d.ts` unchanged.
- [x] The state, description and class step issues are filed and #301 carries the status comment (T12).
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

The rest of #301's done-when (class, description and state on the core driver; members #199, #201, #236, #252, #254,
#278, #312) belongs to the next three steps (D1, D8).

## Mission summary

**Outcome.** Step 1 of #301 is done. `src/core/svek/` and `src/core/dot/` port the svek driver layer:
`GraphvizImageBuilder`, `CucaDiagramFileMaker(Svek)`, `DotStringFactory`, `SvekNode`, `Bibliotekon`,
`ClusterManager`, `ColorSequence`, `DotData`, the `SvekResult` class, `GroupMakerActivity`,
`CucaDiagramSimplifierActivity` and `SvekEdge`'s construction half. Methods that are unreachable here are journaled
with their reason (`survey.md`, journal rows 4-11). Legacy activity and Chen EER lay out and draw only through it. The
engines lost 3,062 lines and core gained 3,746. This layer's forks went from 30 rows in 14 files to 0 for activity
legacy, and from 17 rows in 8 files to 0 for Chen EER. The general fork pin went from 252 to 205 entries, and entries
were only ever removed.

**Tasks and pre-squash commits** (tag `svek-driver-core/pre-squash`):

| task | commit |
|---|---|
| brief | `780c5df33` |
| T0, batch 0 close | `5d387d568` |
| T1 snapshot harness | `9c488c9c2` |
| T2 method survey | `88d3cd4f4` |
| batch 1 close | `76e795beb` |
| T3 `DotData`, `Bibliotekon`, `ClusterManager`, `ColorSequence` | `351d0fcee` |
| T4 `SvekNode` | `4993dad14` |
| T5 `SvekEdge` construction | `38b381fa7` |
| T6 `DotStringFactory` | `ede005a3f` |
| T7 `GraphvizImageBuilder` | `67d3d3992` |
| T8 `SvekResult`, the file makers, `GroupMakerActivity` | `d0371f138` |
| batch 2 close | `9bfd9d2bb` |
| T9a+T9b legacy activity | `38acf7bdd` |
| batch 3 close | `31cf28382` |
| T10 Chen EER | `f0c3f2724` |
| batch 4 close | `aedd760d0` |
| T11 fitness test | `8b84f06f5` |
| batch 5 close | `a478afcc3` |
| T12 exit | this commit |

**Gates.**
- Final tree, gates run on `8b84f06f5`, the last commit that changed `src/` or `tests/`: 2452 test files passed
  (1 skipped); 52320 tests passed, 5 expected-fail, 7 skipped, 6 todo. `typecheck`, `lint`, `build` and
  `format:check` all exit 0.
- The five-engine snapshot (4,474 inputs) showed 0 diffs at every task and every batch close.
- DOT-parity: activity-legacy has 225 goldens and cheneer 66, all EQUAL.
- `verdict-diff.mjs 16049e62d` lost 0 rows, with 0 timeouts or errors, at batches 2-5.
- `dist/*.d.ts` is unchanged against `/tmp/sdc-base-dts/`.

**Decisions flagged for review.**
- T9a and T9b landed as one commit (row 13). The renderer read only the copies' geometry type, so a T9a-only commit
  would not have compiled.
- Core `SvekEdge#getCluster2` now throws with the port's `IllegalArgumentException: SvekEdge#getCluster2 (<name>)`
  message (row 15). This keeps the Chen crash page for a link to the root byte-identical. The jar's message is empty
  and the jar errors.
- `SvekResult#getDotStringFactory()` is a port-only read accessor, so tests can read the solved pass (row 13).
- `svekDriverSeamsOf(measurer)` is a new core helper, the port's `FileFormatOption` stand-in (rows 11, 13).
- The maker choice in `layout.ts` (`CucaDiagram#createImage`: ELK first, then svek) is cited in prose, as it was
  before. Core `CucaDiagram` does not port `createImage`, so the choice is a pre-existing fork, unpinned and owned by
  #305 (row 13).
- The `note on link` merge stays the legacy-activity copy's `computeMergedLabelBox`, in core, until the state step
  re-mirrors it (row 8).

**Follow-ups.**
- Step issues: #334 (state), #335 (description), #336 (class). Each is `queue:held` and blocked by #301.
- The member issues carry a `Step:` line.
- #301 carries the status comment.
- The remaining activity-legacy and cheneer pin rows are the ELK maker's (#305).

## Documents

- [decisions.md](decisions.md): D1 to D8, operational readiness, auto-confirmed decisions, pre-flight.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `scripts/oracle-render.sh`, `git`, `gh`). It is deliberately not regenerated: the SessionStart
hook compares it with the live `.claude/settings.json`.
