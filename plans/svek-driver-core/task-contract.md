# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java class the task ports, whole, and quote `file:line` before you write a
   line or say why something differs. Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. The layer is in
   `sourceforge/plantuml/svek/` and `sourceforge/plantuml/dot/`; grep the whole root, never just
   `net/sourceforge/plantuml/` (`CucaDiagram.java` is under `net/atmp/`).
2. **Check before you build.**
   - The engine copy you will replace: read its whole doc comment and body. Each names the upstream lines it copies
     and often a golden or corpus row that proved it; that row goes into your probe list.
     `src/diagrams/activity-legacy/` is the more complete copy, `src/diagrams/cheneer/` the twin.
   - The core pieces the class calls: `src/core/graph-layout{,-build*,-svek-read,.types}.ts` (the seam, D2),
     `src/core/svek-dot-*.ts` (the DOT-text view), `src/core/svek/{SvekEdge,Cluster,ClusterHeader,GeneralImageBuilder,
     EntityImageDegenerated}.ts`. `docs/catalog.md` lists every export; prefer Serena's `find_symbol` for "where is Y".
   - `ls .agent-notes | grep -iE "remirror|svek|laep|ceep|lgm|cuts"` and read what matches, especially
     `cuca-remirror-root-cause-2026-11.md` and `cuts-plan.md` (re-entrant renders).
   - [survey.md](survey.md) (from T2): the method-by-method map of where each upstream method lives today.
3. **Red.** Before a code change, add a failing test that asserts exact values: the `DotInputGraph` nodes, edges and
   attributes a class builds for a small diagram, a node's moved position, an edge's solved points, a dimension. Take
   the expected values from what the engine copy produces today for the same input (call it in the test while it
   still exists), never from a number you computed. Never assert only "is defined".
4. **Green.** Port the Java; never fit a value. Every symbol carries a JSDoc `@see` to its origin with `file:line`.
   - Preserve upstream names (`printGroups`, `printEntityInternal`, `getUnpackagedEntities`, `onlyOneLink`,
     `isOpalisable`, `createDotString`, `getHorizontalDzeta`, `moveSvek`, `solveLine`, `getOrderedLinks`,
     `addLinkNew`).
   - Mirror upstream's in-place mutation (`SvekNode#moveDelta`, `Bibliotekon#addLine`, `SvekResult#calculateDimension`'s
     one-time `moveDelta`) and document the contract on the field.
   - No module-scoped state: one `Bibliotekon`, `ColorSequence` and `DotStringFactory` per maker or group pass.
   - `src/core/` never imports `src/diagrams/`.
   - No row may move, except toward the jar.
5. **Measure, alone.** Run the task's own tests, then from T3 on
   `npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts compare /tmp/sdc-base --engines
   activity-legacy,cheneer`, then the README gates. A task that edits a core file class, description or state import
   runs the snapshot over all five engines.
6. **Pin.** Run `npx tsx scripts/update-cuca-fork-pin.ts` when the task adds a core class of this layer (entries are
   added: journal them by engine) or retires a copy (entries only removed). Move every authored row the task finished
   into `ZERO`; lower each `OPEN` row's `maxDiffs` to today's number with a reason that is true today.
7. **Commit** in Conventional Commits: lines ≤80, scope `svek` for core work (`activity` / `chen` for an engine move),
   footer `Refs: #301`, and the harness's `Co-Authored-By` trailer. Prettier runs on commit. Run `npm run catalog`
   first when exports changed.
8. **Notes.** Write `.agent-notes/sdc-<task>.md` for anything unexpected, using the template in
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
2. Run the snapshot over all five engines: `npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts compare
   /tmp/sdc-base`. 0 differences.
3. From batch 2 on: run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`. It must show 0 lost in every engine.
   Batch 1 adds no reachable code, so its close skips the survey; journal that.
4. List every census attribute that moved away from the jar
   (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).
5. Count this layer's forks per engine with `node -e` over `tests/architecture/cuca-fork-pin.json`, for the classes
   `GraphvizImageBuilder`, `CucaDiagramFileMakerSvek`, `DotStringFactory`, `SvekNode`, `SvekEdge`, `SvekResult`,
   `Bibliotekon`, `DotData`, `GroupMakerActivity`, `CucaDiagramSimplifierActivity`. Journal the counts.
6. Run `npm run catalog` and `npm run parity:dashboard`. Commit `docs/catalog.md`, `docs/parity-report.md` and the
   `parity-*.json` files. If only `generatedAt` changed, leave them at HEAD and journal that.
7. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
