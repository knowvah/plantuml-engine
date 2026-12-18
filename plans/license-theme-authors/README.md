# license-theme-authors (lta)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #290 ("License page: follow upstream's copyright year and credit every core-theme author"),
filed from the user's answers on #179 (2026-11-24). Planned unattended on 2026-12-17 at `feature/parity-queue`
`382e6b294`.

## Objective

Two changes to the `license` page (`@startuml` / `license` / `@enduml`, and the `licence` and `LICENSE` spellings):

1. The `Ported from PlantUML` line prints upstream's year range, `2009-2027`, and a test ties it to the jar captures.
2. The credits name every author of the 35 themes core ships, next to the Brett Schwarz line, and no other theme author.

Then re-measure and re-sign the authored rows `cov-license`, `cov-licence` and `cov-license-upper`.

## Starting state, read 2026-12-17 on `382e6b294`

- `src/diagrams/version/License.ts:56-64` `COPYRIGHT_AND_PROJECT` prints `2009-2024`; `:125-140` `CREDITS` has one
  Themes line. Upstream: `License.java:133` (`2009-2027`) and `:235` (Themes).
- The page is 64 lines, 581 × 779. `tests/unit/version/License.test.ts`, `PSystemLicense.test.ts` and
  `PSystemLicenseFactory.test.ts` (title `:76`, height `:79`) pin it.
- The three rows: 163 diffs, weighted 197 (`oracle/goldens/svg-utility/authored-baseline.json:335-367`), measured
  2026-12-16 at `8625f298a`. Signed in `oracle/accepted-divergences.json:303-329`.
- `DIVERGENCES.md:1651-1669`: the license section. Its "Open questions" paragraph (`:1667`) asks the two questions
  #290 answers.
- The jar captures `tests/fixtures/utility/cov-licen*.svg` all print `(C) Copyright 2009-2027, Arnaud Roques`. A re-pin
  does refresh them: `cfb9ecd55` moved them from `2009-2024` to `2009-2027`.
- Baseline gates on this tree: `npm test` exit 0 (2590 files, 58630 tests passed), `lint` 0, `typecheck` 0. `build`
  and `format:check` were not run at planning; T0 runs them.
- Precedent: `plans/license-elk-credit/` (#282, landed as `382874a7e`) made the same kind of change.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `license-theme-authors/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every full batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never only `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the
  count.
- Never write under `src/`, `tests/`, `docs/`, `oracle/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC.

## Measurement commands

Run producers **alone**, from the repo root.

- **Version unit tests:** `npx vitest run tests/unit/version`.
- **Authored utility rows:** `npx vitest run tests/oracle/svg-conformance/utility.diff-baseline.ratchet.test.ts`.
- **Authored baseline:** `npx jiti plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts <sha>`
  (dry run), then the same with `--write`. Keep only the three license blocks of its output (D4).
- **Ledger gates:** `npx vitest run tests/oracle/svg-conformance/emitter.golden.test.ts
  tests/architecture/divergences-ledger.test.ts`.
- **Every engine:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar and you cannot state its mechanism with
   `file:line`.
2. A jar oracle (`tests/fixtures/utility/cov-licen*.svg`) would have to be re-captured, edited or removed, or no
   longer prints a year range.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change or a new dependency.
6. A fix needs a write to `@knowvah/dot-engine`, `@knowvah/elk-engine`, `~/git/graphviz` or `~/git/knowvah/plantuml`.
7. The core theme set is no longer the 35 themes by five authors that D2 lists.

**Not stops:** a file outside a task's write-set inside this repository (change it, journal why); row numbers other
than expected (record what the builder measures; never fit).

## Push-forward (decide, journal, continue)

- Rerun a timed-out vitest or survey at lower load before calling the timeout a finding.
- Update every current sentence that says `2009-2024` or calls either question open:
  `grep -rn "2009-2024" src tests DIVERGENCES.md oracle`. Leave other plans' historical text alone.

## Blast radius

- **Data model / API / dependencies:** none. `License` is not exported from `src/index.ts`.
- **Behaviour:** only the `license` page: four more lines, so 68 lines and 581 × 827 by the test's own formula
  (`68 × 12 + 2 × 5 + 1`). `about`, `version` and the error page `cov-refuse-license` do not move.

| File | Action | Task |
|---|---|---|
| `src/diagrams/version/License.ts` (`COPYRIGHT_AND_PROJECT`) | Modify | T1 |
| `src/diagrams/version/License.ts` (`CREDITS`) | Modify | T2 |
| `tests/unit/version/License.test.ts` | Modify | T1, T2 |
| `tests/unit/version/PSystemLicense.test.ts`, `PSystemLicenseFactory.test.ts` | Modify | T2 |
| `plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts` (`cov-license` reason) | Modify | T3 |
| `oracle/goldens/svg-utility/authored-baseline.json` (three rows) | Modify | T3 |
| `oracle/accepted-divergences.json` (three entries), `DIVERGENCES.md` (license section) | Modify | T3 |
| `tests/oracle/svg-conformance/parity-*.json`, `docs/parity-report.md` | Modify if changed | batch closes |

Diagrams: [component-map.md](diagrams/component-map.md), [data-flow.md](diagrams/data-flow.md).

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: the page text](batch-1/overview.md) | T1, T2 | [x] |
| [2: rows and accounting](batch-2/overview.md) | T3 | [x] |
| [exit](batch-exit/overview.md) | T4 | [x] |
| [squash](batch-squash/overview.md) | T5 | [x] |

## Mission summary

Finished 2026-12-18 (UTC). Tasks T0 to T4 are done; T5 is the squash. No stop condition fired.

| Task | Pre-squash commit | Result |
|---|---|---|
| T0 | `30af1e66c` | brief committed, base measured |
| T1 | `ab324b311` | the year is `2009-2027`, held to the jar captures by a test |
| T2 | `ed8ed88fd` | four theme credit lines; the page is 68 lines, 581 × 827 |
| T3 | `8d59dab27` | three license rows re-signed: 159 diffs, weighted 223 (were 163 / 197) |

- **Gates** at `8d59dab27`: `npm test`, `typecheck`, `lint`, `build` and `format:check` all exit 0. `verdict-diff` against
  the base: 0 lost. `dist/*.d.ts` unchanged.
- **For the user's review:** the wording of the four credit lines (D2), and the two URLs taken from theme headers because
  `NOTICE` has none. The comment on #290 asks for this.
- **Left alone:** the authored-baseline builder would also rewrite 19 unrelated rows. That drift is older than this
  mission and is recorded in `.agent-notes/lec-T2.md`.
