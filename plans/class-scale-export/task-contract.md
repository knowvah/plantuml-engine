# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java the task ports, at the pin (D8), and quote `file:line` before you write a
   line or say why something differs.
2. **Check before you build.** Read the sibling engine that already does it: `src/diagrams/state/renderer.ts` and
   `src/core/assemble-svg.ts#finalizeStateFragment`, `src/core/assemble-svg-sequence.ts`. Read the matching hunk of
   [measurements/spike.patch](measurements/spike.patch). `docs/catalog.md` lists every export.
3. **Red.** Add a failing test that asserts exact values, taken from the jar (`scripts/oracle-render.sh`) or from today's
   1x output. Never from a number you computed.
4. **Green.** Port the Java. Never fit a value. Every symbol carries a JSDoc `@see` with `file:line`. Correct any doc
   comment your change makes false.
5. **Measure.** The task's own tests, then the snapshot (README). Journal every changed row that is not at the same
   distance from the jar, with its mechanism.
6. **Commit.** Conventional Commits, lines ≤80. Footer `Refs: #344`, then the harness's `Co-Authored-By` trailer. Run
   `npm run catalog` first when exports changed, and `npx tsx scripts/update-cuca-fork-pin.ts` when a class file goes.
7. **Notes.** Write `.agent-notes/cse-<task>.md` for anything unexpected (template: `~/.claude/rules/memory.md`).

**Every task:**
- Observability: N/A. There are no new observable operations.
- Rollback: Reversible. Revert the commit.
- Agent: inline (the orchestrator). One writer at a time.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

## Batch close

1. Run the README gates, with `uptime` below ~10.
2. Run the snapshot against `/tmp/cse-base`: 0 further, 0 missing.
3. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
