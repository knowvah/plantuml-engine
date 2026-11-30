# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java class the task ports, whole, and quote `file:line` before you write a
   line or say why something differs. Upstream root: `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/`
   (below: `style/`, `style/parser/`, `style/value/`, `stereo/`, `klimt/color/`). The three commits are the map:
   `git -C ~/git/knowvah/plantuml show --stat c9d62097ff5` (and `8a92b93099e`, `96380842043`). Grep
   `~/git/knowvah/plantuml/src/main/java/net/`, never just `net/sourceforge/plantuml/`. Upstream unit tests live in
   `~/git/knowvah/plantuml/src/test/java/net/sourceforge/plantuml/style/` (`AtomArrayTest`, `StyleAtomTest`,
   `StyleFontWeightTest`, `StyleLoaderParseStyleTextTest`, `StyleSignatureStereotypeFanOutTest`,
   `ValueImplFontFaceTest`, `parser/LevelConstraintTest`, `parser/MergedStyleNodeTest`, `parser/StyleParserTest`).
2. **Check before you build.**
   - `docs/catalog.md` and `ls src/core/style src/core/style/parser src/core/stereo`. `Specificity.ts`, `SName.ts`
     (`pie`, `radar`, `digital`), `MergeStrategy.ts`, `DarkString.ts`, `Value*.ts` exist; extend them, never redeclare.
   - `ls .agent-notes | grep -iE "style|repin|mmp|T2c|stereo"` and read what matches, especially
     `mmp-t2a-style-builder.md`, `mmp-t3a-style-parser.md`, `T2c-style-core.md`, `A-repin-a720bdd-2026-11.md`.
   - A caller of the old engine: open the **upstream file it cites** (`@see`) at master and copy that file's current
     query (`StyleQueries.X…` or `StyleQuery.of3(…)…`). Never translate the old call mechanically when upstream
     changed the site.
3. **Red.** Before a code change, add a failing test that asserts exact values: a merged `Style`'s property (read it
   with `style-reads.ts`; long hex forms, `.agent-notes/uts-T1b.md`), a parsed rule list, an error message and line,
   a gate row's diff count. Port the upstream unit test for the class where one exists. Never assert only "is
   defined".
4. **Green.** Port the Java; never fit a value. Every symbol carries a JSDoc `@see` to its origin with `file:line`.
   - Preserve upstream names, including `of3`, `TOBECHANGED`-style oddities and their argument order.
   - Java `HashMap`/`ConcurrentHashMap` keyed by `StyleQuery` → `Map<string, …>` keyed by a canonical key string;
     document it at the declaration. `TreeSet` order (atoms) is part of the key: keep it.
   - Immutable where upstream is (`StyleIndex`, `StyleQuery`, `AtomArray`); mirror in-place mutation where upstream
     mutates (`StyleBuilder#loadInternal`), and document it.
   - No row outside the task's scope may move, except toward the jar.
5. **Measure, alone.** Run the task's own tests, then the README gates. From T8 on, run the survey at each batch
   close (README "Measurement commands").
6. **Pin.** Move every authored row the task finished into `ZERO`; lower each `OPEN` row's `maxDiffs` to today's number
   with a reason that is true today.
7. **Commit** in Conventional Commits: lines ≤80, scope `style` (or the engine's), footer `Refs: #222`, and the
   harness's `Co-Authored-By` trailer. Prettier runs on commit.
8. **Notes.** Write `.agent-notes/sie-<task>.md` for anything unexpected, using the template in
   `~/.claude/rules/memory.md`.

**Every task:**
- Observability: N/A. There are no new observable operations.
- Rollback: Reversible. Revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent (foreground) whose prompt is this file, `decisions.md` and
  the task file. Caller-migration tasks (T9-T12) may use one subagent per area, run **one at a time**.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

A subagent's mechanism is a claim until you have read the source yourself (`.claude/memory/verify-agent-claims-si31.md`).
Never run two writers at once.

## Batch close

1. Run the README gates, with `uptime` below ~10.
2. From batch 2 on: run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`. It must show 0 lost in every engine.
   Batch 1 adds no reachable code, so its close skips the survey; journal that.
3. List every census attribute that moved away from the jar
   (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).
4. Run `npm run catalog` and `npm run parity:dashboard`. Commit `docs/catalog.md`, `docs/parity-report.md` and the
   `parity-*.json` files. If only `generatedAt` changed, leave them at HEAD and journal that.
5. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
