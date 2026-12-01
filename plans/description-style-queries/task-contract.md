# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java the task moves onto, whole, and quote `file:line` before you write a line
   or say why something differs: the image whose style you are moving (`svek/image/EntityImageDescription.java`,
   `svek/Cluster.java`, `svek/ClusterHeader.java`, `svek/SvekEdge.java`, `svek/GraphvizImageBuilder.java`), the query it
   names (`style/StyleQueries.java`), and `abel/Entity.java:760-773`. Upstream root:
   `~/git/knowvah/plantuml/src/main/java/net/`. Grep that root, never just `net/sourceforge/plantuml/`.
2. **Check before you build.**
   - The core port first: `src/core/style/` (`StyleBuilder`, `StyleQuery`, `StyleQueries`, `style-reads.ts`),
     `src/core/svek/`, `src/core/abel/{Entity,Colors}.ts`, `src/core/style-caller-theme.ts`. Read the TS method you are
     about to call, not only its name. `docs/catalog.md` lists every export.
   - The precedent: step 2's readers (`src/diagrams/state/state-{box,cluster,arrow,pseudo}-style.ts`) and its brief.
   - `ls .agent-notes | grep -iE "ssq|cmde|ddd|dsq"` and read what matches, especially `ssq-plan.md`, `ssq-T1.md`,
     `ssq-T7.md`, `ssq-T10.md`, `cmde-plan.md`, `dsq-plan.md`.
   - The description helper you are replacing: read its whole doc comment. Each names the upstream line it copies and
     often the corpus row that proved it. That row goes into your probe list.
3. **Red.** Before a code change, add a failing test that asserts exact values: a merged style's `value(PName)` for a
   small source, the entity's `Colors`, an SVG attribute, a gate row's diff count. Never assert only "is defined".
4. **Green.** Read the style through the core query; never fit a value. Every symbol carries a JSDoc `@see` to its
   origin with `file:line`.
   - Preserve upstream names (`getStyle`, `getDefaultStyleDefinition`, `getStyleQuery`, `getStyleArrowCardinality`).
   - A description helper that only re-derives a style is deleted, and its callers read the query. A helper that does
     description-only work keeps its code and loses only the theme read.
   - Apply D4's caller rule at every read you move, through the one shared core helper, passing the full pre-dsq
     expression as the caller value.
   - No row may move, except toward the jar.
5. **Measure, alone.** Run the task's own tests, then
   `npx tsx plans/description-style-queries/measurements/svg-snapshot.mts compare /tmp/dsq-svg-base` (from T4), then
   `npx vitest run tests/oracle/svg-conformance`, `npx vitest run tests/unit/class tests/unit/core` when a core file
   moved, then the README gates. The survey runs at each batch close.
6. **Pin.** Move every authored row the task finished into `ZERO`; lower each `OPEN` row's `maxDiffs` to today's
   number with a reason that is true today. Regenerate the fork pin if a fork left.
7. **Commit** in Conventional Commits: lines ≤80, scope `description` (or `core` for a core fix), footer `Refs: #307`,
   and the harness's `Co-Authored-By` trailer. Prettier runs on commit.
8. **Notes.** Write `.agent-notes/dsq-<task>.md` for anything unexpected, using the template in
   `~/.claude/rules/memory.md`.

**Every task:**
- Observability: N/A. There are no new observable operations.
- Rollback: Reversible. Revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent (foreground) whose prompt is this file, `decisions.md` and
  the task file. Run **one writer at a time**.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

A subagent's mechanism is a claim until you have read the source yourself (`.claude/memory/verify-agent-claims-si31.md`).

## Batch close

1. Run the README gates, with `uptime` below ~10, and `cmp` `dist/*.d.ts` against `/tmp/dsq-base-dts/`.
2. From batch 2 on: run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`. It must show 0 lost in every engine.
   Batch 1 adds no reachable output change (the snapshot proves it), so its close skips the survey; journal that.
3. List every census attribute that moved away from the jar
   (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).
4. Count the theme reads left in `src/diagrams/description` with
   `grep -c "theme\.\|_BUCKET\|ByStereo" src/diagrams/description/*.ts | awk -F: '{s+=$2} END {print s}'` (planning:
   144). Journal the number; it may rise where caller-tier expressions add reads (ssq journal 34).
5. Run `npm run catalog` and `npm run parity:dashboard`. Commit `docs/catalog.md`, `docs/parity-report.md` and the
   `parity-*.json` files. If only `generatedAt` changed, leave them at HEAD and journal that.
6. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
