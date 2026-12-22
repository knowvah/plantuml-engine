# caller-theme-config (ctc)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** #312 (umbrella #222, D4 ruling of 2026-12-01). Planned unattended on 2026-12-22 at `feature/parity-queue`
`d31bd81a9`. **Worked example:** `plans/class-style-queries/` (the step that left class on the caller tier).

## Objective

`RenderOptions.theme` acts as upstream's `--theme`: it becomes config lines, inserted right after the `@start` line, before
the preprocessor runs. The document's own `skinparam` and `<style>` come later, so they win. After this mission:

- A named theme and a `Partial<Theme>` both turn into config lines (D1 to D3, [field-map.md](field-map.md)).
- The caller tier is gone from core, description, state and class. Every element reads its merged style, whoever set it.
- A `Theme` field no declaration can express keeps today's path, and is listed for the maintainer (D4).
- Without a caller theme nothing moves, in any engine. `dist/*.d.ts` does not move.

Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. Grep that root, never just `net/sourceforge/plantuml/`.

## Starting state, measured 2026-12-22 on `d31bd81a9`

| What | Today |
|---|---|
| Named themes | `'dark'` swaps the base theme. `'sketchy'` and `'monochrome'` equal the default. An upstream name (`'cerulean'`) changes almost nothing: 28 of 29 probe documents drew as with no theme. |
| `Partial<Theme>` | Merged over the built theme (`build-theme.ts`, Stage 4). 45 of 132 probed fields changed none of 7 probe documents, among them `elements.component`, `elements.participant` and every `json.*` field. `colors.border` reached class, state and activity only; `colors.text` class only. |
| D4 probe | `skinparam mode dark` + `<style> arrow { LineColor red }` + any caller theme: links draw `#E7E7E7`, not red. |
| Config lines written into the source | `mode dark`, `monochrome true`, `root { BackGroundColor }` and `root { LineColor }` match the jar's `-config` render at 0 diffs on class, activity, state, description and sequence, except `codeLine` (D1). |
| Tier users | 4 core modules, 6 description, 6 state, 12 class, plus the helpers in `class-image-{style,fonts}.ts`. |
| Gates | See the pre-flight at the end of [decisions.md](decisions.md). |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch leaves **one commit** on the mission base sha named in the execution prompt, and tags
  `caller-theme-config/pre-squash`. Never push: the user reviews, signs and pushes.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: config lines](batch-1/overview.md) | T1, T2, T3, T4, T5 | [x] |
| [2: retire the tier](batch-2/overview.md) | T6, T7, T8, T9 | [x] |
| [3: fitness test, docs](batch-3/overview.md) | T10 | [x] |
| [exit](batch-exit/overview.md) | T11 | [x] |
| [squash](batch-squash/overview.md) | T12 | [x] |

Gates, measurement commands and the steps every task follows are in [task-contract.md](task-contract.md).

## Stop conditions (halt, journal, report)

1. A render with no caller theme changes in any engine, and you cannot fix it at its origin.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D8. Amend `decisions.md` with the date, then halt.
5. `dist/*.d.ts` changes, or a new dependency is needed.
6. A fix needs a write outside this repository.
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.
8. An unmapped field (D4) stops reaching an element it reaches today. Choosing its new path is the maintainer's call.

## Push-forward (decide, journal, continue)

- Change a file outside a task's write-set, inside this repository, when the work needs it.
- A caller-themed render changes: expected. It is right when it equals the same lines written in the source (D8).
- Move a field between field-map tables when its handler or the Java says so. Quote the line. Moving one *to* the unmapped
  table also goes in the T11 list.
- Rewrite a test that asserts the old precedence (caller over document) or a retired helper, against the ruling.
- Written lines already differ from the jar without any caller theme (`!theme sketchy` does on class, activity, state and
  description): not this mission's defect. Search open issues, then file or comment.
- File a separable residual with its measurement and `file:line`: `queue:held` + `parity` + `Blocked by #N.` when an open
  umbrella owns the mechanism, else `queue:ready` + `parity`.
- Rerun a timed-out test or survey at lower load before you call it a finding.

## Blast radius

- **Data model:** none. **Service dependencies:** none. **Published API:** types unchanged; `RenderOptions.theme` changes
  behaviour as ruled on 2026-12-01.

