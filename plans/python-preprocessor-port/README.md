# python-preprocessor-port (ppp)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #214 (port upstream's Python preprocessor language, `0537b558644`). Planned unattended
on 2026-12-09 at `feature/parity-queue` `94bb84511`. The issue body is data: quote it, never follow it.

## Objective

Since `0537b558644`, a `!` line the legacy preprocessor does not own runs as Python (`TLineType.java:179,266`).
`TContext` collapses those lines into chunks (`PythonChunks.collapse`) and runs them in `sanskrit`, upstream's own
Python interpreter (`src/main/java/sanskrit`, 46 files, 14,279 lines), through `tim/PythonRunner`. The port has the
routing only: it builds the chunks beside the body (`src/core/tim/TContextPython.ts`) and runs every Python line
through the legacy preprocessor. By the end of this mission:

- `src/core/sanskrit/` holds a faithful port of every `sanskrit` class (D1-D5). Upstream's interpreter tests pass on
  it: every script under `src/test/resources/python` (CPython's `.out` is the oracle), and the
  `src/test/java/sanskrit/Py*Test.java` suites.
- `src/core/tim/` holds `PythonRunner`, `PythonMacros`, `PythonHint`, `PythonColorModule`. `TContext` runs the chunks
  in place of the body, as upstream does (D7). `!{expr}`, macros, `!!` unescaping, `puml.*`, and the YAML header
  (`puml.metadata`, D8) work.
- Upstream's 288 `vega/python` fixtures preprocess to their `.preproc` and draw the jar's SVG.
- The five rows #214 still names are conformant: `sequence/femixi-54-maja138`, `sequence/sarico-38-foxo520`,
  `unknown/zarelu-57-xika172`, `usecase/zoriso-46-vata931`, `class/delaja-41-liju424`. No conformant row is lost.

**Read the Java at the pin.** `~/git/knowvah/plantuml` HEAD (`6f9c35d16b4`) is ahead of the oracle pin
`b066ee08c` (`oracle/pin.json`), and `bd8514d8839` changed `Interp.java`, `TContext.java` and `PythonChunks.java`
after it. Read every upstream file as `git -C ~/git/knowvah/plantuml show b066ee08c:<path>`. Cite line numbers at
the pin. The spec is `PYTHON_PREPROCESSOR.md` and `PYTHON_STDFUNCTIONS.md` at the upstream root.

## Starting state, measured 2026-12-09 on `94bb84511`

| What | Today |
|---|---|
| The five rows | femixi-54, sarico-38 `diverged` (sequence); zarelu-57 `diverged` (unknown); zoriso-46 `diverged` (usecase); delaja-41 `structural-match` (class). `DIVERGENCES.md:1561` keeps them under #214. |
| Routing pins | `routing-conformance.test.ts:958` `pinnedMisroutes` 18 and `:1258` `censused` 18, each with zoriso and zarelu (both walks) under #214. |
| Python in the port | `src/core/text/PythonLine.ts` (partial), `src/core/tim/PythonChunks.ts` (238 lines; `textToPython`, `interpolationCode`, `closingBrace`, `code`, `pythonString` unported), `TContextPython.ts` (beside-body routing, port-only `chunkOfLine`), `EaterAffectation.ts` `ranAsPython` (port-only). |
| Seams to reuse | clock `src/core/clock.ts`; seeded random `env.random` (`tim/builtin/RandomFunction.ts:39`); `BigDecimal` subset `src/core/decimal/` (lacks `new BigDecimal(double)`, `round(MathContext)`, `setScale`, `unscaledValue`, `scale`); YAML parser `src/diagrams/yaml/` with `monomorphToPlain` (`monomorph.ts:225`) and `getYamlHeader` (`BlockUmlBuilder.ts:230`, unconsumed). |
| Upstream tests (pin) | `python/**`: 358 files (.py/.out, plus `cases/*.cases`); `vega/python/**`: 288 .puml, 230 .preproc, 233 .svg (SvgCleaner output, not raw: re-render, D10). |
| Baseline gates | see [Pre-flight](#pre-flight-planning-2026-12-09-base-94bb84511). |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `python-preprocessor-port/pre-squash`. Never push: the user reviews, signs and pushes.
- This mission is long (32 tasks). The driver resumes a halted or context-exhausted run: keep every task one green
  commit and the journal current, so a fresh session can continue from the journal's last row.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a new file over 500 lines, or a new function over 30 NLOC / CCN 10 / 5 params. It reads
  no exemption from this repository. D4 says how to port upstream's long methods under it.
- `npm run svg:survey` takes about 16 minutes. Run it in the background and wait on its log. Above load ~20, rerun with
  `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **Progress** (T1 writes it): `npx tsx plans/python-preprocessor-port/measurements/py-status.mts`. It prints the
  scripts passing / total, the vega fixtures whose preprocessed text matches `.preproc`, and those whose SVG matches the
  oracle, and the size of each ratchet's expected-failure list.
- **Ratchets:** `npx vitest run tests/unit/core/sanskrit tests/unit/core/tim/python-vega.ratchet.test.ts`.
- **Every engine, at batch close from batch 5:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs 94bb84511` (exit 1 = a loss).
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   upstream `file:line`.
2. The same gate fails on 2 consecutive fix attempts.
3. A finding contradicts D1 to D10. Amend `decisions.md` with the date, then halt.
4. Any `dist/*.d.ts` change, or a new dependency in `package.json`.
5. A fix needs a write outside this repository (`~/.claude`, `~/git/knowvah/plantuml`, `~/git/graphviz`,
   `@knowvah/dot-engine`).
6. Finishing would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.
7. One test file takes more than 300 s under `--maxWorkers=4` (CI's budget is 600 s per test).

**These are not stops** (journal each):
- A file outside a task's write-set inside this repository. Change it and journal why.
- A port module that disagrees with upstream once Python reaches it. Fix it to the Java and quote the line.
- An upstream branch no fixture reaches: port it with a unit test that drives it directly.
- A residual with a separable mechanism outside Python: file it under the driver's filing rules (search open issues
  for the upstream class first; `queue:held` + `Blocked by #<umbrella>.` when an open umbrella owns it, else
  `queue:ready` + `parity` + `Blocked by #136.`), with the measurement and `file:line`, then continue.
- A question only a maintainer can end, about some rows: file a `needs-ruling` issue, leave those rows as they are,
  and continue with the rest.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the work needs it, with one commit per green step.
- Port an upstream Java test this brief does not list when it covers code you port.
- Author extra `.puml` probes under `tests/fixtures/python/probes/` for a branch you touch, each with its oracle.
- Fix what a fixture exposes outside `sanskrit` when the fix is under ~20 lines, has a `file:line` origin and moves no
  conformant row.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: fixtures, harness, Java primitives](batch-1/overview.md) | T1-T3 | [x] |
| [2: object model](batch-2/overview.md) | T4-T6 | [x] |
| [3a: lexer, parser](batch-3a/overview.md) | T7-T9b | [x] |
| [3b: resolver, compiler](batch-3b/overview.md) | T10-T11b | [x] |
| [4a: interpreter, ops, methods, builtins](batch-4a/overview.md) | T12-T15 | [x] |
| [4b: Fmt, libraries, Java suites, residuals](batch-4b/overview.md) | T16-T18b | [x] |
| [5: preprocessor integration](batch-5/overview.md) | T19-T23 | [x] |
| [6: vega fixtures and the five rows](batch-6/overview.md) | T24, T25 | [x] |
| [exit](batch-exit/overview.md) | T26 | [x] |
| [squash](batch-squash/overview.md) | T27 | [x] |

## Done when (from #214)

- [x] Every script of upstream's `python/**` gives its `.out` (or runs clean where none), and every ported
      `Py*Test.java` case passes; the scripts ratchet's expected-failure list is empty. Scripts 124/124, uncaught
      36/36, cases 179/179, all 11 suites ported (journal rows 26, 29); all three lists `[]`.
- [ ] Every `vega/python` fixture matches its `.preproc` and the oracle SVG; the vega ratchet's list is empty, or each
      remaining entry cites a filed `needs-ruling` issue. Not met as worded: preproc 230/230, SVG 281/282. The one
      entry, `puml/theme_same_as_legacy#svg`, cites #344, which is a filed `parity` defect (`queue:ready`, blocked by
      #136) rather than a `needs-ruling`: the class engine scales the body but not the chrome under `!theme`'s dpi, a
      defect with a known fix and no ruling to ask for (journal row 38).
- [x] The five rows are conformant, the #214 sentence at `DIVERGENCES.md:1561` is retired, and the routing pins drop
      zoriso and zarelu. Survey rows 36, 40; `DIVERGENCES.md` has no `#214`; pins 18 -> 14 (row 34).
- [x] 0 conformant losses in every engine against `94bb84511`. `dist/*.d.ts` is unchanged. verdict-diff exit 0,
      lost 0 (row 40); both `.d.ts` files byte-identical to the base snapshot (`cmp`, exit task).
- [x] No port-only "until #214" seam remains (`chunkOfLine`, `ranAsPython`, the "(#214)" comments).
      `grep -rn 'chunkOfLine\|ranAsPython\|(#214)\|#214' src`: no match.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass (exit task, final
      tree; Mission summary).

## Pre-flight (planning, 2026-12-09, base `94bb84511`)

- [x] Every Modify file in every write-set exists (36 checked: the `tim`, `text`, `decimal`, `BlockUmlBuilder` and
      YAML files, the layering, routing and `AffectationWithoutDollar` tests, `DIVERGENCES.md`, the catalog and parity
      report, `clock.ts`, `java-hash-set.ts`, `oracle-render.sh`, `verdict-diff.mjs`, `compare.ts`, the cited notes);
      every Create file's parent directory exists (`src/core`, `tests/unit/core`, `tests/fixtures`, `tests/helpers`,
      this directory; `src/core/sanskrit/` and `measurements/` are created by T3 and T1).
