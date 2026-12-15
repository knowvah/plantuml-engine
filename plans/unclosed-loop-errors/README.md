# unclosed-loop-errors (ule)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #248 (2026-11-23 upstream fixture sweep). Planned unattended on 2026-12-15 at
`feature/parity-queue` `096c7f08f`.

## Objective

#248 says an unclosed `!foreach` / `!while` draws a diagram where the jar errors. **That behaviour already landed**
in `a65806836` (2026-12-09, python preprocessor port): `src/core/tim/iterator/CodeIteratorForeach.ts` and
`CodeIteratorWhile.ts` keep the `opened` stack and throw `!foreach without !endfor` / `!while without !endwhile`,
mirroring `CodeIteratorForeach.java:58-59,73-77,89,99,111` and `CodeIteratorWhile.java:57-58,72-76,88,98,112` at the pin `1b659af4e` (unchanged since
`0537b558644`). What the issue's "done when" still lacks is **coverage**: `tests/unit/core/tim/unclosed-loops.test.ts`
pins four simple probes and one closed-nested probe, and no nested-open or mixed case, nor any of upstream's
`vega/preproc/T03.*` fixtures (the renamed `unclosed_foreach`/`unclosed_while`), is held by any test. This mission
pins them (D1, D2). No `src/` change is planned.

**Done when**
- [x] Upstream's `T03.01-unclosed-foreach` and `T03.04-unclosed-while` (the issue's two fixtures) and their `!if`
      siblings `T03.02`, `T03.03` pass upstream's own VegaTest error check and name the jar's message and line.
- [x] Nested (`!foreach` in `!foreach`, inner open) and mixed (`!if`/`!while`/`!procedure` with `!foreach`) rows
      are authored fixtures with jar oracles, held by `unclosed-loops.test.ts`.
- [x] No `src/` or `dist/*.d.ts` change; the four gates are green.

## Starting state, measured 2026-12-15 on `096c7f08f`

Every row already agrees with the jar ([measurements/planning-probe-report.txt](measurements/planning-probe-report.txt)).

| Row | Jar (oracle and stock `1b659af4e`) | Ours |
|---|---|---|
| `T03.01`..`T03.04` (upstream) | error, message per front matter, page `(line 11/12/12/12)` | same; `getFirstError()` position 3/4/4/4 = `expected-error-line` |
| `nested_inner_open`, `if_in_foreach_open_foreach` | `!foreach without !endfor`, line 2 | same |
| `foreach_in_if_open`, `foreach_in_procedure_open` | `!foreach without !endfor`, line 3 | same |
| `foreach_in_while_open` | `!foreach without !endfor`, line 4 | same |
| `if_in_foreach_open_if` | `!if without !endif`, line 3 | same |
| `while_in_foreach_open` | `!while without !endwhile`, line 4 | same |
| `foreach_in_false_if_open` | **draws** (the false `!if` swallows the `!foreach`) | draws, `compareSvg` 0 diffs |

Error pages are compared by message and line only (docs/svg-conformance.md "Error pages", ruling 2026-10-10); the
stock jar errors on the same 11 rows. The authored `.puml` inputs were staged in `measurements/fixtures/` at
planning; T1 moved them to `tests/fixtures/python/probes/`.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on; the driver has already checked it out.
- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `unclosed-loop-errors/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/` or `docs/` while a gate is running.
- No new export is planned under `src/`; if one appears, run `npm run catalog` (drift-gated).
- A `TestTimeoutError` under high load is not a finding: rerun that file alone at lower load (journal row 0 did).

## Measurement commands

Type every command literally, from the repo root.

- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves.
- **Stock jar:** `java -Djava.awt.headless=true -jar oracle/dist/stock/plantuml-stock-1b659af4ec89349869bb2a55e7d352b369a3e743.jar -tsvg -pipe < <file>`.
- **Gate:** `npx vitest run tests/unit/core/tim/unclosed-loops.test.ts --coverage.enabled=false` and read the
  collected count: 5 at planning (4 error probes + 1 closed-nested); 17 after T1 (+7 authored error rows, +1
  authored drawing row, +4 upstream T03 rows), more if push-forward rows join. Journal the count.

