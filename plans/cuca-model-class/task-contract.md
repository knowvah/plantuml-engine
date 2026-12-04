# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java the task moves onto, whole, and quote `file:line` before you write a line
   or say why something differs: `classdiagram/ClassDiagram.java`, `objectdiagram/AbstractClassOrObjectDiagram.java`,
   the `classdiagram/command/*.java`, `objectdiagram/command/*.java` or `command/note/*.java` command whose action you
   are rewiring, and the core method's origin in `atmp/CucaDiagram.java`, `abel/Entity.java`, `abel/Link.java`,
   `plasma/Quark.java`, `plasma/Plasma.java`, `cucadiagram/HideOrShow.java`. Upstream root:
   `~/git/knowvah/plantuml/src/main/java/net/`. Grep that root, never just `net/sourceforge/plantuml/`
   (`CucaDiagram.java` is under `net/atmp/`).
2. **Check before you build.**
   - The core port first: `src/core/cucadiagram/`, `src/core/abel/`, `src/core/plasma/`, `src/core/classdiagram/`,
     `src/core/objectdiagram/` (T1), `src/core/command/`. Read the TS method you are about to call, not only its name.
     `docs/catalog.md` lists every export.
   - The precedents: `src/diagrams/description/{DescriptionDiagram,description-skin-param,parse-state-entities,
     description-ast-from-diagram,link-entities,description-entity-attributes,description-packed-groups,
     description-visibility,renderer-hidden-graphic}.ts` (cmde) and `src/diagrams/state/{StateDiagram,
     state-ast-from-diagram,state-entity-attributes,state-note-entities}.ts` (cms).
   - `ls .agent-notes | grep -iE "cms|cmde|cuca|hnh|hidden|class|cdd|ccb|cuts"` and read what matches, especially
     `cms-T5.md`, `cmde-plan.md`, `cmde-T2.md`, `cuca-remirror-root-cause-2026-11.md`, `cuts-plan.md`.
   - The class helper you are replacing: read its whole doc comment. Each names the upstream line it copies and often
     a corpus row that proved it (`bejusa-95-gafo325`, `delasa-80-jusu462`, `fusopu-05-loxo960`, cdd/ccb task ids).
     That row goes into your probe list.
3. **Red.** Before a code change, add a failing test that asserts exact values: the projected AST's ids, `quarkName`s,
   `namespace`/`parentId`, `creationIndex` ticks for a small source, the `Entity`/`Link` the diagram holds, a gate
   row's diff count. Drive `ClassDiagram` directly where you can. Never assert only "is defined".
4. **Green.** Rewire the action to the diagram; never fit a value. Every symbol carries a JSDoc `@see` to its origin
   with `file:line`.
   - Preserve upstream names (`quarkInContext`, `reallyCreateLeaf`, `gotoGroup`, `associationClass`, `insertBetween`,
     `getNbOfHozizontalLollipop`, `checkIfPackageHierarchyIsOk`, `packSomePackage`).
   - Mirror upstream's in-place mutation (`Entity#setDisplay`, `setStereotype`, `muteToType`, `CucaDiagram#addLink`,
     `removeLink`, `Link#setLength`) and document it.
   - Set on the entity, at creation, every attribute a core method reads (D6), quoting the Java line that sets it.
   - A class helper that only recomputes a core method is deleted, and its callers call the core method through the
     `entity`/`link` back-pointer. A helper that does class-only work keeps its code, losing only the copy.
   - No row may move, except toward the jar.
5. **Measure, alone.** The task's own tests, then `npx tsx plans/cuca-model-class/measurements/ast-snapshot.mts compare
   /tmp/cmc-ast-base` (from T4a), then `npx vitest run tests/oracle/svg-conformance` (authored gates; read the
   collected count), then the README gates. Run the survey at each batch close.
6. **Pin.** If the task retired a fork, run `npx tsx scripts/update-cuca-fork-pin.ts` and check that the diff only
   removes entries. A `@see` that now cites a core method the code *calls* is a consumer citation: move it into prose
   (cmde journal 15) so the pin does not count it. Move every authored row the task finished into `ZERO`; lower each
   `OPEN` row's `maxDiffs`/`maxMismatch`/`maxComments` to today's number with a reason that is true today.
7. **Commit** in Conventional Commits: lines ≤80, scope `class` (or `core` for a core change), footer `Refs: #311`,
   and the harness's `Co-Authored-By` trailer. Prettier runs on commit.
8. **Notes.** Write `.agent-notes/cmc-<task>.md` for anything unexpected, using the template in
   `~/.claude/rules/memory.md`.

**Every task:**
- Observability: N/A. There are no new observable operations.
- Rollback: Reversible. Revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent (foreground) whose prompt is this file, `decisions.md` and
  the task file. Run **one writer at a time**.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

A subagent's mechanism is a claim until you have read the source yourself (`.claude/memory/verify-agent-claims-si31.md`).

## Batch close

1. Run the README gates, with `uptime` below ~10.
2. From batch 2 on: run `npm run svg:survey` in the background and wait for it in the same turn, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`. It must show 0 lost in every engine.
   Batch 1 changes no code reachable from `parseClass`: its close runs the gates only; journal that.
3. List every census attribute that moved away from the jar
   (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).
4. Count the class forks of this layer: `node -e` over `tests/architecture/cuca-fork-pin.json`, filtering
   `src/diagrams/class/` and the seven classes (planning count 29 in 24 files, README). Journal the number.
5. Run `npm run catalog` and `npm run parity:dashboard`. Commit `docs/catalog.md`, `docs/parity-report.md` and the
   `parity-*.json` files. If only `generatedAt` changed, leave them at HEAD and journal that.
6. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
