# Task contract

Every task follows these steps in order. A task file adds only what is specific to it. `$J` is
`~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/`.

1. **Read the source first.** Open each Java class the task ports, whole, with its superclass, and quote `file:line`
   before you write a line or say why something differs. `CucaDiagram.java` is under `net/atmp/`.
2. **Check before you build.**
   - The worked examples of a class port: `src/core/command/CommandRankDir.ts` (single line),
     `src/core/command/note/CommandFactoryNoteOnLink.ts` (factory, multi-line, colour, url).
   - The regex parts exist: `src/core/regex/*`, `ColorParser.simpleColor`, `UrlBuilder.OPTIONAL`,
     `StereotypePattern.optional`, `Stereogroup`, `Stereotag.pattern()`, `link-style-regex.ts`.
   - `docs/catalog.md` lists every export. `ls .agent-notes | grep -iE "cms|state|command|note|snl|sne|si2"`.
   - The state rule you replace: read its whole comment. Each names the corpus row that proved it. Put that row on
     your probe list.
3. **Red.** Add a failing test that asserts exact values: what `isValid` returns for a line, what `execute` leaves on a
   real `StateDiagram` (entity name, leaf type, display, colours, links), the result's error text. Never assert only
   "is defined".
4. **Green.** Port the Java body; never fit a value.
   - Preserve upstream class, method and group names (`getRegexConcat`, `executeArg`, `"CODE1"`).
   - Do not merge or reorder branches. Port `explainArg`/`explainNow` as the existing core commands do.
   - Every symbol carries a JSDoc `@see` with `file:line`.
   - The error text is upstream's literal.
5. **Measure, alone.** Run the task's tests and the commands it names, then the README gates.
6. **Pin.** Move each authored row the task finished from `PENDING` to `ROWS` (T1's gate).
7. **Commit** in Conventional Commits: lines ≤80, scope `command` for core and `state` for the engine, footer
   `Refs: #300`, and the harness's `Co-Authored-By` trailer. Prettier runs on commit.
8. **Notes.** Write `.agent-notes/clst-<task>.md` for anything unexpected, with the template in
   `~/.claude/rules/memory.md`.

**Every task:**
- Observability: N/A — no new observable operations.
- Rollback: Reversible. Revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent (foreground) whose prompt is this file, `decisions.md` and
  the task file. Run **one writer at a time**.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

A subagent's mechanism is a claim until you have read the source yourself (`.claude/memory/verify-agent-claims-si31.md`).

## Batch close

1. Run the README gates, with `uptime` below ~10.
2. Batches 1 to 3 add no code `parseState` reaches, so their closes skip the survey and run the snapshot compare
   (0 differences). If such a batch changed an existing core or layout file's behaviour, run the survey too.
   Batch 4 runs the survey and `verdict-diff.mjs <base>`: 0 lost in every engine.
3. At batch 4, list every census attribute that moved away from the jar
   (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).
4. Run `npm run catalog` and `npm run parity:dashboard`. Commit `docs/catalog.md`, `docs/parity-report.md` and the
   `parity-*.json` files. If only `generatedAt` changed, leave them at HEAD and journal that.
5. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
