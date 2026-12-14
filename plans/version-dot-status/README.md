# version-dot-status (vds)

**At every start and after every compaction, read these first:**

1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md` and its task file

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #232, the follow-up to #182's decision D7. Planned unattended on 2026-12-13 at
`feature/parity-queue` `2d37bf4b1`.

## Objective

The `version` page prints the same Graphviz block as `testdot`, from one function, as upstream's two pages do through
`GraphvizUtils.addDotStatus`. The maintainer ruled on 2026-11-23 that #182's rulings 2 to 4 apply to `version` too:

- 2: the status line is `<b>@knowvah/dot-engine</b> ""<version>""`;
- 3: no "dot too old" branch, and neither of its warnings;
- 4: no file-generation probe, none of its error lines, and no "Installation seems OK. File generation OK".

The `version` row is then signed as an accepted divergence against #182's ruling 1, and `DIVERGENCES.md` says what both
pages do.

## Starting state, read 2026-12-13 on `2d37bf4b1`

- `src/diagrams/version/PSystemVersion.ts` has two functions where upstream has one: `addDotStatus` (the `useVizJs` arm
  plus the probe) for `version`, and `addDotVersionStatus` for `testdot`.
- The authored row `cov-version` is pinned in `oracle/goldens/svg-utility/authored-baseline.json` and has no ledger
  entry. `cov-refuse-version` is an error page and does not change.
- No corpus row and no `~/git/pdiff` file has a `version` line, so no survey verdict depends on this page.
- [measurements/probe.mts](measurements/probe.mts) drew the new lines against the committed jar oracle, with no `src/`
  change:

| `cov-version` | Size | Logo y | Diffs | Weighted score |
|---|---|---|---|---|
| base | 344 x 119 | 42 | 79 | 120 |
| with the rulings | 311 x 107 | 30 | 97 | 130 |

The score rises because the page is one line shorter than before and the comparator pairs its runs differently. That is
the ruled text, not a regression (D3).

## Branch

- `feature/parity-queue`, already checked out. Every queue mission stacks on it.
- Do not create another branch, and do not merge main into this one.
- One unsigned commit per task, in the main checkout, serially.
- The squash batch collapses the mission into **one commit** on the base sha named in the execution prompt, and tags
  `version-dot-status/pre-squash`.
- Never push. The user reviews, signs and pushes.

## Quality gates (at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run them in the background: a foreground call stops at 10 minutes.
- `npm run catalog` after a header or export change (drift-gated by `tests/architecture/catalog.test.ts`).
- Never write under `src/`, `tests/`, `docs/`, `oracle/` or `plans/` while a gate is running.

## Measurement commands (repo root)

- **Version unit tests:** `npx vitest run tests/unit/version tests/unit/core/version.test.ts`. Read the count.
- **Authored rows:** `npx vitest run tests/oracle/svg-conformance/utility.diff-baseline.ratchet.test.ts`.
- **Every authored score:** `npx jiti plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts <sha>`,
  **without** `--write` (D3).

## Stop conditions (halt, journal, report)

1. Any authored utility row other than `cov-version` changes its score, or any pinned golden moves.
2. A conformant row is lost, or a golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D5. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change.
6. A fix needs a write outside this repository.

A file outside a task's write-set but inside this repository is not a stop. Change it when the work needs it, and
journal why.

## Push-forward (decide, journal, continue)

- Wording of JSDoc, test names and `DIVERGENCES.md` prose, within D1 to D5.
- `cov-version` measuring something other than 97 diffs and 130 because `DOT_ENGINE_VERSION` has moved: pin what it
  measures, and say why in the journal.
- Rerunning a timed-out test at lower load before calling it a finding.
- A `gh` call that is denied: put its text in the journal and go on.

## Blast radius

- **Data model, API, dependencies:** none. `PSystemVersion` is not exported from `src/index.ts`.
- **Behaviour:** one page, `@startuml` / `version` / `@enduml`. `testdot` keeps its output byte for byte.

| File | Action | Task |
|---|---|---|
| `src/diagrams/version/PSystemVersion.ts` | Modify | T1 |
| `src/core/version.ts` (JSDoc only) | Modify | T1 |
| `tests/unit/version/PSystemVersion.test.ts`, `PSystemVersionFactory.test.ts` | Modify | T1 |
| `oracle/goldens/svg-utility/authored-baseline.json` (`cov-version`; two `cov-testdot*` reasons) | Modify | T1 |
| `plans/utility-factories-port/measurements/T3-cov/build-authored-baseline.mts` (the same reasons) | Modify | T1 |
| `docs/catalog.md` | Regenerate if it drifts | T1 |
| `oracle/accepted-divergences.json`, `DIVERGENCES.md` | Modify | T2 |
| `planning/next-missions.md`, `.agent-notes/` | Modify | T3 |

**Documentation against code:**

- `PSystemVersion.ts` and `DIVERGENCES.md` cite `createShowVersion` as `PSystemVersion.java:172-202`. At the oracle pin
  (`b066ee08`, `oracle/pin.json`) it is `:155-185`, with `addDotStatus` called at `:175`, and `createTestDot` at
  `:234-240`. The local Java checkout (`6f9c35d16b4`) is 20 lines shorter above both. Cite the pin:
  `git -C ~/git/knowvah/plantuml show b066ee08:src/main/java/net/sourceforge/plantuml/version/PSystemVersion.java`.
- `DIVERGENCES.md` and two ledger reasons say `testdot` prints `2.12.3`; `DOT_ENGINE_VERSION` is `2.13.5` now.

## Batches

| Batch | Tasks | Status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: one block, signed](batch-1/overview.md) | T1, T2 | [x] |
| [exit](batch-exit/overview.md) | T3 | [x] |
| [squash](batch-squash/overview.md) | T4 | [x] |

## Done when (issue #232)

- [x] One `addDotStatus` in `PSystemVersion.ts` serves `createShowVersion` and `createTestDot`. The probe, its messages
      and the second function are gone.
- [x] `authored-utility/cov-version` is in `oracle/accepted-divergences.json`, signed against #182's ruling 1.
- [x] `DIVERGENCES.md`'s #182 entry covers `version`, and no entry still says that `version` prints the library line or
      the probe.
- [x] No other authored row changes its score, and every pinned golden holds.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` and `npm run format:check` pass.

## Documents

- [decisions.md](decisions.md): D1 to D5, operational readiness, the auto-confirmed decisions.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md) and [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command here. It was not regenerated,
because the SessionStart hook compares it with the live `.claude/settings.json`.

## Summary (2026-12-13)

- **Tasks:** 5 of 5 (T0 to T4).
- **Result:** `version` and `testdot` print one Graphviz line from one `addDotStatus`. `cov-version` went from 79 diffs,
  weighted 120, to 97 and 130, as planned, and is signed as `authored-utility/cov-version`. No other authored row moved,
  `testdot` is byte-identical, and so is `dist/*.d.ts`.
- **Decisions:** D1 to D5 held. One addition (journal row 3): the other line citations that the deletion moved were
  updated too.
- **Gates:** `test`, `typecheck`, `lint`, `build` and `format:check` passed on the base, after batch 1 and at the exit.
  Counts are in the journal.
- **Follow-ups:** none. No issue filed.
