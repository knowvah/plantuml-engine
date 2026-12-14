# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java the task ports or consumes, at the pin (D11), and quote `file:line` before
   you write a line or say why something differs. The layer is in `sourceforge/plantuml/svek/`; `CucaDiagram.java` is
   under `net/atmp/`.
2. **Check before you build.**
   - The description copy you will replace: read its whole doc comment and body. Each names the upstream lines and
     often the golden that proved it. That input goes into your probe list. Find the mechanism in core, or port it
     there.
   - The core driver (`src/core/svek/`, `src/core/dot/DotData.ts`) and its tests in `tests/unit/core/svek/`.
     `docs/catalog.md` lists every export. Prefer Serena's `find_symbol` for "where is Y".
   - State's version of the same step: `plans/state-svek-driver/decision-journal.md` rows 7-31, and
     `src/diagrams/state/{state-skin-param,state-leaf-image,state-svek-lines,state-svek-pass-read}.ts`.
   - [gaps.md](gaps.md), [survey.md](survey.md) (from T2), and `ls .agent-notes | grep -iE "dsd|ssd|sdc|dsq"`.
3. **Red.** Before a code change, add a failing test that asserts exact values: `DotInputGraph` nodes, edges and
   attributes, a solved position, a dimension, or an SVG attribute. Take the expected values from what description's
   copy produces today for the same input, or from the jar (`scripts/oracle-render.sh`). Never take them from a number
   you computed.
4. **Green.** Port the Java. Never fit a value. Every symbol carries a JSDoc `@see` with `file:line`. Preserve upstream
   names and in-place mutation, and document the contract on the field.
5. **Measure, alone.**
   1. The task's own tests.
   2. `npx vitest run tests/oracle/description-parity.ratchet.test.ts`: read the collected count, all EQUAL.
   3. The snapshot over the engines the task can reach (README). A core edit that another engine imports runs all five.
   4. The README gates.

   Journal every snapshot `DIFF` with its mechanism and upstream `file:line`, and show with `jar-ward.mts` that it moves
   toward the jar. A diff you cannot account for is stop condition 1.
6. **Pin.** A task that retires a fork lowers `STEP_COUNTS.description` in `tests/architecture/svek-driver.test.ts` and
   runs `npx tsx scripts/update-cuca-fork-pin.ts`, in the same commit. Move each authored row the task finished to
   `ZERO`, or lower its `maxDiffs`.
7. **Commit.** Conventional Commits, lines ≤80. Scope `svek` for core work, `description` for the engine. Footer
   `Refs: #335`, then the harness's `Co-Authored-By` trailer. Run `npm run catalog` first when exports changed.
8. **Notes.** Write `.agent-notes/dsd-<task>.md` for anything unexpected (template: `~/.claude/rules/memory.md`).

**Every task:**
- Observability: N/A. There are no new observable operations.
- Rollback: Reversible. Revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent (foreground) whose prompt is this file, `decisions.md`,
  `gaps.md`, `survey.md` and the task file. Run **one writer at a time**.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

A subagent's mechanism is a claim until you have read the source yourself (`.claude/memory/verify-agent-claims-si31.md`).

## Batch close

1. Run the README gates, with `uptime` below ~10.
2. Run the snapshot over all five engines. Every diff must be journaled and jar-ward. The four other engines must show
   0 diffs unless a journaled core fix moved them.
3. From batch 2 on, run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs fecaeab4c`: 0 lost in every engine.
4. List every census attribute that moved away from the jar
   (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).
5. Journal `STEP_COUNTS.description` and the general pin's description entries.
6. Run `npm run catalog` and `npm run parity:dashboard`. Commit `docs/catalog.md`, `docs/parity-report.md` and the
   `parity-*.json` files. If only `generatedAt` changed, leave them at HEAD and journal that.
7. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
