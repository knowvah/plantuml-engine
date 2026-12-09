# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java class the task ports or consumes, whole, and quote `file:line` before you
   write a line or say why something differs. The upstream root is `~/git/knowvah/plantuml/src/main/java/net/`. The
   layer is in `sourceforge/plantuml/svek/` and `sourceforge/plantuml/dot/`. Grep the whole root, never just
   `net/sourceforge/plantuml/`: `CucaDiagram.java` is under `net/atmp/`.
2. **Check before you build.**
   - The state copy you will replace: read its whole doc comment and body. Each names the upstream lines it copies,
     and often the golden, corpus row or size-backlog entry that proved it (`oracle/goldens/state/size-backlog.json`
     `_doc` records years of mechanisms). That row goes into your probe list. A mechanism a state copy carries is a
     claim about upstream. Find it in the core class, or port it there.
   - The core driver: `src/core/svek/{CucaDiagramFileMakerSvek,GraphvizImageBuilder,DotStringFactory,SvekNode,
     SvekResult,svek-edge-*,svek-result-*,cluster-layout,cluster-dot-string,svek-driver-seams}.ts`,
     `src/core/dot/DotData.ts`, and their tests under `tests/unit/core/svek/`. `docs/catalog.md` lists every export.
     Prefer Serena's `find_symbol` for "where is Y".
   - Read `plans/svek-driver-core/decision-journal.md` rows 6-15, which hold the mechanisms this step meets again (the
     frame, `originShift`, seam ids, `isLayoutComplete`/`newrank`). Read [survey.md](survey.md) from T2.
   - `ls .agent-notes | grep -iE "sdc|ssd|cms|remirror|state"`, and read what matches.
3. **Red.** Before a code change, add a failing test that asserts exact values: the `DotInputGraph` nodes, edges and
   attributes, a node's solved position, an edge's points, a dimension, or an SVG attribute. Take the expected values
   from what state's copy produces today for the same input (call it in the test while it still exists), or from the
   jar oracle (`scripts/oracle-render.sh`). Never take them from a number you computed. Never assert only "is defined".
4. **Green.** Port the Java. Never fit a value. Every symbol carries a JSDoc `@see` to its origin with `file:line`.
   - Preserve upstream names. Mirror upstream's in-place mutation, and document the contract on the field.
   - No module-scoped state. `src/core/` never imports `src/diagrams/`.
   - No conformant row may move, except toward the jar.
5. **Measure, alone.**
   1. The task's own tests.
   2. `npx vitest run tests/oracle/state-dot-parity.test.ts`: read the collected count, all EQUAL.
   3. The snapshot over the engines the task can reach (README). A task that edits a core file that legacy activity,
      Chen EER, description or class import runs all five engines.
   4. The README gates.

   Every snapshot `DIFF` line must be journaled with its mechanism and upstream `file:line`. Each must also be shown to
   move toward the jar: compare the input's jar SVG with `compareSvg`, before and after (README "Measurement
   commands"). A diff you cannot account for is stop condition 1.
6. **Pin.**
   - A task that retires a state fork lowers `STEP_COUNTS.state` in `tests/architecture/svek-driver.test.ts` and
     regenerates `tests/architecture/cuca-fork-pin.json` with `npx tsx scripts/update-cuca-fork-pin.ts`, in the same
     commit.
   - A task that adds a core class (D5) may add pin entries for state files that cite it. Journal them: they must be
     gone by the exit check (README "Done when").
   - Move each authored row the task finished to `ZERO`, or lower its `maxDiffs`.
7. **Commit.** Use Conventional Commits, with lines ≤80. The scope is `svek` for core work and `state` for the engine
   move. The footer is `Refs: #334`, followed by the harness's `Co-Authored-By` trailer. Run `npm run catalog` first
   when exports changed. Prettier runs on commit.
8. **Notes.** Write `.agent-notes/ssd-<task>.md` for anything unexpected, using the template in
   `~/.claude/rules/memory.md`.

**Every task:**
- Observability: N/A. There are no new observable operations.
- Rollback: Reversible. Revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent (foreground) whose prompt is this file, `decisions.md`,
  `survey.md` and the task file. Run **one writer at a time**.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

A subagent's mechanism is a claim until you have read the source yourself (`.claude/memory/verify-agent-claims-si31.md`).

## Batch close

1. Run the README gates, with `uptime` below ~10.
2. Run the snapshot over all five engines. Every diff must be journaled and jar-ward (step 5). Legacy activity, Chen
   EER, description and class must show 0 diffs unless a journaled core fix moved them.
3. From batch 2 on, run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs d2dbfba4c`. It must show 0 lost in every
   engine.
4. List every census attribute that moved away from the jar
   (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).
5. Count state's forks of this layer: `STEP_COUNTS.state` and the general pin's state entries. Journal both.
6. Run `npm run catalog` and `npm run parity:dashboard`. Commit `docs/catalog.md`, `docs/parity-report.md` and the
   `parity-*.json` files. If only `generatedAt` changed, leave them at HEAD and journal that.
7. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