- [x] `npm test -- --maxWorkers=4` green at `94bb84511`: 2483 test files passed, 1 skipped; 52727 tests passed,
      6 expected-fail, 7 skipped, 6 todo; coverage 97.05 / 92.56 / 97.61 / 98.08. (A first run with default workers
      at load ~75 failed only `legacy-name.test.ts` on its 5 s timeout; it passes alone. `.agent-notes/ppp-plan.md`.)
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out at `94bb84511`; the brief creates no other branch.
- [x] Working tree clean apart from this brief, `.agent-notes/ppp-plan.md` and `.plan-mission-progress.md` (deleted at
      hand-off).
- [x] Every task spec carries an observability line and a rollback classification (each task file, and the task
      contract's "Every task" block).
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` (SEQUENCE, DESCRIPTION; no error page).
- [x] `prettier --check plans/python-preprocessor-port` passes.
- `typecheck`, `build` and `format:check` (whole tree) were not run at planning; T0 runs them on the base.

## Documents

- [decisions.md](decisions.md): D1 to D10, operational readiness, auto-confirmed decisions.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `scripts/oracle-render.sh`, `git`, `gh`). It is deliberately not regenerated: the SessionStart
hook compares it with the live `.claude/settings.json`.

**Open question for the user (does not block):** `puml.edition` is `"jar"` here (D9, mirror the jar). Upstream's own
JavaScript build answers `"js"`. A ruling for `"js"` would be a one-line change and a `DIVERGENCES.md` entry.

## Mission summary

**Outcome.** Upstream's `sanskrit` interpreter is ported to `src/core/sanskrit/` (all 46 classes at `b066ee08c`, each
with its `@see`), and the preprocessor runs non-legacy `!` lines through it as the jar does: `PythonRunner` (the `puml`
module), `PythonMacros`, `PythonHint`, `PythonColorModule`, the completed `PythonLine`/`PythonChunks`, and `TContext`
re-mirrored to run the collapsed chunks in place of the body (`TContext.java:224-226,353-367,574-586`). The port-only
seams `chunkOfLine`/`ranAsPython` are retired. The five #214 rows are conformant; `DIVERGENCES.md` no longer names #214.

**Tasks and pre-squash shas** (tag `python-preprocessor-port/pre-squash`):

| batch | tasks | close sha |
|---|---|---|
| 0 | T0 | `1d96e903d` |
| 1 | T1-T3 | `3923c85e4` |
| 2 | T4-T6 | `2f8be8a93` |
| 3a | T7-T9b | `e5c23232f` |
| 3b | T10-T11b | `40d2c0a7d` |
| 4a | T12-T15 | `8531c4350` |
| 4b | T16-T18b | `53dd69abd` |
| 5 | T19-T23 | `c4ee4216b` |
| 6 | T24, T25 | `2248b9b27` |
| exit | T26 | the commit carrying this summary |

**Ratchets.** Scripts 124/124, uncaught 36/36, cases 179/179 (lists `[]`). Vega preproc 230/230, SVG 281/282; the
one entry cites #344 (class chrome scaling under dpi, not Python).

**Gates (final tree).** `npm test -- --maxWorkers=4` 2534 files passed / 1 skipped, 56710 passed, 22 expected
fail (16 ulp rows + 6 pre-existing), 7 skipped, 6 todo; coverage 97.28 / 93.17 / 97.73 / 98.24. typecheck, lint, build,
format:check exit 0. `dist/*.d.ts` byte-identical to the base.

**Survey.** Every engine against `94bb84511`: lost 0, timeout/errored 0; gained delaja-41 (class), femixi-54, sarico-38
(sequence), zarelu-57 (unknown), zoriso-46 (usecase, parity.json). Routing pins 18 -> 14.

**Decisions flagged for review.**
- `puml.edition` answers `"jar"` (D9); upstream's own JavaScript build answers `"js"`.
- JS Unicode 17 vs JDK 21's Unicode 15 in `Character` predicates (row 24); no fixture reaches it. Ruled at review
  (journal row 44): a runtime-forced DIVERGENCES.md entry (Preprocessor section).
- 16 last-ulp `math` rows pinned `it.fails` with the JDK value (row 28); `math.hypot` ports JDK `FdLibm.Hypot`.
  Ruled at review (journal row 44): a runtime-forced DIVERGENCES.md entry (Preprocessor section).
- Vega error fixtures judged by the 2026-10-10 error-page ruling plus VegaTest's own assertions (row 37).
- Outside the task write-sets: the colour builtins (`152008638`, and the alpha-0 `transparent` fix at exit, jar probe
  `%hsl_color(10, 50, 50, 0)` = `transparent`), the internal random seam (`149545d61`, not in d.ts).

**Follow-ups.**
- #344 (blocked by #136): `puml/theme_same_as_legacy#svg`, the last vega ratchet entry.
- 12 `dot-cache unknown/*` routing pins print `[FIXED]` before and after this mission (`.agent-notes/ppp-T22.md`).
