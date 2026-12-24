# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java each member ports, at the pin (D8), and quote `file:line` before you write a
   line or say why something differs.
2. **Check before you build.** Read [members.md](members.md), and the whole of each copy you delete, doc comments
   included. If a copy holds something members.md does not list, add the row first. `docs/catalog.md` lists every export.
3. **Red.** Before a code change, add or change a test that asserts exact values. Take them from the Java or from a jar
   SVG (`scripts/oracle-render.sh`), never from a number you computed. For an engine move, the `OPEN` rows of T1's gate
   are the red test: move them to `ZERO` first and see them fail.
4. **Green.** Every ported symbol carries a JSDoc `@see` with `file:line`. Keep upstream names. Never fit a value.
5. **Measure.** The engine's own unit tests and the authored gate; the snapshot compare (README), all 18 types, about a
   minute. Journal every `DIFF` with its mechanism and `file:line`; an `AWAY` you cannot explain is stop condition 1.
   Then `npm run typecheck` and `npm run lint`.
6. **Commit.** Conventional Commits, lines ≤80, scope `core` or the engine. Footer `Refs: #350`, then the harness's
   `Co-Authored-By` trailer. Run `npm run catalog` first when exports changed, and
   `npx tsx scripts/update-cuca-fork-pin.ts` when a pinned file went.
7. **Notes.** Write `.agent-notes/csp-<task>.md` for anything unexpected.

**Every task:**
- Observability: N/A. There are no new observable operations.
- Rollback: Reversible. Revert the commit.
- Agent: the orchestrator, inline, one task at a time. The tasks share the core class, the gate file and the layering
  test, so they do not run in parallel.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

## Batch close

1. Run the README gates, with `uptime` below ~10.
2. Run the snapshot. Every diff is journaled and none is an unexplained `AWAY`.
3. Tick the overview and the README, append the counts and the close sha to the journal, and commit.

The full survey runs once, at the exit: the snapshot renders the survey's inputs for the engines this mission touches.
