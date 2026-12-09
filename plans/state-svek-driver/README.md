# state-svek-driver (ssd)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #334 (umbrella #301, step 2 of 4: **state** onto the core svek driver). Planned unattended on
2026-12-07 at `feature/parity-queue` `d2dbfba4c`. The worked example is `plans/svek-driver-core/` (step 1). Its
journal records every mechanism this step meets again.

## Objective

Upstream lays out every cuca diagram through one driver: `CucaDiagramFileMakerSvek#getTextBlock` (state:
`CucaDiagramSimplifierState` → `GroupMakerState` per autarkic composite) → `GraphvizImageBuilder` →
`DotStringFactory` over `SvekNode`/`SvekEdge`. Step 1 ported that driver into `src/core/`. State still builds its own
DOT graphs (`state-dot-graph.ts`, `state-composite-pass*.ts`), runs its own passes, and reads them back into a
`StateGeometry`. By the end of this step:

- Core holds `CucaDiagramSimplifierState`, `GroupMakerState`, `InnerStateAutonom` and `ConcurrentStates` (D5), the
  kermor cluster-note arm of `DotStringFactory#solve`, and upstream's `note on link` merge (D6). Two port-only seams
  carry state's leaf images and pass extents until #302/#303 (D2, D4).
- State lays out only through the core driver. Its transitions draw through core `SvekEdge` (D3). Its 13 pinned forks
  of this layer are gone, along with the composite-pass pipeline that fed them.
- #201, #254 (state half), #275 and #329 (state half) hold (D7). Every DOT-parity gate stays EQUAL. No conformant row
  is lost.

The upstream root is `~/git/knowvah/plantuml/src/main/java/net/`. The layer: `sourceforge/plantuml/dot/
CucaDiagramSimplifierState.java`, `svek/{GroupMakerState,InnerStateAutonom,ConcurrentStates,GraphvizImageBuilder,
DotStringFactory,SvekEdge,SvekResult}.java`.

## Starting state, measured 2026-12-07 on `d2dbfba4c`

