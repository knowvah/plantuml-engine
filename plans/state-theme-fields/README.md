# state-theme-fields (stf)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** #313 (umbrella #222). Planned unattended on 2026-12-22 at `feature/parity-queue` `ecfcb4aad`.
**Precedent:** #156, `plans/unread-theme-fields/`.

## Objective

Delete 19 fields of the public `Theme['colors']['graph']`, with their writers and readers, as the maintainer ruled:

> [sseely, 2026-12-12] Let's go with Option 2

Option 2: "Delete them from `Theme` once class no longer reads them (#308), as for #156 (a d.ts type change)." #308 and #312
have landed, so the condition is met. The fields:

- **17 state fields** (the issue's table): `stateBorderColorByStereo`, `stateBackgroundColorByStereo`, `stateFontColorByStereo`,
  `stateFontSizeByStereo`, `stateArrowLineColor`, `stateArrowHeadColor`, `stateArrowLineThickness`, `stateArrowTagCascade`,
  `stateCascadeRoundCorner`, `stateRoundCorner`, `stateLineThickness`, `stateCircleStartLineThickness`,
  `stateCircleEndLineThickness`, `stateNameHyperlinkColor`, `stateNameHyperlinkUnderlineThickness`,
  `stateNameHorizontalAlignment`, `stateDescriptionHyperlinkColor`.
- **2 description fields** (the comment of 2026-12-01, which the ruling answers): `descriptionCascadeArrowColor`,
  `descriptionArrowTagCascade`.

`stateMessageAlignment` stays: the transition label reads it.

**Why it is right.** Upstream has no such fields. Each state image merges its own style
(`EntityImageStateCommon.java:63,92-107`), and ours has done the same since #306. The leftovers do harm: four kinds of
*parsed* document still read them and draw what the jar does not (D2).

## Not in this mission: the maintainer has not ruled on these

The comments of 2026-12-22 on #313 list more fields. They came after the ruling and ask "the same question" again. Nobody has
answered, so **do not delete them**. T6 files one `needs-ruling` issue for them (D7):

- no reader in any engine: `activityBarForkColor`, `activityBarJoinColor`, `activityBarColorByStereo`, `actorFill`,
  `usecaseFill`, `classTagCascadeGenerations`;
- read only by the class fallback for a hand-built record: every `classCascade*` except `classCascadeRoundCorner`,
  `genericCascade*`, `spotCascade*`, `visibilityIcon{Line,Background}Cascade`, `classTagCascade`, `arrowTagCascade`;
- #312's list of fields with no config line.

## Branch

`feature/parity-queue`, already checked out. Create no other branch, never merge main into it, never push. Work serially in the
main checkout with one unsigned commit per task. The squash batch turns the mission into **one commit** on the base sha named
in the execution prompt, tagged `state-theme-fields/pre-squash` first.

## Batches

| Batch | Tasks | Status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: readers](batch-1/overview.md) | T1 jar oracles, T2 state readers | [x] |
| [2: writers and types](batch-2/overview.md) | T3 writers, T4 public type, T5 doc comments | [x] |
| [exit](batch-exit/overview.md) | T6 | [x] |
| [squash](batch-squash/overview.md) | T7 | [x] |

Serial: T2 to T5 share files and one published type, so parallel agents would gain nothing.

## Quality gates and measurements

In [task-contract.md](task-contract.md). Baseline at planning: `npm test` 59,787 passed in 2,638 files, coverage
97.43 / 93.57 / 97.83 / 98.36; lint, typecheck and format:check exit 0. `npm run build` was not run alone; T0 runs it.

## Stop conditions (halt, journal, report)

1. `compare` shows a corpus or fixture render that moves and is not one of T1's four new rows. Planning simulated the reader
   and stereotype-key deletions over 12,700 inputs and got 0, so a move means a reader nobody listed: name it with `file:line`.
2. One of T1's rows moves away from the jar.
3. A pinned golden would have to be re-captured or removed.
4. The same gate fails on 2 consecutive fix attempts.
5. A finding contradicts D1 to D7. Amend `decisions.md` with the date, then halt.
6. The d.ts diff holds anything but the 19 members, comments, and nothing added (D5).
7. A fix needs a write outside this repository, or a new `DIVERGENCES.md` entry.