| Files | Action | Task |
|---|---|---|
| `tests/fixtures/caller-theme/`, `tests/oracle/svg-conformance/caller-theme.authored.test.ts` | Create | T1 |
| `src/core/theme-config.ts`, its test; `BlockUmlBuilder.ts`, `preprocessor.ts`, `include-resolver.ts`, `src/index.ts`, `build-theme.ts`, `document-back-color.ts`, `style-element-scope.ts` | Create / Modify | T2 |
| `src/core/theme-config-{fields,graph,elements}.ts`, tests | Create | T3, T4 |
| `build-theme.ts`, `theme-config.ts`, `tests/integration/index.test.ts` | Modify | T5 |
| `src/diagrams/description/*` | Modify / Delete | T6 |
| `src/diagrams/state/*` | Modify / Delete | T7 |
| `src/diagrams/class/*` | Modify | T8 |
| `src/core/style-caller-{theme,tier,class-fields}.ts`, their tests | Delete | T9 |
| `tests/architecture/*-style-queries.test.ts`, `README.md`, `docs/catalog.md` | Modify | T10 |

## Done when

- [x] The D4 probe draws red links under `'dark'` and under any `Partial<Theme>`. (rows 11, 25)
- [x] A caller colour reaches an element whose document leaves it unset, in light and dark mode, in every engine. (rows 18, 25)
- [x] `theme-snapshot.mts compare` shows 0 differences with no caller theme, and the survey loses 0 conformant rows. (rows 41, 45)
- [x] `theme-snapshot.mts equal` shows 0 unexplained differences for the three named themes and the two partials. (rows 22, 45)
- [x] `callerThemeValue`, `elementsReplaced`, `style-caller-*.ts` and the dark caller path in
  `description/index.ts#layoutSync` are gone, and a fitness test keeps them gone. (rows 31 to 39, 42)
- [x] Every `Theme` field is mapped or on the unmapped list, checked by the type system; the list is on #312. (rows 18, 47)
- [x] `dist/*.d.ts` unchanged; `npm test`, `typecheck`, `lint`, `build` and `format:check` pass. (rows 40, 41, 44)

**Also here:** [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).
The existing `.claude/settings.autonomous.json` covers every command here and is deliberately not regenerated (the
SessionStart hook compares it with the live settings).

## Mission summary (2026-12-22)

**All 13 tasks are done.** The mission met two of its own stop conditions, and went on where the brief says halt:

- **Condition 8, ruled 2026-12-22.** `sequence.participantGap` and `activationWidth` had stopped reaching a sequence
  diagram nested in `{{ }}` (row 28). The maintainer ruled that they do reach it: D7 is amended, and the nested render keeps
  the fields no line can express (row 54).
- **Condition 4.** D2 was amended on the order of the lines (rows 14 and 24) without a halt.

T0 `86dbb9f9e`, T1 `c9e0264ab`, T2 `c28dc082c`, T3 `63b34dd9f`, T4 `2594adedd`,
T5 `4b7efdeb4` and `6c13eed33`, T6 `e3dd9340a`, T7 `aef0c5031` and `e2acee4a6`, T8 `d675667b2`, T9 `04f520da6`,
T10 `7ffa1cc45`, T11 the commit with this summary, T12 the squash. The history is under `caller-theme-config/pre-squash`.

Two reviews followed the squash: journal rows 50 to 54 and 55 to 59. The table shows the state after the second.

| Check | Result |
|---|---|
| `npm test` | 59,787 passed, 0 failed, in 2,638 files; coverage 97.43 / 93.57 / 97.83 / 98.36 |
| typecheck, lint, build, format:check | exit 0 |
| `dist/*.d.ts` | byte-identical to the base |
| Survey against `d31bd81a9` | 0 conformant rows lost, 0 verdicts moved, in 29 files |
| `compare`, no caller theme | 0 of 12,700 inputs moved |
| `equal`, five caller themes | 0 for the named ones; 79 and 49 for the partials, all documents that print their own source (0 with the same spelling). The review's stricter tool counts otherwise: journal rows 51, 52 and 58 |

**For review:** the lines `'dark'` and `'monochrome'` become (D3), nested diagrams getting only the `skinparam` lines (D7), and
the order of the lines (D2, amended). They are on #312 with the unmapped list, which asks what those fields should do.

**Follow-ups:** #402 handwritten, #403 dark mindmap and wbs, #404 `skinparam footbox`, #405 actor width on a class canvas; #313
can now delete the fields without a reader. #406 a class diagram with an SVG sprite crashes under `scale` or `dpi`, and so
under `!theme sketchy`. `theme.ts#darkTheme` is still reached when a host serves a theme file whose name is `dark`
(`theme.ts#resolveTheme`); otherwise only tests use it. Three published doc comments still
name deleted modules, because the d.ts could not move here.