## Stop conditions (halt, journal, report)

1. A row disagrees with the jar (message, line, or a non-zero diff on the drawing row). That is a defect, not a test
   to adjust: enter diagnosis (`~/.claude/rules/diagnosis.md`) and state the mechanism with `file:line`; then halt
   unless the fix is confined to `src/core/tim/iterator/` with the upstream line quoted (journal it, amend D1).
2. Any `src/` change outside `src/core/tim/iterator/`, or any `dist/*.d.ts` change.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D3. Amend `decisions.md` with the date, then halt.
5. A fix that needs a write to `@knowvah/dot-engine`, `~/git/graphviz` or `~/git/plantuml`.

**These are not stops:**
- A file outside a task's write-set inside this repository. Change it and journal why.
- A separate mechanism found on the way: measure it, file a `queue:ready` issue with the measurement and `file:line`
  per the filing rules, continue.

## Push-forward (decide, journal, continue)

- Authoring an extra nested/mixed row (`!while` in `!while` inner open, `!foreach` in a false `!while`, an open
  `!foreach` inside an `!include`d file if an include store makes it cheap), each with its jar oracle; it joins only
  when it agrees with the jar, otherwise it is stop 1.
- Extracting a shared test helper into `tests/helpers/` if the VegaTest first-error check would otherwise be
  duplicated a second time (D2 consequences).
- Rerunning a timed-out vitest at lower load before calling the timeout a finding.

## Blast radius

- **Data model / API:** none. Tests and fixtures only; `dist/*.d.ts` must not move.
- **Dependencies:** nothing new.
- **Behaviour:** none intended. Any behaviour change is stop 1 or 2.

## Batches

| Batch | Tasks | Done |
|---|---|---|
| [batch-0](batch-0/overview.md) | T0 commit the brief | [x] |
| [batch-1](batch-1/overview.md) | T1 pin the upstream and authored rows | [x] |
| [batch-exit](batch-exit/overview.md) | T2 notes, close-out | [x] |
| [batch-squash](batch-squash/overview.md) | T3 one commit on the base | [x] |

Also: [decisions.md](decisions.md) · [diagrams/component-map.md](diagrams/component-map.md) ·
[diagrams/data-flow.md](diagrams/data-flow.md) · [decision-journal.md](decision-journal.md)

## Summary (2026-12-15)

- **Tasks:** T0, T1, T2, T3 of 4 planned, all done.
- **Outcome:** no behaviour change (D1 held: every row agreed with the jar). `unclosed-loops.test.ts` holds 29 tests:
  the 4 original probes and closed-nested row, 7 authored nested/mixed error rows, the false-`!if` drawing row,
  3 push-forward rows (`while_in_while_open`, `foreach_in_false_while_open`, `foreach_open_in_include`), 4 upstream
  `T03` rows checked as `VegaInputFile#checkErrorExpectations` does (message, 0-based position, and the jar page's
  line), a rows-on-disk check, and 8 review rows (journal row 12: two blocks of one kind both left open, `!while`/`!if`
  crossed, an open `!if` ending in `!else`/`!elseif`, three levels).
- **Decisions:** D1-D3 held unamended. Journaled judgement calls: `errorExpectations` exported from
  `tests/helpers/python-fixtures.ts` (row 5); the error-page observer extracted to `tests/helpers/error-pages.ts`
  (row 12); `DIVERGENCES.md` stale "unclosed `!ifdef` TOLERATED" text corrected
  (row 8); the misleadingly named `nested_inner_open` (the jar reports the OUTER loop) kept under its planned name and
  explained in the test header; the analogous push-forward row is named `while_in_while_open` (row 4).
- **Gates:** green at every batch close (rows 2, 7, 10). `src/` and `dist/*.d.ts` unchanged.
- **Follow-ups:** none filed.
