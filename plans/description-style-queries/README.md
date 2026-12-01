# description-style-queries (dsq)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** umbrella #222, step 3 of 4: description, filed as #307. Planned unattended on 2026-11-30 at
`feature/parity-queue` `2f507e3b9` (equal to `origin/main`; steps 1 and 2 merged). Class (#308) is step 4.
**Worked example:** `plans/state-style-queries/` (step 2). Read its decisions D2-D5 and journal rows 25, 29, 32 and
35 before T1: they are the lessons this brief builds on.

## Objective

Upstream's description images merge their own style query when they draw, on the entity's own builder
(`EntityImageDescription.java:142-177`, `Entity.java:760-773`, `Cluster.java:310-320,387-392`,
`ClusterHeader.java:142-165`, `SvekEdge.java:816-821,874-876`). The port is half way there: the description-divergence
drive already stores `node.entityStyle` and `link.arrowStyle` (`description-entity-style.ts`), but every reader then
falls back to the per-diagram `Theme` (`resolveElementPaint`, `resolveElementShadowing`, `elements[...]` buckets,
`descriptionCascadeArrowColor`, `descriptionArrowTagCascade`, …), and a cluster never reads its own style's
`Shadowing` (#250). Move description onto per-element queries, so that:

- Each description element reads its style through the core port of the upstream method that names it, on
  `node.entity.getCurrentStyleBuilder()`, with `entity.getStereotype()` and `entity.getColors()` (D2, D3):
  - leaves: `EntityImageDescription`'s `styleTitle`/`styleStereo`/`style` (`EntityImageDescription.java:142-177`),
    each `.eventuallyOverride(colors)` where upstream calls it;
  - groups: `Cluster#getStyle` (`Cluster.java:387-392`; `getDefaultStyleDefinition` is already core) and
    `ClusterHeader#getStyle` (`ClusterHeader.java:142-165,211-228`);
  - links: `SvekEdge#getDefaultStyleDefinition` (core since ssq T9) on the link's builder, and
    `GraphvizImageBuilder#getStyleArrowCardinality` (`GraphvizImageBuilder.java:124-130,237`).
- The class-A theme fallbacks (inventory: [decisions.md](decisions.md) "Starting inventory") are gone from
  `src/diagrams/description`, except the D4 caller tier and the note reads D1 leaves to #304.
- A cluster draws its own style's shadow: `Cluster.java:316-317` (`style.getShadowing()`), so member #250's
  fixtures match the jar.
- `src/core/style-cascade-description.ts` is gone, and a fitness test keeps it gone. `RenderOptions.theme` keeps the
  reach it has on a description diagram today (D4), and `dist/*.d.ts` does not move.

Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. Grep that root, never just `net/sourceforge/plantuml/`.

## Starting state, measured 2026-11-30 on `2f507e3b9`

| What | Today |
|---|---|
| Skin param | `DescriptionSkinParam` (`description-skin-param.ts`) already extends core `DispatchSkinParam` (cmde D3). Nothing to build. |
| Builder an element reads | `builderAt(node.styleGeneration)` (`description-entity-style.ts:185-200`), a count of `<style>` blocks before the line, not `entity.getCurrentStyleBuilder()` (core `Entity.ts:470`). Stereotype from `rawStereotypeLabels(node.stereotype)`, not `entity.getStereotype()`. |
| Theme reads in `src/diagrams/description` | 144 (`grep -c "theme\.\|_BUCKET\|ByStereo"`, summed). About 45 class A (style-derived), the rest skinparam settings (B), notes (C) or the background. |
| Writers | `src/core/style-cascade-description.ts` (39 lines: `descriptionCascadeArrowColor`, the style half of `descriptionArrowTagCascade`); shared element-bucket writers in `style-map-element.ts`/`style-map-theme.ts` (class and others still read them: they stay, D1). |
| Core query sites | `Cluster.getDefaultStyleDefinition` (`src/core/svek/Cluster.ts:314`), core `ClusterHeader`, `SvekEdge.getDefaultStyleDefinition`, `linkStylesOf` (`style/style-reads.ts`). Core `EntityImageDescription.ts` has no style part (its doc: "needs the unported `Style` system"); core `Cluster#getStyle` is unported. |
| `Stereogroup` | Not used by upstream's description commands (`grep -rl Stereogroup` under the upstream root: activity3, state, `StereotypePattern` only). Nothing to port (D1). |
| Caller theme | Probe (`dist/plantuml-engine.js`, a package/component/actor/usecase source): `theme: 'dark'` changes only the background; a `Partial<Theme>` with `colors.border`/`text` changes nothing; one with `colors.elements.package`/`graph.packageBackground` changes the cluster fill; `sketchy` and `fontSize` change nothing. Leaves and links already read their own style. |
| Member #250 | `scripts/oracle-render.sh` + `measure.mts` on upstream `vega/stdlib/`: `archimate_deployment` 9 diffs, `azure_simple` 4, `Archimate-Elements` 864 (the issue says "part"); first diff on both small rows is `svg/defs[1][childCount]` 0 vs 1 (the shadow filter). |
| Survey | component 276 rows (272 conformant, 4 diverged), usecase 94 (92, 1 diverged, 1 oracle-error), c4 11 (10, 1 diverged). |
| `dist/*.d.ts` | names `descriptionCascadeArrowColor` (`:3408`) and `descriptionArrowTagCascade` (`:3413`). It must not move (stop condition 5). |

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at the mission base.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `description-style-queries/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- **The SVG snapshot (D5) after every task from T4 on:** 0 differences, or each one journaled with upstream
  `file:line`, on a row the authored gate or `toward-jar` shows moving toward the jar.
- **After every task that changes rendering, run `npx vitest run tests/oracle/svg-conformance` whole**, not only the
  description-style gate (ssq journal 29: goldens and fork pins live there).
- **Unit tests for every engine that shares a touched core file** (`tests/unit/class`, `tests/unit/core`): the snapshot
  only covers description-routed inputs (ssq journal 35).
- A task that retires or adds a cuca-layer fork regenerates `tests/architecture/cuca-fork-pin.json` with
  `npx tsx scripts/update-cuca-fork-pin.ts` **in the same commit**; the diff may only remove entries.
- **`dist/*.d.ts` after every build:** `cmp` against `/tmp/dsq-base-dts/` (T0). The JSDoc of `src/core/theme*.ts`,
  `build-theme.ts` and `style-cascade-class-snames.ts` reaches the d.ts: leave those comments alone.
- New exports need `npm run catalog` (drift-gated). Run `npm run parity:dashboard` at every batch close.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC / CCN 10 / 5 params.
- `npm run svg:survey` takes about 16 minutes at normal load. Run it in the background and wait on a marker in its
  log. At load above ~20, rerun with `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4` before you call a timeout
  a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **SVG snapshot:** `npx tsx plans/description-style-queries/measurements/svg-snapshot.mts capture /tmp/dsq-svg-base`
  (T2, once) and `... compare /tmp/dsq-svg-base` (every task from T4). If `/tmp/dsq-svg-base` is gone, recapture with a
  clean tree: `git checkout <T2 sha> -- src`, capture, then `git checkout HEAD -- src`.
- **Toward the jar:** `npx tsx plans/description-style-queries/measurements/toward-jar.mts <prev-capture>` (T2 writes
  it from `plans/state-style-queries/measurements/toward-jar.mts`).
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Authored rows:** `npx tsx plans/hidden-note-host/measurements/measure.mts tests/fixtures/description-style /tmp/dsq.json`.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   upstream `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt. Example: `entity.getCurrentStyleBuilder()`
   answers a merged style that `builderAt(node.styleGeneration)` does not, for a reason not in upstream's code (T1).
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.
8. A caller-theme render (D5 modes 2-5) changes on an element whose default render (mode 1) did not, and the D4
   addendum mechanism (`elementsReplaced`, #312) does not explain it.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- A core method that disagrees with upstream once description reaches it. Fix the core port to the Java, quote the
  line, and check the engines that share it (survey, `tests/unit/core`, `tests/unit/class`). Journal it.
- A unit test that asserts a retired helper or theme field. Rewrite it against the query, asserting the same values
  where the jar agrees, and journal each one.
- A row that moves **toward** the jar. Pin it, and journal which member issue it belongs to.
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #222.` when an open umbrella owns its mechanism, else `queue:ready` + `parity`), with the measurement and
  `file:line`, and continue.
- A question only a maintainer can end: file a `needs-ruling` issue (or comment on #312/#313 when it is theirs), leave
  those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the snapshot needs it; one commit per green step.
- Author extra `.puml` probes for a style branch you touch (each with its oracle from `scripts/oracle-render.sh`); add
  them to `tests/fixtures/description-style/` so the gate and the snapshot cover them.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Rerun a timed-out vitest or survey at lower load before you call the timeout a finding.
- Delegate a task to one `typescript-pro` subagent (foreground) and re-measure every claim it makes.

## Blast radius

- **Data model / API:** `dist/*.d.ts` byte-identical. `RenderOptions.theme` keeps its reach on description (D4). The
  `description*` graph fields stay declared; build-theme stops writing `descriptionCascadeArrowColor` (D4).
- **Dependencies:** nothing new.
- **Behaviour:** without a caller theme every description row stays identical except member and probe rows, which
  move to the jar (D5). Other engines do not move: the shared writers they read stay (D1).

| File | Action | Task |
|---|---|---|
| `src/diagrams/description/{description-entity-style,parser,parse-state-entities,link-entities}.ts`, `tests/unit/description/description-entity-builder.test.ts` | Modify / Create | T1 |
| `plans/description-style-queries/measurements/{svg-snapshot,toward-jar,builder-equivalence}.mts` | Create | T1, T2 |
| `tests/fixtures/description-style/*`, `tests/oracle/svg-conformance/description-style.authored.test.ts` | Create | T3 |
| `src/core/svek/image/EntityImageDescription*.ts` (style part), `src/core/svek/Cluster.ts` (`getStyle`), `src/core/svek/ClusterHeader.ts`, `src/core/style/style-reads.ts` | Modify | T4 |
| `src/diagrams/description/{renderer-entity,description-entity-image,description-cluster-header,layout}.ts`, `description-entity-style.ts` | Modify | T5 |
| `src/diagrams/description/renderer-cluster.ts`, the cluster call sites in `description-elk-adapter.ts` | Modify | T6 |
| `src/diagrams/description/{renderer-edge,link-edge-attrs,description-elk-adapter,layout}.ts` | Modify | T7 |
| `src/core/style-cascade-description.ts`, its `build-theme.ts`/`style-map-theme.ts` call, `tests/architecture/description-style-queries.test.ts` | Delete / Modify / Create | T8 |
| `tests/unit/description/*.test.ts` that assert a retired fallback | Modify | as found |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json`, `cuca-fork-pin.json` | Modify | every task / batch close |

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: entity builder, snapshot, member fixtures](batch-1/overview.md) | T1, T2, T3 | [x] |
| [2: core query sites](batch-2/overview.md) | T4 | [x] |
| [3: leaves and clusters (#250)](batch-3/overview.md) | T5, T6 | [x] |
| [4: links](batch-4/overview.md) | T7 | [x] |
| [5: retire the cascade](batch-5/overview.md) | T8 | [x] |
| [exit](batch-exit/overview.md) | T9 | [x] |
| [squash](batch-squash/overview.md) | T10 | [x] |

## Done when (step 3 of #222, #307)

- [x] Every description element's style is the merged style of its upstream query, read through `node.entity` (its
      builder, stereotype and colours): no class-A theme read left in `src/diagrams/description` except the D4 caller
      tier and the note reads D1 leaves to #304, pinned by the fitness test's allowlist. (Journal 8, 9, 11, 13.)
- [x] `src/core/style-cascade-description.ts` is gone; `tests/architecture/description-style-queries.test.ts` keeps it
      that way. (Journal 13.)
- [x] Member #250 passes its done-when: `archimate_deployment`, `azure_simple` and their twins, the `Archimate-Elements`
      part #250 names, and `Shadowing true`/`false` stereotype-tag probes, pinned in `description-style.authored.test.ts`.
      (Journal 9.)
- [x] The SVG snapshot shows 0 unexplained differences in all five modes against T2's capture. (Journal 15.)
- [x] 0 conformant losses in every engine, base survey against final survey; every DOT-parity gate stays EQUAL;
      `dist/*.d.ts` unchanged; no new cuca-layer fork. (Journal 14, 15.)
- [x] #222, #307 and #250 carry the status comment; the D4 field question is on #313 (T9). (Journal 15.)
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass. (Journal 16, 17.)

## Documents

- [decisions.md](decisions.md): D1 to D6, the starting inventory, operational readiness, pre-flight.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `scripts/oracle-render.sh`, `git`, `gh`). It is deliberately not regenerated: the SessionStart
hook compares it with the live `.claude/settings.json`.

## Mission summary (2026-12-01)

- **Tasks:** T0-T9 done as planned (T2 before T1 per D6); T10 squashes. Pre-squash shas: T0 `b850d31c0`, T2 `2da19abf8`,
  T1 `34ec86f8a`, T3 `eb76d25b2`, batch 1 close `433471486`, T4 `0f203b9d4`, batch 2 close `29741c12b`, T5 `aba5916ae`,
  T6 `2c04ee60b`, batch 3 close `da95b3dba`, T7 `aced48dd1`, batch 4 close `1af686862`, T8 `a33906498`, batch 5 close
  `597c5414c`; tag `description-style-queries/pre-squash`.
- **Gates (batch 5 close):** `npm test` 2419 files / 52,016 tests, coverage 97.01/92.51/97.53/98.05; typecheck, lint,
  build, format:check 0; `dist/*.d.ts` byte-identical; every survey 0 lost (`verdict-diff.mjs 2f507e3b9`).
- **Result:** every description element reads its merged style through its entity or link; the cascade writer is gone
  with a fitness test; #250 fixed; #280's row and `arrow { MaximumWidth }` link wrapping fixed on the way; snapshot 12
  rows toward the jar, 0 away.
- **Decisions to review:** D2's entity-less fallback (hand-built ASTs keep the pre-dsq theme expressions); D4's caller
  tier, including the dark-mode rule (journal 8: a caller-themed `skinparam mode dark` document keeps the pre-dsq path,
  #312); the T7 wording deviation (journal 11: `descriptionArrowTagCascade` is read by the entity-less link fallback,
  there being no caller reach to keep); the sizer residuals (journal 8).
- **Follow-ups:** #324 (leaf sizer floor/separator, Blocked by #303), #325 (ELK clusters, Blocked by #305), #313 (the
  two description fields), #312 (dark-mode caller rows), #251 (Archimate-Elements).
