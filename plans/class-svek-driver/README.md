# class-svek-driver (csd)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #336 (umbrella #301, step 4 of 4: **class** onto the core svek driver). Planned unattended on
2026-12-22 at `feature/parity-queue` `ebdeed9bb`. The worked example is step 3, `plans/description-svek-driver/` (dsd);
steps 1 and 2 are `plans/svek-driver-core/` (sdc) and `plans/state-svek-driver/` (ssd).

## Objective

Upstream lays out class and object diagrams through the one driver every cuca diagram uses:
`CucaDiagramFileMakerSvek#getTextBlock` → `GraphvizImageBuilder` → `DotStringFactory`. Our class engine, which serves
both diagram types, still builds its own `DotInputGraph` from its AST, reads the result back through its own copies and
draws its lines as strings. By the end of this step:

- Class lays out only through the core driver, and its lines draw through core `drawEdges` (D3).
- Its 21 pinned forks of this layer are gone, and core holds the arms they carried: `Kal`, role labels, link
  constraints, group inheritance, `sameClassWidth`, the cluster header's icon and legend (D5).
- Uids and phantom groups come from the core diagram (D7), and the opale choice from core (D10).
- #199, #332, #254 (class half) and #329 (class half) hold (D8). Every DOT-parity gate stays EQUAL. No conformant row
  is lost.
- `STEP_COUNTS` is empty, which is the last code condition of #301.

## Starting state, measured 2026-12-22 on `ebdeed9bb`

