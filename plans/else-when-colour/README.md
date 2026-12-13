# else-when-colour (ewc)

**At every start and after every compaction, read these first:**

1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md` and its task file

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #230. Planned unattended on 2026-12-13 at `feature/parity-queue` `4785583f6`.

## Objective

A branch's own arrow colour, written in its parens, colours the connection from the condition to that branch:
`else (-[#red]-> no)` on a two-branch `if`, and `elseif (y?) then (-[#red]-> yes)` under `!pragma useVerticalIf true`.
Upstream has one method for it, `Branch#getInColor` (`Branch.java:163-175`), called by three builders. The port has its
three steps in the horizontal `elseif` builder only. This mission puts the method in one place and calls it from all
three builders.

## Starting state, measured 2026-12-13 on `4785583f6`

35 probes in [measurements/probes](measurements/probes), jar oracles in its `jar/` folder. A throwaway prototype of D1 to
D3 ran in `/tmp`; the third column of [measurements/plan-baseline.txt](measurements/plan-baseline.txt) is its result.

| Rows | Count | Base | Prototype |
|---|---|---|---|
| two-branch `if`, else colour lost | 18 | 4 to 35 diffs | 0 |
| `ewc-no-label` (`else (-[#red]->)`) | 1 | 12 | 8, another mechanism (D5 S1) |
| vertical `if`, elseif colour lost | 3 | 4, 4, 5 | 0 |
| `ewc-v-elseif-unknown` (`#zzblue`, the jar errors) | 1 | no neutral | `#D3D3D3` drawn |
| guards that must stay at 0 | 12 | 0 | 0 |

- `measurements/render-hash.mts` hashes 1009 activity renders (corpus and fixtures). The prototype changed exactly two:
  `unresolved-colour/act-else-when` and `act-else-when-valid`. No corpus row writes these forms outside a horizontal
  `elseif` chain, so no survey verdict should move.
- Baseline gates: see journal row 0.

## Branch

- `feature/parity-queue`, already checked out. Every queue mission stacks on it.
- Do not create another branch, and do not merge main into this one.
- One unsigned commit per task, in the main checkout, serially.
- The squash batch collapses the mission into **one commit** on the base sha named in the execution prompt, and tags
  `else-when-colour/pre-squash`.
- Never push. The user reviews, signs and pushes.

## Quality gates (at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run them in the background: a foreground call stops at 10 minutes.
- A new or removed export needs `npm run catalog` (drift-gated).
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.

## Measurement commands (repo root, alone)

- **Probes:** `npx tsx plans/activity-unknown-colour/measurements/measure.mts plans/else-when-colour/measurements/probes`.
  From T1 on, also with `tests/fixtures/activity-branch-colour`.
- **Every activity render:** `npx tsx plans/else-when-colour/measurements/render-hash.mts /tmp/ewc-<task>.json`, then
  `diff` against the base's file.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`.

## Stop conditions (halt, journal, report)

1. `render-hash.mts` shows a changed row that this mission did not author and that is not one of the two above, and you
   cannot state its mechanism with `file:line`.
2. A conformant row is lost, or a pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change to the public entry points, or any edit to `oracle/accepted-divergences.json`.
6. A fix needs a write outside this repository.

A file outside a task's write-set but inside this repository is not a stop. Change it when the work needs it, and
journal why.

## Push-forward (decide, journal, continue)

- The name and exact signature of the shared function, within D1 and the 5-parameter and 500-line caps.
- Extra probes for a shape the Java shows and the 35 miss, each with its jar oracle.
- Rerunning a timed-out test at lower load before calling it a finding.
- A `gh` call that is denied: put its text in the journal and go on.

## Blast radius

- **Data model, API, dependencies:** none. `ActivityIf.elseLabelColor` and `ActivityElseIf.labelColor` already hold the
  parsed colour; the parser does not change.
- **Behaviour:** only diagrams with a colour in an `else (...)` or `then (...)` parens arrow, plus an empty last
  `elseif` branch under `useVerticalIf` followed by a coloured arrow.

| File | Action | Task |
|---|---|---|
| `tests/fixtures/activity-branch-colour/*.{puml,svg}` | Create | T1 |
| `tests/oracle/svg-conformance/activity-branch-colour.authored.test.ts` | Create | T1; rows move in T2, T3 |
| `src/diagrams/activity/layout/conditional-builder-arrows.ts` | Modify | T2 |
| `src/diagrams/activity/layout/conditional-builder.ts` | Modify | T2 |
| `src/diagrams/activity/layout/conditional-builder-long.ts` | Modify | T2, T3 |
| `tests/unit/activity/ewc-branch-in-colour.test.ts` | Create | T2; extended in T3 |
| `tests/oracle/svg-conformance/unresolved-colour.authored.test.ts` | Modify | T2 |
| `tests/helpers/authored-render.ts` | Create | T1 (journal row 4) |
| `src/diagrams/activity/layout/tile-layout-inlabel.ts` | Modify, comments only | T2 (journal row 8) |
| `src/diagrams/activity/activity-rainbow.ts` | Modify, one citation | review (journal row 14) |
| `docs/catalog.md` | Regenerate | T2, review |
| `planning/next-missions.md`, `.agent-notes/` | Modify | T4 |

**Documentation against code:** the Java is at `~/git/knowvah/plantuml`, as `CLAUDE.md` says. `planning/mission-guide.md`
and older briefs still write `~/git/plantuml`.

## Batches

| Batch | Tasks | Status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: gate](batch-1/overview.md) | T1 | [x] |
| [2: the three builders](batch-2/overview.md) | T2, T3 | [x] |
| [exit](batch-exit/overview.md) | T4 | [x] |
| [squash](batch-squash/overview.md) | T5 | [x] |

## Done when

- [x] `act-else-when-valid` is in `ZERO` and `act-else-when` in `NEUTRAL` of the unresolved-colour gate (#230's rows).
- [x] The new gate holds 33 rows at 0 diffs, one neutral row, and two open rows that each name their issue.
- [x] One function ports `Branch#getInColor`, and all three `if` builders that upstream calls it from use it.
- [x] `render-hash.mts` differs from the base only on rows named in this brief.
- [x] The three separable findings (D5) are filed: #353, #354, #355. A fourth, S4, is #356.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` and `npm run format:check` pass.

## Documents

- [decisions.md](decisions.md): D1 to D6, operational readiness, the auto-confirmed decisions.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md) and [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command here. It was not regenerated,
because the SessionStart hook compares it with the live `.claude/settings.json`.

## Summary (2026-12-13)

- **Tasks:** T0 to T5, all done. No stop condition was hit, and nothing is blocked.
- **Result:** 21 of the 22 open probes are at 0 diffs, and `v-elseif-unknown` draws the neutral. `no-label` keeps its 8
  diffs, the blank label of #353. Both rows of #230 left `OPEN` in the unresolved-colour gate. `render-hash.mts`: the
  two `act-else-when*` rows moved, 35 fixtures added, 1007 rows unchanged.
- **Survey:** the activity survey's rows are identical (863 conformant, 14 diverged, 1 structural match); only its
  `generatedAt` stamp differs, so the file is not rewritten.
- **Decisions:** 16 journal rows, 0 to 15. D5 was amended: `then ()` on the first `if` is its own finding, S4.
- **Review:** no Critical or Warning. Its suggestions are applied in the same commit: journal rows 14 and 15.
- **Gates:** green at the close of each batch; counts are in the journal.
- **Follow-ups:** #353, #354, #355 and #356, all `queue:ready`.
