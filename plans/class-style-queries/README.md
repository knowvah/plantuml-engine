# class-style-queries (csq)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** #308, step 4 of 4 of umbrella #222. Planned unattended on 2026-12-21 at `feature/parity-queue` `34f93478c`
(equal to `origin/main`; steps 1 to 3 and the class model, #311, are merged).
**Worked examples:** `plans/description-style-queries/` (step 3) and `plans/state-style-queries/` (step 2).

## Objective

Upstream's class images merge their own style query when they draw. The port resolves most class styles once per
diagram, into flat `Theme` fields and `*ByStereo` maps, and reads those from the sizer and the renderer. That loses each
element's own builder, the order of declarations, and every property that has no field. After this mission:

- Each class-diagram element reads the merged style of its upstream query, on the builder upstream uses for it. The table
  in [decisions.md](decisions.md#upstream-query-sites) lists every query site and its builder.
- The class parse executes `skinparam` and `<style>` in source order on the diagram's skin param, as description does.
- `skin <name>` replaces `plantuml.skin` for every class element (`TitledDiagram.java:159-182`).
- The class cascade files are gone, a fitness test keeps them gone, and `RenderOptions.theme` keeps the reach it has
  today (D4). `dist/*.d.ts` does not move.
- Members #220, #255, #258 and #261 pass, except for the parts D7 assigns to other issues.

Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. Grep that root, never just `net/sourceforge/plantuml/`.

## Starting state, measured 2026-12-21 on `34f93478c`

| What | Today |
|---|---|
| Builder | `class-page-finish.ts#pageDiagramFactory` gives each page's skin param a style dispatch, but the parser never executes it or calls `setSkinParamUsed`. `entity.getCurrentStyleBuilder()` therefore answers the bare skin. The issue's 2026-12-04 comment ("empty style dispatch") is partly out of date. |
| Annotators | `class/index.ts#layoutSync` runs six, on `services.styleBuilder` (the diagram's last builder). Only `annotateUSymbolTitleStyles` reads the builder at the element's position. |
| Dark mode | `layout-services.ts:39-41` answers no builder under `skinparam mode dark`, so class falls back to the flat theme there. |
| Pages | `src/index.ts:283` scopes only description to its first page, so a page-2 `skinparam` reaches class page 1. |
| Theme reads in `src/diagrams/class` | 697, by the batch-close command in the task contract. |
| Tests | Lint 0. `npm test`: 59,098 passed; 3 timed out under load and pass on rerun (pre-flight in decisions.md). |
| Survey | class 874 rows (873 conformant; `vanadi-41-geru001` is a structural match), object 81/81. |

Members and probes that differ from the jar today (`compareSvg` diffs). All the others are at 0:

| Owner | Row and diffs |
|---|---|
| #220 | `m220_skinparam_order` 1, `m220_border` 3, `p_header_stereo` 4 |
| #255 | `m255_font_name` 1, `m255_attr_name` 2, `m255_font_size` 84, `m255_font_style` 1, `m255_adaml_example` 491 (D7) |
| #258 | `debug_class` 2, `debug_object` 42, `debug_map` 19, `debug_rich` 154, `rose_object` 42, `rose_rich` 108, `rose_state` 4, `sonyxperiadev_rich` 2 (all prefixed `m258_`) |
| #261 | `m258_sonyxperiadev_state` 1, `m261_class_fontname` 3, `m261_class_linestyle` 3 |
| step 4 itself | `p_tag_all_class` 181, `p_link_tag` 129, `p_package_tag` 20, `p_lollipop_assoc` 8, `p_header_tag` 4, `p_generic_tag` 2, `p_mixing_roundcorner` 2, `p_style_after` 1, `p_newpage` 1 |
| #305 | `p_elk` 27: the port refuses a stereotyped package under ELK (`class-elk-adapter.ts:357`) |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch leaves **one commit** on the mission base sha named in the execution prompt, and tags
  `class-style-queries/pre-squash`. Never push: the user reviews, signs and pushes.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: snapshot, builders, fixtures](batch-1/overview.md) | T1, T2, T3 | [x] |
| [2: core query sites](batch-2/overview.md) | T4, T5 | [x] |
| [3: class leaves](batch-3/overview.md) | T6, T7, T8 | [x] |
| [4: the other leaves](batch-4/overview.md) | T9, T10 | [x] |
| [5: groups and links](batch-5/overview.md) | T11, T12, T13 | [x] |
| [6: state residuals](batch-6/overview.md) | T14 | [x] |
| [7: retire the cascades](batch-7/overview.md) | T15, T16 | [x] |
| [exit](batch-exit/overview.md) | T17 | [x] |
| [squash](batch-squash/overview.md) | T18 | [x] |

Gates, measurement commands and the steps every task follows are in [task-contract.md](task-contract.md).

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state the mechanism with upstream
   `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D7. Amend `decisions.md` with the date, then halt.
5. `dist/*.d.ts` changes, or a new dependency is needed.
6. A fix needs a write outside this repository.
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.
8. A caller-theme render (snapshot modes 2 to 5) changes on an element whose default render (mode 1) did not, and
   neither D4 nor `elementsReplaced` (#312) explains it.

## Push-forward (decide, journal, continue)

- Change a file outside a task's write-set, inside this repository, when the work needs it.
- Fix a core method that disagrees with the Java once class reaches it. Quote the line and check the engines sharing it.
- Rewrite a unit test that asserts a retired helper or field, against the query, keeping values the jar agrees with.
- Split a task when the complexity hook or the snapshot needs it, with one commit per green step.
- Add probes for a style branch you touch, each with its jar oracle, to `tests/fixtures/class-style/`.
- File a separable residual with its measurement and `file:line`: `queue:held` + `parity` + `Blocked by #N.` when an open
  umbrella owns the mechanism, else `queue:ready` + `parity`. Search open issues first.
- File a question only the maintainer can answer as `needs-ruling` (or comment on #312/#313 when it is theirs), leave
  those rows as they are, and continue.
- Rerun a timed-out test or survey at lower load before you call it a finding.

## Blast radius

- **Data model:** none. **Service dependencies:** none. **Published API:** `dist/*.d.ts` stays byte-identical; the class
  theme fields stay declared, and only a caller's theme sets them once build-theme stops (D4).
- **Behaviour:** without a caller theme, only member and probe rows move, each toward the jar.

| Files | Action | Task |
|---|---|---|
| `src/core/style/parse-style.ts` (lifted from `description/parse-style.ts`), `class/{parser,class-page-finish,class-parse-entities,index}.ts`, `src/index.ts` | Create / Modify | T2 |
| `tests/fixtures/class-style/`, `tests/oracle/svg-conformance/class-style.authored.test.ts` | Create | T3 |
| `src/core/svek/image/EntityImage{Class,ClassHeader,Object,LollipopInterface,Association,AssociationPoint}Style.ts`, `src/core/svek/KalStyle.ts` | Create | T4, T5 |
| `src/core/svek/image/EntityImage{Map,Json,EmptyPackage}.ts`, `src/core/skin/VisibilityModifier.ts` | Modify | T5 |
| `src/diagrams/class/*`: about 79 files read style-family theme fields | Modify | T6 to T13 |
| `src/diagrams/state/{state-box-style,state-pseudo-style,renderer-pseudostate}.ts` | Modify | T14 |
| `src/core/style-cascade-class*.ts`, `style-cascade-visibility-icon.ts`, `style-map-theme.ts`, `build-theme.ts`, `skinparam-supersedes-cascade.ts` | Delete / Modify | T15 |
| `tests/architecture/{class-style-queries,cuca-model-class}.test.ts` | Create / Modify | T16 |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json`, `cuca-fork-pin.json` | Modify | as they drift |

## Done when

- [x] Every class-diagram element reads its upstream query on its upstream builder. The fitness test pins that the cascades
  stay deleted, which modules read the theme and that none builds its own query; the authored gate is the evidence for the
  builder each element reads.
- [x] The class cascade files are gone (D3 names the writers that stay, and why).
- [x] #220, #255, #258 and #261 pass their done-when, or the residual is on the issue D7 names (#255: #217 and #399; #258: #304).
- [x] The snapshot shows 0 unexplained differences in five modes.
- [x] 0 conformant rows lost in any engine, `dist/*.d.ts` unchanged, no new cuca-layer fork.
- [x] #222, #308, the four members, #312 and #313 carry the result.
- [x] `npm test`, `typecheck`, `lint`, `build` and `format:check` pass.

**Also here:** [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).
The existing `.claude/settings.autonomous.json` covers every command here and is deliberately not regenerated (the
SessionStart hook compares it with the live settings).

## Mission summary

Finished 2026-12-21. All 19 tasks (T0 to T18) are done and none is blocked. The per-task commits are under the tag
`class-style-queries/pre-squash`.

| Batch | Commits |
|---|---|
| 0, 1 | brief `e5a33b275`; T1 `0df1c115b`, T2 `25fedd2e6`, T3 `003b21b7b`; closed `96a6a87eb` |
| 2, 3 | T4 `7b153d8e9`, T5 `f2fb46c11`; T6 `f52554695`, T7 `a9293f919`, T8 `ba90f59df`; closed `705c62ffe` |
| 4 | T9 `0b7949d16`, T10 `93617860c`; closed `bbf24909c` |
| 5 | T11 `f2ab3f5b8`, T12 `ba5a327e0`, T13 `e8967cd04`; closed `2fe66e941` |
| 6, 7 | T14 `02b573497`, closed `d4f0a3482`; T15 `3790da61e`, T16 `9b98498f3`; closed `39279f25f` |

**Gates on the final source (`9b98498f3`).** `npm test`: 59,456 passed, 0 failed, coverage 97.39 / 93.39 / 97.78 / 98.32.
Typecheck, lint, build and format:check pass. Both `dist/*.d.ts` files equal the base. `npm run codeql` was not run: it is
a step before opening a PR.

**Results**

- Survey: 0 conformant rows lost in any engine.
- Snapshot against T1, over the 2,332 inputs that existed then: 20 changed without a caller theme, 3 toward the jar, 17
  flat, 0 away. 14 more changed only under the `partial` theme (journal rows 5, 18 and 42).
- Authored rows: 214 of 219 match. The members' oracles were rendered again at the exit and equal the committed files.
- Theme reads in `src/diagrams/class`: 697 before, 625 after. The cuca fork pin only lost entries.

**Open rows**

| Row | Diffs | Waits on |
|---|---|---|
| `m255_adaml_example` | 442 | #217, #399 |
| `m258_debug_rich`, `m258_sonyxperiadev_rich` | 36, 1 | #304 |
| `p_elk` | 27, and 2 comments | #305 |
| `p_relative_texts_dark` | 2 | #302 |

**For review**

- D3's amendment: `src/core/style-caller-class-fields.ts` fills the class theme fields when a caller sets
  `colors.elements`. It goes with #312.
- Journal row 42: two inputs that move only under a caller's theme.

**Follow-ups filed:** #399 (`skinparam padding`), #400 (generic after a quoted display name), #401 (a relative `FontColor`
in state).