| What | Today |
|---|---|
| Pipeline | `layout.ts#layoutClass` → `layoutSinglePage` (`buildDotGraph` → `layoutGraph` → geo builders → `assembleShiftedGeometry`), or `class-layout-multipage.ts` for `newpage`, then `scaleClassGeometry`. `renderer.ts#renderClass` joins strings: clusters, leaves, lines. |
| Pinned forks (`tests/architecture/svek-driver.test.ts` `STEP_COUNTS.class`) | `SvekEdge` 8, `GraphvizImageBuilder` 4, `SvekResult` 4, `SvekNode` 3, `DotStringFactory` 1, `Bibliotekon` 1. The issue says `SvekEdge` 9; the code is right. |
| General pin (`cuca-fork-pin.json`) | 412 entries, 165 under `src/diagrams/class/`. The image, cluster and note rows (#302, #303, #304) stay. |
| Core driver fed class's model | 1,570 of 2,526 inputs give the same DOT and the same solved layout, 684 have no graph, 102 never reach class's svek layout, 170 differ. All are in [gaps.md](gaps.md). |
| Gates | DOT parity: 720 class and 79 object goldens (`class-dot-parity.test.ts`, `object-dot-parity.test.ts`, five backlog files). Survey: class 873 conformant / 1 structural-match, object 81 / 81, unknown 986 / 56 diverged / 6 structural-match. |
| Member probes | `class-edge-emoji` and `class-quantifier-emoji` are `OPEN` in `emoji-edge-artwork.authored.test.ts` (#199). #332, #329 (class) and #254 (class) have no gate row yet. |
| `dist/*.d.ts` | It must not move (stop condition 5). |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt, and
  tags `class-svek-driver/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines, or a function over 30 NLOC / CCN 10 / 5 params. Put overflow in
  kebab-case siblings: `SvekNode.ts` is at 420 lines, `SvekEdge.ts` 393, `DotStringFactory.ts` 391.
- `npm run svg:survey` takes about 16 minutes. Run it in the background and wait on its log. Above load ~20, rerun with
  `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **Java at the pin** (D9): `git -C ~/git/knowvah/plantuml show 1b659af4e:src/main/java/net/sourceforge/plantuml/<path>`.
- **Core against class's DOT** (only runs before T12 mean anything; about one minute in all):
  ```sh
  for i in 0 1 2; do npx tsx plans/class-svek-driver/measurements/list-inputs.mts --shard $i/3 > /tmp/csd-in.$i & done; wait
  cat /tmp/csd-in.? > /tmp/csd-inputs.txt
  for i in 0 1 2; do npx tsx plans/class-svek-driver/measurements/spike-core-dot.mts --shard $i/3 --list /tmp/csd-inputs.txt > /tmp/csd-spike.$i & done; wait
  grep -h '^ROW' /tmp/csd-spike.? | cut -f2 | sort | uniq -c | sort -rn
  ```
  `-v <file.puml>` prints both graphs of one input.
- **Snapshot:** `npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts capture /tmp/csd-base` (T1, once, all five
  engines), then `… compare /tmp/csd-base --engines class` after each task. Drop `--engines` at batch close and whenever
  a core file changed. If `/tmp/csd-base` is gone, recapture: `git checkout <T1 sha> -- src`, capture,
  `git checkout HEAD -- src`.
- **Jar-ward:** `npx tsx plans/state-svek-driver/measurements/jar-ward.mts /tmp/csd-base <compare-output-file>`. Every
  row must be equal or lower. A conformant row must stay at 0. `not-in-base` rows are fixtures this mission added.
- **DOT parity:** `npx vitest run tests/oracle/class-dot-parity.test.ts tests/oracle/object-dot-parity.test.ts`. For core
  edits, also `description-parity.ratchet.test.ts` and the `activity-legacy-`, `cheneer-` and `state-dot-parity` files.
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs ebdeed9bb` (exit 1 = a loss).
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar; or a snapshot diff moves away from the jar; and
   you cannot state its mechanism with upstream `file:line`.
2. A pinned golden would have to be re-captured or removed, or a DOT-parity backlog entry would have to rise.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D11. Amend `decisions.md` with the date, then halt. Examples: keeping a conformant row
   needs a leaf, cluster or note to draw through a core image (#302/#303/#304); core-drawn lines cannot be spliced into
   class's document at the scale factor (D3).
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry, or a signed row in `oracle/accepted-divergences.json`.

**These are not stops** (journal each):
- A file outside a task's write-set inside this repository. Change it and journal why.
- A core module that disagrees with upstream once class reaches it. Fix it to the Java, quote the line, and run the
  snapshot over all five engines.
- A unit test that reaches into a retired class helper. Rewrite it against the core class, asserting the same values.
  About 74 test files import this layer today.
- An upstream branch class does not reach: port it with a unit test that drives it directly.
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #<umbrella>.` when an open umbrella owns it, else `queue:ready` + `parity`), with the measurement and
  `file:line`, then continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the snapshot needs it, with one commit per green step. Merge tasks into one
  commit when no step between them is green, as dsd did for its T12 to T16.
- Author extra `.puml` probes under `tests/fixtures/` for a branch you touch, each with its oracle.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: snapshot, survey](batch-1/overview.md) | T1, T2 | [x] |
| [2: what core lacks](batch-2/overview.md) | T3-T7 | [x] |
| [3: the model core reads](batch-3/overview.md) | T8-T11 | [x] |
| [4: the move](batch-4/overview.md) | T12-T16 | [x] |
| [5: members](batch-5/overview.md) | T17 | [x] |
| [6: fitness pin](batch-6/overview.md) | T18 | [x] |
| [exit](batch-exit/overview.md) | T19 | [x] |
| [squash](batch-squash/overview.md) | T20 | [x] |

## Done when (step 4 of #301, from #336)

- [x] `STEP_COUNTS` is empty: class joins `ON_CORE` and `MOVED_BY_STEP`. The final `cuca-fork-pin.json` is a subset of
      the base's: entries only lost.
- [x] Class lays out only through core `CucaDiagramFileMakerSvek` (ELK excepted, D6). No class file calls `layoutGraph`.
- [x] The two #199 probes are in `ZERO`. #332, #254 (class) and #329 (class) have gate rows at 0 diffs.
- [x] Every DOT-parity gate is EQUAL, and no backlog entry rose. 0 conformant losses in every engine against
      `ebdeed9bb`. `dist/*.d.ts` is unchanged.
- [x] #336, #301 and the members carry their status comments.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

## Pre-flight (planning, 2026-12-22, base `ebdeed9bb`)