## Push-forward (decide, journal, continue)

- Change a file outside a task's write-set, inside this repository, when the work needs it.
- Delete a helper that loses its last caller, after `git grep` over `src`, `tests`, `scripts` and `demo`.
- Rewrite or delete a test that asserts a deleted field. Keep what it proves about the drawing: assert the render instead.
- Leave old briefs, `planning/`, `CHANGELOG.md` and `.agent-notes/` as they are: they are records.
- Rerun a timed-out test or survey at lower load before you call it a finding.
- File a separable residual by the queue's rules: search open issues first; `parity` + `queue:held` + `Blocked by #N.` when an
  umbrella owns the mechanism.

## Blast radius

- **Data model:** none. **Service dependencies:** none.
- **Published API, breaking:** `Theme` loses 19 optional members. A typed caller gets an excess-property error. An untyped
  one gets no effect and one `onWarning` message, which exists today (`theme-config-line.ts#warnUnknownFields`). Each field has
  an exact `styleOverrides` replacement ([decisions.md](decisions.md#d4-no-shim-the-release-note-carries-the-replacements)).
- **Documents:** `skinparam state*<<x>>` and `<style> stateDiagram` keep working through the merged styles.

| Files | Action | Task |
|---|---|---|
| `tests/fixtures/state-style/` (4 `.puml` + `.svg`), `state-style.authored.test.ts` | Create / Modify | T1 |
| `src/diagrams/state/state-{render-colors,box-style,arrow-style,creole-opts,sizing}.ts` and their callers, tests | Modify | T2 |
| `src/core/skinparam-arrow-stereo.ts`, `src/core/style-map-state-box.ts` | Delete | T3 |
| `src/core/skinparam-{stereo-keys,accumulator,theme-builder,supersedes-cascade}.ts`, `style-map-{theme,simple-fields}.ts`, tests | Modify | T3 |
| `src/core/theme-graph-colors-{a,c}.ts`, `theme-config-graph.ts`, `tests/fixtures/caller-theme/themes.json`, tests | Modify | T4 |
| Doc comments in `theme-graph-colors-{a,b,c}.ts`, `render-options.ts`, `dispatcher-types.ts` | Modify | T5 |

## Done when

- [x] `git grep` finds none of the 19 names in `src`, `scripts`, `demo` or `docs`, and in `tests` only the absence list.
- [x] `dist/plantuml-engine.d.ts` loses exactly 19 members and gains none; `image-providers.d.ts` is unchanged.
- [x] `field-equivalents.mts check` prints `missed 0`.
- [x] `compare` shows only T1's rows, each nearer the jar; the survey loses 0 conformant rows.
- [x] The remaining fields are on one `needs-ruling` issue, linked from #313.
- [x] `npm test`, typecheck, lint, build and format:check exit 0.

**Also here:** [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).
The existing `.claude/settings.autonomous.json` covers every command here and is deliberately not regenerated (the SessionStart
hook compares it with the live settings).

## Mission summary (2026-12-22)

The 19 fields are gone from the public `Theme`, with their writers, their readers and their entries in the caller's config
table. The d.ts loses exactly those members.

- **Renders:** 4 of the 12,704 inputs of the mission changed, all of them T1's jar oracles, all nearer the jar: 13 to 10, 14 to 10, 1 to 0, 1 to 0. The ten
  left on the json rows are the `«foo»` line of #303. The survey lost no conformant row.
- **Callers:** each `styleOverrides` replacement draws what its field drew when the field is set alone; D4 names the two limits.
  A caller who still sets a field and passes `onWarning` is warned once.
- **Review:** a link in a node-style transition label had lost the colour and underline of `root`, `element` and
  `stateDiagram`, which no input covered. It reads its own merged style now, and a description's link its zone's underline
  (journal row 19). Seven more jar rows, all at 0.
- **Not as planned:** the `config` lines of the caller-theme fixture `partial` did move, so its 15 oracles were rendered again
  (journal row 9).
- **Comments:** the doc comments that #308 and #312 had to leave wrong are corrected.
- **For the maintainer:** #408 asks about the remaining fields. No task was blocked.