| What | Today |
|---|---|
| State pipeline | `layout.ts:427` `layoutState(StateDiagramAST)`: flat path `state-dot-graph.ts:341` → `layoutGraph` (`layout.ts:268`); composite path `state-composite-geo.ts:446` → `state-composite-pass.ts` (`layoutGraph` at `:291` per autonom/concurrent pass, `:361` top). The renderer `renderer.ts:339` reads `StateGeometry` and draws its own transitions (`state-renderer-transitions.ts`). |
| Pinned forks (`svek-driver.test.ts` `STEP_COUNTS.state`) | `GraphvizImageBuilder` 4 (`state-composite-autonom`, `-pass-edges`, `state-note-attach`, `state-note-lines`), `SvekEdge` 5 (`ast`, `state-composite-edge-label`, `state-dot-graph`, `state-link-note-merge`, `state-note-lines`), `SvekResult` 2 (`state-composite-drawn-rects`, `state-hidden`), `DotStringFactory` 1 (`state-dot-graph`), `SvekNode` 1 (`state-leaf-node`). |
| General pin (`cuca-fork-pin.json`) | 43 state entries. This layer's are above; the images (#303), `Cluster`/`ClusterHeader` (#302) and notes (#304) rows stay. |
| Core `unported:` this step owns | `CucaDiagramFileMakerSvek.ts` `STATE` arm; `DotStringFactory.ts:326-328` kermor cluster notes; `GraphvizImageBuilder.ts:188-190` overrides other than `InnerActivity`/`EntityImageState`. |
| Gates | State DOT-parity: 269 goldens (`tests/oracle/state-dot-parity.test.ts`, backlogs `size-`/`direction-`/`label-size-backlog.json`). Survey: state 297 conformant / 2 diverged; activity 863/14/1 structural; class 872/2 structural; component 272/4; usecase 92/1/1 oracle-error. |
| Member probes | `state-edge-emoji` `maxDiffs: 3` (`emoji-edge-artwork.authored.test.ts:58`, #201); `hnh-state-two-notes` `maxComments: 2` (`hidden-note-host.authored.test.ts:158`, #275); #329's state repro has 36 diffs (issue body). |
| `dist/*.d.ts` | names no svek type. It must not move (stop condition 5). |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `state-svek-driver/pre-squash`. Never push: the user reviews, signs and pushes.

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

- **Snapshot** (step 1's harness, reused): `npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts capture
  /tmp/ssd-base` (T1, once, all five engines), then `… compare /tmp/ssd-base --engines state` after each task. Drop
  `--engines` at batch close, and whenever a core file other engines import changed. If `/tmp/ssd-base` is gone,
  recapture from a clean tree: `git checkout <T1 sha> -- src`, capture, `git checkout HEAD -- src`.
- **Jar-ward check** (T1 writes it): `npx tsx plans/state-svek-driver/measurements/jar-ward.mts /tmp/ssd-base
  <compare-output-file>`. For each `DIFF` input, it prints the `compareSvg` diff count against the jar for the base and
  for now. Every row must be equal or lower. A conformant row must stay at 0.
- **DOT parity:** `npx vitest run tests/oracle/state-dot-parity.test.ts`. For core edits, also
  `tests/oracle/activity-legacy-dot-parity.test.ts`, `tests/oracle/cheneer-dot-parity.test.ts`.
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs d2dbfba4c` (exit 1 = a loss).
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar; or a snapshot diff moves away from the jar; and
   you cannot state its mechanism with upstream `file:line`.
2. A pinned golden would have to be re-captured or removed, or a DOT-parity backlog entry would have to rise.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D9. Amend `decisions.md` with the date, then halt. Examples: a core class cannot be fed
   without importing `src/diagrams/`; keeping a conformant row needs a state leaf, cluster or note to draw through a
   core image (#302/#303/#304).
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry, or a signed row in `oracle/accepted-divergences.json`.

**These are not stops** (journal each):
- A file outside a task's write-set inside this repository. Change it and journal why.
- A core module that disagrees with upstream once state reaches it. Fix it to the Java, quote the line, and run the
  snapshot over all five engines.
- A unit test that reaches into a retired state helper. Rewrite it against the core class, asserting the same values.
- An upstream branch state does not reach: port it with a unit test that drives it directly.
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #<umbrella>.` when an open umbrella owns it, else `queue:ready` + `parity`), with the measurement and
  `file:line`, then continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the snapshot needs it, with one commit per green step.
- Author extra `.puml` probes under `tests/fixtures/state/` for a branch you touch, each with its oracle.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Route a leaf type to a core image instead of the D2 adapter when T2 shows equal dimensions on every input.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: snapshot capture, jar-ward tool, survey](batch-1/overview.md) | T1, T2 | [x] |
| [2: what core lacks for state](batch-2/overview.md) | T3-T7 | [x] |
| [3: flat state onto the driver](batch-3/overview.md) | T8, T9 | [x] |
| [4: composites onto the driver](batch-4/overview.md) | T10a-T10c | [x] |
| [5: members #275, #329](batch-5/overview.md) | T11, T12 | [x] |
| [6: fitness pin](batch-6/overview.md) | T13 | [x] |
| [exit](batch-exit/overview.md) | T14 | [x] |
| [squash](batch-squash/overview.md) | T15 | [x] |

## Done when (step 2 of #301, from #334)

- [ ] `STEP_COUNTS.state` is gone: state joins `ON_CORE` in `tests/architecture/svek-driver.test.ts`. The final
      `cuca-fork-pin.json` state entries are a subset of the base's (entries only lost, base to exit).
      First half done (T13); the subset half is blocked: 13 state copies of the ported image classes held on #303
      (journal row 31).
- [x] State lays out only through core `CucaDiagramFileMakerSvek`. No state file calls `layoutGraph`.
- [x] `state-edge-emoji` and `hnh-state-two-notes` are in `ZERO`. #329's state repro has 0 diffs. State link labels
      are built in `SIMPLE_LINE` by core `svek-edge-texts.ts` (#254, state half).
- [x] Every DOT-parity gate is EQUAL, and no backlog entry rose. 0 conformant losses in every engine against
      `d2dbfba4c`. `dist/*.d.ts` is unchanged.
- [x] #334 carries the status comment, and the description and class steps (#335, #336) carry anything this step
      learned for them (T14).
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

## Pre-flight (planning, 2026-12-07, base `d2dbfba4c`)

- [x] Every Modify file in every write-set exists (66 checked: the core svek, dot, abel and klimt files, 35 state files,
      both architecture pins and their script, both member probes and their gates, the snapshot, verdict-diff and
      probe-dir harnesses, `scripts/oracle-render.sh`); every Create file's parent directory exists.
- [x] `npm test -- --maxWorkers=4` green at `d2dbfba4c`: 2454 test files passed, 1 skipped; 52331 tests passed,
      5 expected-fail, 7 skipped, 6 todo; coverage 97.05 / 92.62 / 97.61 / 98.08.
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out; the brief creates no other branch.
- [x] Working tree clean apart from this brief, `.agent-notes/ssd-plan.md` and `.plan-mission-progress.md` (deleted at
      hand-off).
- [x] Every task spec carries an observability line and a rollback classification (each task file, and the task
      contract's "Every task" block).
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- [x] `prettier --check plans/state-svek-driver` passes.
- `typecheck`, `build` and `format:check` (whole tree) were not run at planning; T0 runs them on the base.

## Documents

- [decisions.md](decisions.md): D1 to D9, operational readiness, auto-confirmed decisions.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `scripts/oracle-render.sh`, `git`, `gh`). It is deliberately not regenerated: the SessionStart
hook compares it with the live `.claude/settings.json`.

## Mission summary

**Outcome.** Every state diagram, flat or composite, lays out through core `CucaDiagramFileMakerSvek` and draws its
lines with core `SvekEdge`; no state file calls `layoutGraph`, and state joins `ON_CORE`. Core gained
`InnerStateAutonom`, `ConcurrentStates`, `CucaDiagramSimplifierState`, `GroupMakerState` and the primitives they
reach, the link-note merge (`svek-edge-texts.ts`) and the kermor arm (`ClusterLayout#getCucaNote`,
`cluster-kermor-notes.ts`); two port-only seams (`leafImageOf`, retired by #303; `minMaxOf`, by #302/#303). 13 state
files retired.

**Tasks and pre-squash shas** (tag `state-svek-driver/pre-squash`):

| batch | tasks | close sha |
|---|---|---|
| 0 | T0 | `fd74fb7f2` |
| 1 | T1, T2 | `127d00e5d` |
| 2 | T3-T7 | `a0011733b` |
| 3 | T8, T9 | `86a0efa42` |
| 4 | T10a-T10c | `99e225f80` |
| 5 | T11, T12 | `2b2c5207f` |
| 6 | T13 | `018f8be11` |
| exit | T14 | the commit carrying this summary |

**Gates (final tree).** `npm test -- --maxWorkers=4` 2464 files passed / 1 skipped, 52637 passed, 6 expected fail,
7 skipped, 6 todo; coverage 97.02 / 92.5 / 97.56 / 98.06. typecheck, lint, build, format:check exit 0. `dist/*.d.ts`
byte-identical to the base. Survey: conformant 364, lost 0 against `d2dbfba4c`; state 297 / 299 conformant, base and
now. Snapshot against the base: state 526 rows, activity-legacy/description/class 1 each (core fixes toward the jar),
cheneer 0; `jar-ward` over the 517 base rows: closer 3, away 0, exit 0 (journal row 33).

**Fork counts.** `STEP_COUNTS.state` 13 → 0. General pin 205 → 203; state entries 43 → 41.

**Decisions flagged for review.**
- The T13 negative case cites `SvekResult.java`, not the contract's `GroupMakerState.java` (not in `LAYER_CLASSES`;
  row 31).
- The 12 fixtures this mission added report `not-in-base verdict=AWAY` in `jar-ward`; each is at 0 diffs in its
  authored gate, so the exit-0 run filters them (row 33).

**Follow-ups.**
- Blocked on #303: the 13 state pin entries outside the base (`RoundedContainer`/`RoundedNorth`/`RoundedSouth`,
  `InnerStateAutonom`, `ConcurrentStates`, `GroupMakerState` copies) and the `GroupMakerState` negative case; rows and
  evidence commented on #303.
- Pre-existing: a `remove *` source draws 0x0 where the jar draws 21x21 (`it.fails` in `layout.test.ts`).
- #335/#336 carry the seam shapes, the read-back pattern and the ready core arms of #254 and #329.