- [x] `npm test` green: 2640 test files passed, 1 skipped; 59830 tests passed, 4 expected-fail, 7 skipped, 28 todo;
      coverage 97.43 / 93.56 / 97.82 / 98.36.
- [x] `npm run typecheck`, `npm run lint` and `npm run build` exit 0. `format:check` (whole tree) was not run; T0 runs it.
- [x] `--branch feature/parity-queue` is checked out and contains `origin/main`; the brief creates no other branch.
- [x] Working tree clean apart from this brief and `.plan-mission-progress.md` (deleted at hand-off).
- [x] No Irreversible change: nothing to acknowledge.
- [x] Every Modify and Read path named in the brief exists; every other path is a file the mission creates.
- [x] Every task spec carries an observability line and a rollback classification.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- [x] `prettier --check plans/class-svek-driver` passes.
- [x] `list-inputs.mts` and `spike-core-dot.mts` run and give the totals in `gaps.md`.

## Documents

- [decisions.md](decisions.md): D1 to D11, operational readiness.
- [gaps.md](gaps.md): what core answers differently or lacks, with the Java line and the task for each.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief. It is deliberately not
regenerated: the SessionStart hook compares it with the live `.claude/settings.json`.

## Mission summary

**Outcome.** Class and object diagrams lay out through core `CucaDiagramFileMakerSvek` and draw their lines with core
`SvekEdge`. No class file calls `layoutGraph`, and no engine forks a class of this layer any more. The ELK path keeps its
engine (#305) and reads the core diagram. Uids, phantom groups and the opale choice come from core. 68 source files are
retired. #199, #332, #254 (class half) and #329 (class half) are at 0 diffs on the branch and stay open until the merge;
#270's probes are at 0 and it closes through #304.

**Tasks and pre-squash shas** (tag `class-svek-driver/pre-squash`). All 21 tasks are done; none is blocked.

| batch | tasks | close sha |
|---|---|---|
| 0 | T0 | `6ed31fd2b` |
| 1 | T1, T2 | `b13459c86` |
| 2 | T3-T7 | `f63125489` |
| 3 | T8-T11 | `d838f922c` |
| 4 | T12-T16 | `3255bcb9b` |
| 5 | T17 | `ee7d67765` |
| 6 | T18 | `84418ffdf` |
| exit, squash | T19, T20 | the tagged commit |

**Measured.** Survey: 0 lost against `ebdeed9bb`; class 873 conformant / 1 structural-match, object 81, unknown 986 / 56
diverged / 6 structural-match, as on the base. Snapshot over five engines: 1712 changed outputs the same distance from
the jar, 5 closer, 4 further with a stated mechanism, 0 lost. `dist/*.d.ts` is byte-identical. Gate counts are in the
journal's last rows.

**Fork counts.** `STEP_COUNTS.class` 21 to none, and the table is gone. General pin 412 to 380, entries only lost; class
165 to 133 (the last three with the review fixes, row 41).

**Decisions flagged for review.**
- T12 to T16 are one commit: no step between was green (journal row 20).
- Two ceilings of `!pragma layout smetana` rows went up, 33 to 48 and 35 to 50 (`state-node-label.authored`). Their link
  shapes now pair with the jar's, so each coordinate counts (row 22, ruling 2026-08-09). Legacy activity's
  `pragma-smetana` went from 16 diffs to 48 for the same reason while its weighted score fell from 62 to 48; its pin is
  re-captured at 48 (row 40).
- `m255_adaml_example`'s ceiling went from 442 to 443: one coordinate that agreed by chance (row 23, #399).
- The corpus missed a new error page, `ShowStereotype false` with a note on link. An option cross-test was added after
  it (row 31, `.agent-notes/csd-T18.md`, `measurements/option-cross-test.mts`).
- Eight published doc comments still name retired files, because `dist/*.d.ts` must not move (row 27).

**Follow-ups.** #302, #303 and #304 hold what class still draws as strings, #305 its ELK adapter, #399 the padding of its
leaves. Nothing new was filed.
