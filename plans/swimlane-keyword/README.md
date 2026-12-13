# swimlane-keyword (swk)

**At every start and after every compaction, read these first:**

1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md` and its task file

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #231. Planned unattended on 2026-12-13 at `feature/parity-queue` `f0e54e60d`.

## Objective

Port `CommandSwimlane2`, the keyword spelling of a lane: `swimlane [#colour] NAME [as LABEL]`. Today every such line
draws our error page. Both spellings end in the same call, `diagram.swimlane(name, color, label)`
(`CommandSwimlane.java:101`, `CommandSwimlane2.java:108`), so both go through one function here. Three places where the
existing `|...|` form departs from that shared path are fixed with it, because the keyword form would inherit them.

## Starting state, measured 2026-12-13 on `f0e54e60d`

76 probes in [measurements/probes](measurements/probes), jar oracles in its `jar/` folder. A throwaway prototype of D1 to
D5 ran in `/tmp`. [measurements/plan-baseline.txt](measurements/plan-baseline.txt) has every row: base, after T2, after T3.

| Rows | Count | Base | Prototype |
|---|---|---|---|
| `swimlane ...`, the jar draws | 54 | error page | 0 diffs |
| `\|...\|` rows that differ from the jar | 4 | 3 to 49 diffs | 0 diffs |
| `\|...\|` guards | 2 | 0 | 0 |
| the jar errors and so do we, by T3 | 7 | 4 of them already | error page |
| unknown colour: the jar errors, we draw (D5) | 4 | error page | drawn |
| residuals the `\|...\|` form has too (D6) | 5 | error page | 4, 5, 3, 3, 1 diffs |

- `plans/else-when-colour/measurements/render-hash.mts` hashes 1045 activity renders. The prototype changed one:
  `corpus/activity/zezaju-29-duni146`. It stays an error page. The refusal moves from its first line to the one the jar
  refuses, `fork in p1`, so its verdict should not move.
- Baseline gates: see journal row 0.

## Branch

- `feature/parity-queue`, already checked out. Every queue mission stacks on it.
- Do not create another branch, and do not merge main into this one.
- One unsigned commit per task, in the main checkout, serially.
- The squash batch collapses the mission into **one commit** on the base sha named in the execution prompt, and tags
  `swimlane-keyword/pre-squash`.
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

- **Probes:** `npx tsx plans/activity-unknown-colour/measurements/measure.mts plans/swimlane-keyword/measurements/probes`.
  From T1 on, also with `tests/fixtures/activity-swimlane-keyword`.
- **Every activity render:** `npx tsx plans/else-when-colour/measurements/render-hash.mts /tmp/swk-<task>.json`, then
  `diff` against the base's file.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`.

## Stop conditions (halt, journal, report)

1. `render-hash.mts` shows a changed row that this mission did not author and that is not `zezaju-29-duni146`, and you
   cannot state its mechanism with `file:line`.
2. A conformant row is lost, or a pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change to the public entry points, or any edit to `oracle/accepted-divergences.json`.
6. A fix needs a write outside this repository.

A file outside a task's write-set but inside this repository is not a stop. Change it when the work needs it, and
journal why.

## Push-forward (decide, journal, continue)

- Names and signatures inside `swimlane-dispatch.ts`, and where the displays are stored, within D1 and the 5-parameter,
  30-line and 500-line caps.
- Extra probes for a shape the Java shows and the 76 miss, each with its jar oracle.
- Rerunning a timed-out test at lower load before calling it a finding.
- A `gh` call that is denied: put its text in the journal and go on.

## Blast radius

- **Data model, API, dependencies:** none. `swimlanes`, `swimlaneColors` and `swimlaneDisplays` on the AST already hold
  what the command sets. `swimlaneDisplays` now also holds a lane whose name contains a line break (D4).
- **Behaviour:** documents with a `swimlane ...` line, and `|...|` lines with a two-colour `#a|b`, a malformed colour, a
  trailing `;`, or a `\n` in the title.

| File | Action | Task |
|---|---|---|
| `tests/fixtures/activity-swimlane-keyword/*.{puml,svg}` | Create | T1 |
| `tests/oracle/svg-conformance/activity-swimlane-keyword.authored.test.ts` | Create | T1; rows move in T2, T3 |
| `src/diagrams/activity/swimlane-dispatch.ts` | Create | T2; extended in T3 |
| `src/diagrams/activity/node-dispatch.ts` | Modify | T2, T3 |
| `src/diagrams/activity/dispatch-support.ts` | Modify (drop `RE_SWIMLANE`) | T2 |
| `src/diagrams/activity/parser.ts` | Modify, one import | T2 |
| `tests/unit/activity/swk-swimlane-dispatch.test.ts` | Create | T2; extended in T3 |
| `DIVERGENCES.md` | Modify, one clause | T3 |
| `src/core/klimt/color/ColorParser.ts`, `tests/unit/core/klimt/color/ColorParser.test.ts` | Modify | review (journal row 15) |
| `layout/swimlane-placement.ts`, `layout/assign-coordinates-full.ts`, `activity-geometry.types.ts` | Modify, comments only | review |
| `.gitattributes` | Modify, one fixture and its probe | review |
| `docs/catalog.md` | Regenerate | T2, T3 |
| `planning/next-missions.md`, `.agent-notes/` | Modify | T4 |

**Documentation against code:** the comment on `RE_SWIMLANE` (`dispatch-support.ts:26-41`) says the trailing label is
"parsed but dropped". It is not: `recordSwimlaneDisplay` (`node-dispatch.ts:97-112`) keeps it. T2 rewrites the comment.

## Batches

| Batch | Tasks | Status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: gate](batch-1/overview.md) | T1 | [x] |
| [2: the two commands](batch-2/overview.md) | T2, T3 | [x] |
| [exit](batch-exit/overview.md) | T4 | [x] |
| [squash](batch-squash/overview.md) | T5 | [x] |

