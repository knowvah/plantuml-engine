# Task contract

Every task follows these steps in order. A task file adds only what is specific to it.

1. **Read the source first.** Open the Java class the task ports, whole, at the pin:
   `git -C ~/git/knowvah/plantuml show b066ee08c:src/main/java/sanskrit/<Class>.java` (interpreter) or
   `...:src/main/java/net/sourceforge/plantuml/tim/<Class>.java` (integration). Quote `file:line` before you write a
   line or say why something differs. Read the matching section of `PYTHON_PREPROCESSOR.md` (same command,
   `b066ee08c:PYTHON_PREPROCESSOR.md`) when the task touches preprocessor behaviour. Grep `src/main/java/` whole,
   never just `net/sourceforge/plantuml/`.
2. **Check before you build.**
   - `docs/catalog.md` and Serena's `find_symbol`: does a port of this class, or a helper it needs, exist already?
   - The port's existing Python pieces (`src/core/text/PythonLine.ts`, `src/core/tim/PythonChunks.ts`,
     `TContextPython.ts`): read their doc comments; they record #3032 mechanisms that must survive.
   - `ls .agent-notes | grep -iE "ppp|py3032|python|tim"` and read what matches.
3. **Red.** Before a code change, add a failing test that asserts exact values. Sources, in order: the upstream Java
   test for the class (port its cases one for one); a script under `tests/fixtures/python/scripts/` with its `.out`;
   a vega fixture's `.preproc` or oracle SVG; the jar (`scripts/oracle-render.sh`). Never take an expected value from
   a number you computed or from what the port prints. Never assert only "is defined" or "does not throw".
4. **Green.** Port the Java. Never fit a value. Every symbol carries a JSDoc `@see` to its origin with `file:line`
   at `b066ee08c`.
   - Preserve upstream names, including the ugly ones. Mirror upstream's in-place mutation and document the contract
     on the field. Translate per CLAUDE.md "Translation" and D2/D5.
   - Keep every branch, even one no fixture reaches yet: give it a direct unit test instead.
   - Under the complexity hook, split per D4 only. A file over 500 lines becomes part files; a long method becomes
     helpers at upstream statement boundaries.
   - No module-scoped mutable state. No `Date`, `Date.now()`, `Math.random()`, Node built-ins or `process.env` in
     `src/` (D6). `src/core/` never imports `src/diagrams/` except through D8's allowlist entry.
5. **Measure, alone.**
   1. The task's own tests.
   2. From T12 on: the ratchets and `py-status.mts` (README "Measurement commands"). A ratchet list only shrinks:
      remove every entry that now passes, in the same commit. An entry that starts failing is a regression to fix
      before committing.
   3. From T19 on: a task that changes `src/core/tim/` also runs `npx vitest run tests/unit/core/tim tests/unit/core/preprocessor*`
      and the routing conformance test (`npx vitest run tests/oracle/svg-conformance/routing-conformance.test.ts`).
6. **Commit.** Conventional Commits, lines ≤80. Scopes: `sanskrit` for the interpreter, `tim` for integration,
   `test` for fixtures/harness, `decimal` for T2. Footer `Refs: #214`, then the harness's `Co-Authored-By` trailer.
   Run `npm run catalog` first when exports changed. Prettier runs on commit.
7. **Notes.** Write `.agent-notes/ppp-<task>.md` for anything unexpected (a Java/JS semantic gap, an upstream quirk,
   a hook workaround), using the template in `~/.claude/rules/memory.md`.

**Every task:**
- Observability: no new metrics or traces. Console output only where the jar writes it: `puml.log`/`!log` and the
  `executeOneLineSafe` failure log, both to `console.error` (decisions.md, Operational readiness).
- Rollback: Reversible. Revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent (foreground) whose prompt is this file, `decisions.md`
  and the task file. Run **one writer at a time**. A subagent's mechanism is a claim until you have read the Java
  yourself (`.claude/memory/verify-agent-claims-si31.md`).
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

## Java → TypeScript pitfalls to check in every interpreter task

- `char` is a UTF-16 unit and `String.length()` counts units, as in JS. Code points: `codePointAt`, never `[...s]`
  where Java indexes by `char`.
- `String.toUpperCase(Locale.ROOT)` ≈ JS `toUpperCase()`; `Character.isLetter`/`isDigit`/`isWhitespace` are not JS
  regex classes: port each predicate to the JDK definition and test the boundary characters.
- Integer division and remainder: Java truncates; Python floors. Port whichever the Java computes (`Math.floorDiv`,
  `Math.floorMod`, or `/` on ints), never JS `/` on ints without `Math.trunc`.
- `Double.toString`, `String.valueOf(double)` and `Fmt` are different formats; port the one the Java calls.
- `Math.*` in Java may differ from JS in the last ulp for transcendental functions. If a script's `.out` disagrees in
  the last digit, journal it with the input; do not round to hide it.
- Exceptions: a Java `throw` of `PyError` stays a thrown `PyError`; `try/finally` order and the `handled` stack
  (`Interp.java:40`) must match.

## Batch close

1. Run the README gates, with `uptime` below ~10.
2. Run `py-status.mts` and journal the three counts and both ratchet list sizes.
3. From batch 5 on, run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs 94bb84511`. It must show 0 lost in every
   engine.
4. Run `npm run catalog`. From batch 5, also `npm run parity:dashboard`; commit `docs/catalog.md`,
   `docs/parity-report.md` and the `parity-*.json` files. If only `generatedAt` changed, leave them at HEAD and
   journal that.
5. Tick the overview and the README, append the counts and the close sha to the journal, and commit.
