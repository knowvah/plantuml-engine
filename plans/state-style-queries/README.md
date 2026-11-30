# state-style-queries (ssq)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #306 (umbrella #222, step 2 of 4: state). Planned unattended on 2026-11-28 at
`feature/parity-queue` `eb413fb99`. Description (#307) and class (#308) are the next steps; they are already filed.

## Objective

Upstream's state images read their style when they draw: `StyleBuilder#getMergedStyle(query)` on the diagram's
current builder, with the query each image names. The port resolves those styles once into the per-diagram `Theme`
(`src/core/style-cascade-state.ts`, the state rows of `style-map-theme.ts` and of the element buckets, the flat
`state*ByStereo` maps) and the state renderer reads the theme. That loses the element's own stereotype, declaration
order and every property the theme has no field for. Move state onto per-element queries, so that:

- `StateDiagram`'s skin param answers `getCurrentStyleBuilder()` with the document's own builder, built from the
  block's `skinparam`/`<style>` declarations as upstream's commands mute it (D2). Today it is a `SkinParamFresh`.
- Each state image's style is the merged style of its upstream query, read through the projected `State.entity`
  (`entity.getStereotype()`, `entity.getColors()`, `entity.getSkinParam().getCurrentStyleBuilder()`):
  - `EntityImageStateCommon.STYLE` = `StyleQueries.STATEDIAG_STATE` plus `name` / `description` / `body`
    (`EntityImageStateCommon.java:63,91-108`);
  - `EntityImagePseudoState` = `StyleQueries.DIAMOND.add(styleName)` with the implicit `history` stereotype, and
    `EntityImageDeepHistory`'s own (`EntityImagePseudoState.java:72-94`, `EntityImageDeepHistory.java:48`);
  - the start/end circles, the choice diamond and the fork/join bar, by their own images;
  - `Cluster.getDefaultStyleDefinition` = `STATEDIAG_STATE_GROUP` for a composite (`Cluster.java:288-298`);
  - `SvekEdge`'s arrow style `{root, element, stateDiagram, arrow}.withStereotype` for a transition and its label
    (`SvekEdge.java:816-821`, `GraphvizImageBuilder.java:234-235`), and `EntityImageTransitionLabel`'s for a
    node-style label (`EntityImageTransitionLabel.java:65-70`).
- `CommandCreateState` and `CommandCreatePackageState` build a core `Stereogroup`: several `<<…>>` groups, inner
  colours merged into the entity's `Colors`, the leaf type read from it (`CommandCreateState.java:230`). The
  single-group `STEREO_OPT` goes.
- The state cascade writers and their readers are gone. `RenderOptions.theme` keeps the reach it has on a state
  diagram today (D4), and `dist/*.d.ts` does not move.

Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. The images: `sourceforge/plantuml/svek/image/
EntityImage{State,State2,StateCommon,StateEmptyDescription,StateBorder,PseudoState,DeepHistory,CircleStart,
CircleEnd,Branch,SynchroBar,TransitionLabel}.java`, `svek/Cluster.java`, `svek/SvekEdge.java`,
`statediagram/command/CommandCreate{State,PackageState}.java`, `stereo/Stereogroup.java`, `style/StyleQueries.java`.

## Starting state, measured 2026-11-28 on `eb413fb99`

| What | Today |
|---|---|
| Skin param | `createStateDiagram` passes `new SkinParamFresh(undefined, options)` (`StateDiagram.ts:312`, cms D2). Nothing reads an entity's builder. |
| Theme reads in `src/diagrams/state` | ~260 sites in ~40 files. Buckets: `STATE_NAME` 14, `STATE_DESCRIPTION` 10, `STATE_ARROW` 8, `STATE_HISTORY` 5, `STATE_BODY` 5, `STATE_NOTE` 5, `STATE_LINK_NOTE` 5, circle start/end 4+4, choice diamond 4, choice 2, activity bar 3. Graph fields: `stateBackgroundColorByStereo`, `stateFontColorByStereo`, `stateFontSizeByStereo`, `stateBorderColorByStereo`, `stateArrowLineColor`, `stateArrowHeadColor`, `stateArrowTagCascade`, `stateArrowLineThickness`, `stateLineThickness`, `stateCircleStart/EndLineThickness`, `stateRoundCorner`, `stateCascadeRoundCorner`, `stateName/DescriptionHyperlink*`, `stateNameHorizontalAlignment`, `arrowThickness`, `arrowFont*`. |
| Writers | `src/core/style-cascade-state.ts` (102 lines), the state part of `style-map-theme.ts` (202), the `STATE_*` rows of `style-cascade-class-snames.ts` and of the element-scope signature table, the `state*ByStereo` skinparam handlers in `src/core/skinparam*.ts`. |
| Core query sites | `StyleQueries.STATEDIAG_STATE{,_GROUP,_NAME}` ported (`StyleQueries*.ts:160-162`). `src/core/svek/image/EntityImageState.ts` carries part of `EntityImageStateCommon` (activity-legacy uses it). No core `EntityImagePseudoState`, `EntityImageDeepHistory`, `EntityImageStateEmptyDescription`. `Stereogroup` in `src/core/stereo/Stereogroup.ts` (sie T17), used by activity only. |
| Caller theme | `theme: 'dark'` changes a state diagram's strokes (`#181818` → `#CCC`) and background; `chen` and `activity-legacy` ignore it (probe 2026-11-28, `dist/plantuml-engine.js`). `build-theme.ts:212-215`: a caller `Partial<Theme>` "wins over everything". |
| Members | `scripts/oracle-render.sh` + `plans/hidden-note-host/measurements/measure.mts`: #292 repro 1 diff (`font-weight`); #238 repro 9, inline form 3; #244 `name_description_body` 57 (height 182 vs 184); #243 `history_inline_color` 22, `inline_stereotype_style` 6 (the port draws an error page); also `history_deep_class` 2, `history_in_composite` 1, `history_style_all_forms` 8. The six group2681 fixtures are not in `tests/fixtures/` yet. |
| State survey | 299 rows in `test-results/dot-cache/state`: 297 conformant, 2 diverged (`parity-state.json`). |
| `dist/*.d.ts` | names every `state*` graph field (`stateBorderColorByStereo` at `:2582`, …). It must not move (stop condition 5). |

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at the mission base.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `state-style-queries/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- **The SVG snapshot (D5) after every task from T4 on:** 0 differences, or each one journaled with upstream
  `file:line`, on a row the authored gate shows moving toward the jar.
- **The authored state gates after every task that changes rendering:** `npx vitest run tests/oracle/svg-conformance`
  (`.agent-notes/cms-T5.md`: the corpus survey does not cover them).
- A task that retires or adds a cuca-layer fork regenerates `tests/architecture/cuca-fork-pin.json` with
  `npx tsx scripts/update-cuca-fork-pin.ts` **in the same commit**, and the diff may only remove entries.
- **`dist/*.d.ts` after every build:** `cmp` against `/tmp/ssq-base-dts/` (T0). The JSDoc of `src/core/theme*.ts`,
  `build-theme.ts` and `style-cascade-class-snames.ts` reaches the d.ts (sie journal 26): leave those comments alone.
- New exports need `npm run catalog` (drift-gated). Run `npm run parity:dashboard` at every batch close.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC / CCN 10 / 5 params.
- `npm run svg:survey` takes about 16 minutes at normal load. Run it in the background and wait on a marker in its log.
  At load above ~20 it times out whole worker blocks: rerun with `SVG_PARITY_TIMEOUT_MS=240000
  SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **SVG snapshot:** `npx tsx plans/state-style-queries/measurements/svg-snapshot.mts capture /tmp/ssq-svg-base`
  (T2, once) and `npx tsx plans/state-style-queries/measurements/svg-snapshot.mts compare /tmp/ssq-svg-base` (every
  task from T4). If `/tmp/ssq-svg-base` is gone, recapture it with a clean tree: `git checkout <T2 sha> -- src`,
  capture, then `git checkout HEAD -- src`.
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Authored rows:** `npx tsx plans/hidden-note-host/measurements/measure.mts tests/fixtures/state-style /tmp/ssq.json`.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   upstream `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt. Example: the document builder D2
   builds at parse time answers a merged style that `currentStyleBuilderOf(pre)` does not, for a reason not in
   upstream's code.
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.
8. A caller-theme render (D5 modes 2-5) changes on an element whose default render (mode 1) did not.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- A core method that disagrees with upstream once state reaches it. Fix the core port to the Java, quote the line,
  and check the engines that share it with the survey. Journal it.
- A unit test that asserts a retired helper or theme field. Rewrite it against the query, asserting the same values
  where the jar agrees, and journal each one.
- A row that moves **toward** the jar. Pin it, and journal which member issue it belongs to.
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #<umbrella>.` when an open umbrella owns its mechanism, else `queue:ready` + `parity`), with the
  measurement and `file:line`, and continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the snapshot needs it; one commit per green step.
- Author extra `.puml` probes for a style branch you touch (each with its oracle from `scripts/oracle-render.sh`);
  add them to `tests/fixtures/state-style/` so the gate and the snapshot cover them.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Rerun a timed-out vitest or survey at lower load before you call the timeout a finding.

## Blast radius

- **Data model / API:** `dist/*.d.ts` byte-identical. `RenderOptions.theme` keeps its reach on state (D4). The
  `state*` graph fields stay declared; build-theme stops writing them (D4).
- **Dependencies:** nothing new.
- **Behaviour:** without a caller theme every state row stays identical except the member and probe rows, which move
  to the jar (D5). Other engines do not move: the shared writers they read stay.

| File | Action | Task |
|---|---|---|
| `src/diagrams/state/StateDiagram.ts`, `parser.ts`, a core style-dispatch module (D2), `tests/unit/state/state-skin-param.test.ts` | Modify / Create | T1 |
| `plans/state-style-queries/measurements/svg-snapshot.mts` | Create | T2 |
| `tests/fixtures/state-style/*`, `tests/oracle/svg-conformance/state-style.authored.test.ts` | Create | T3 |
| `src/diagrams/state/{state-commands-declarations,state-entity-position,state-pseudokind}.ts` | Modify | T4 |
| `src/core/svek/image/{EntityImageStateCommon,EntityImagePseudoState,EntityImageDeepHistory}.ts`, `src/core/svek/Cluster.ts`, the D4 helper | Create / Modify | T5 |
| `src/diagrams/state/{renderer-pseudostate,state-pseudokind}.ts`, the circle/choice/bar readers | Modify | T6 |
| `src/diagrams/state/{state-render-colors,state-bucket-colors,renderer-box,renderer-box-zones}.ts` | Modify | T7a |
| `src/diagrams/state/{state-sizing,state-leaf-node,layout,layout-ink-extent}.ts` | Modify | T7b |
| `src/diagrams/state/{state-composite-pass,state-composite-cluster,renderer-composite-box,renderer-composite-title,renderer-frame-cluster,state-composite-sizing}.ts` | Modify | T8 |
| `src/diagrams/state/{state-link-style,state-renderer-transitions,state-label-style,state-transition-label-node,state-dot-graph}.ts` | Modify | T9 |
| `src/core/style-cascade-state.ts`, state parts of `style-map-theme.ts` and the skinparam/scope writers, `state-geo-types.ts` colour fields, `tests/architecture/state-style-queries.test.ts` | Delete / Modify / Create | T10 |
| `tests/unit/state/*.test.ts` that assert a retired field | Modify | as found |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json`, `cuca-fork-pin.json` | Modify | every task / batch close |

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: skin param, snapshot, member fixtures](batch-1/overview.md) | T1, T2, T3 | [x] |
| [2: Stereogroup in the state commands (#243)](batch-2/overview.md) | T4 | [x] |
| [3: core query sites, pseudostates (#238)](batch-3/overview.md) | T5, T6 | [x] |
| [4: state boxes and composites (#244)](batch-4/overview.md) | T7a, T7b, T8 | [x] |
| [5: transitions (#292), retire the cascade](batch-5/overview.md) | T9, T10 | [x] |
| [exit](batch-exit/overview.md) | T11 | [x] |
| [squash](batch-squash/overview.md) | T12 | [x] |

## Done when (step 2 of #222)

- [x] `StateDiagram`'s skin param answers the document's builder, and every state image's style is the merged style of
      its upstream query, read through `State.entity` (no `STATE_*` bucket, no `state*` graph field read in
      `src/diagrams/state`, except the D4 caller tier and the note buckets D1 leaves to #304).
- [x] `src/core/style-cascade-state.ts` is gone; `tests/architecture/state-style-queries.test.ts` keeps it that way.
- [x] State commands build a `Stereogroup`; `STEREO_OPT` is gone.
- [x] Members #292, #238, #244 and #243 pass their done-when (the repros, the six group2681 fixtures, the authored
      probes), pinned at zero in `state-style.authored.test.ts`.
- [x] The SVG snapshot shows 0 unexplained differences in all five modes against T2's capture.
- [x] 0 conformant losses in every engine, base survey against final survey; every DOT-parity gate stays EQUAL;
      `dist/*.d.ts` unchanged; no new cuca-layer fork.
- [x] #222 and the members carry the status comment; the D4 field question is filed (T11).
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

## Documents

- [decisions.md](decisions.md): D1 to D6, operational readiness, pre-flight.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `python3`, `scripts/oracle-render.sh`, `git`, `gh`). It is deliberately not regenerated: the
SessionStart hook compares it with the live `.claude/settings.json`.

## Mission summary (2026-11-28)

**Tasks:** T0-T11 done (T7a+T7b as one commit, push-forward). T2 ran before T1 so the snapshot base is the pure base.
Subagents (typescript-pro, foreground): T7 (+ its class-leaf follow-up), T8, T9, T10; every claim re-measured.

**Pre-squash shas** (tag `state-style-queries/pre-squash`): brief `628b8b1ec`; batch closes b0 `85d2e92f5`,
b1 `d2615c8ee`, b2 `310215f35`, b3 `d27ccb840`, b4 `6e9c6daf2`, b5 `80962d693`; tasks T2 `0153bb15c`, T1 `936361fe3`,
T3 `d4f5853fc`, T4 `baca81839`, T5 `ef149f08b`, T6 `79377c305`, T7 `edebd6cc9`, T8 `f6aedc9c9`, T9 `e49724347`,
T10 `c7d49045d`; fixes `b688a5c95`, `338df06af`, `35e5e1471`.

**Gates (exit):** `npm test` 2406 files passed / 1 skipped, 51,872 tests, coverage 97.00/92.59/97.51/98.03;
typecheck, lint, build, format clean; `dist/*.d.ts` byte-identical; survey vs `eb413fb99` 0 lost in every engine (gain:
`unknown/zinano-86-zeke427`); state-style gate 26/26 ZERO; snapshot: only member/probe rows moved, all to 0, no corpus
row, caller modes only where mode 1 moved.

**Members:** #292, #238, #244, #243 pass their done-when (pinned ZERO).

**Decisions flagged for review:** D2's dispatch location (`src/core/style/style-dispatch.ts`, moved from list-sprite);
D4's caller tier (`src/core/style-caller-theme.ts`) and its 2026-11-28 addendum (`elementsReplaced`, #312); the retired
signed accepted-divergence entry for zinano (journal 18); the entity-less fallback kept for class (journal 35, D1).

**Follow-ups:** #312 and #313 (needs-ruling); per-stereotype `Shadowing` on boxes/clusters, `strictUml` cluster radius,
zone `FontStyle`, leaf/composite text alignment and `wrapWidth` still on the old paths (no gate row; journal 32, 34);
`theme-graph-colors-c.ts:34,39` JSDoc names the deleted cascade (with #313); the engine style-dispatch copies
(`.agent-notes/ssq-T1.md`); `style-cascade-class-state-leaf.ts` retires with #308.