## Done when

- [x] The five rows of #231 hold: four at 0 diffs, and `swimlane #zzblue L1` drawn under the #143 ruling.
- [x] The new gate holds 60 rows at 0 diffs, 7 error rows, 4 neutral rows, and 5 open rows that each name their issue.
      (The review added 6 rows at 0 diffs and 4 error rows.)
- [x] One function ports `ActivityDiagram3#swimlane`, and both commands call it.
- [x] `render-hash.mts` differs from the base only on rows named in this brief.
- [x] The four separable findings (D6) are filed (#357 for S1 and S3, #358, #359).
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` and `npm run format:check` pass.

## Documents

- [decisions.md](decisions.md): D1 to D6, operational readiness, the auto-confirmed decisions.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md) and [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command here. It was not regenerated,
because the SessionStart hook compares it with the live `.claude/settings.json`.

## Summary (2026-12-13)

- **Tasks:** T0 to T5, all done. No stop condition was hit, and nothing is blocked.
- **Result:** 60 of the 76 probes are at 0 diffs (2 before). 7 are refused on both sides, 4 draw where the jar errors on
  the colour, and 5 stay open at 4, 5, 3, 3 and 1 diffs. The five rows of #231 hold. `render-hash.mts`:
  `zezaju-29-duni146` moved, still an error page; the other 1044 base rows are unchanged.
- **Survey:** the activity survey's rows are identical (863 conformant, 14 diverged, 1 structural match).
- **Decisions:** D1 to D6 stand. One addition to D6: S3 is S1's mechanism, so the four findings are three issues.
- **Gates:** green at the close of each batch; counts are in the journal. `npm run codeql` fails on one result that was
  on the base, in `svek-edge-sametail-comment.test.ts` (journal row 11). It needs a fix or a dismissal before a push.
- **Review:** no Critical, 2 warnings, 14 suggestions and 3 notes, all applied in the same commit: journal rows 15 and 16.
- **Follow-ups:** #357 (S1, S3), #358 (S2) and #359 (S4), all `queue:ready`.
