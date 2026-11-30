# Decisions (ssq)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #306 --branch feature/parity-queue` on 2026-11-28 at `eb413fb99`. Nobody
confirmed these; each records the rejected options and the evidence so the user can audit it.

### D1: State's style layer only; drawing classes, notes and other engines stay where they are

**Decision.** This mission moves the state engine's style reads onto per-element queries and gives state a
`Stereogroup` (#306). In scope: state boxes, composites, pseudostates, transitions and their labels, the state
cascade writers. Out of scope, each with its owner:
- porting the drawing classes themselves (`EntityImageState*`, `Cluster`, `ClusterHeader`): #302, #303. Only the
  *query* parts of those classes come into core here (D3);
- note styles (`STATE_NOTE_BUCKET`, `STATE_LINK_NOTE_BUCKET`): notes are layer #304;
- the JSON body (`TextBlockCucaJSon`, already core);
- the arrow-label font of class, description and activity. The #292 ruling asks every engine to read its own arrow
  style; state does here, description and class in #307/#308, and T11 files activity if a probe shows its
  `activityDiagram { arrow { … } }` font missing;
- the layout engine (#301): state layout keeps reading the AST, now with style-derived sizes.

**Rejected.** *All of #222's remaining engines at once:* the 2026-11-26 ruling orders one engine per mission.
*Moving notes too:* a note's style is drawn by `EntityImageNote`/`Opale`, whose re-mirror (#304) also changes its
geometry; doing half of it here would leave two note paths.

**Evidence.** #306's file list (no note file in it); #222 "Layers 5–7 … query styles through this engine";
`grep -c STATE_NOTE src/diagrams/state/*.ts` = 5 sites, all in `renderer-note.ts`/`state-note-layout.ts`.

### D2: State's skin param holds the document's builder, muted at parse time as upstream's commands mute it

**Decision.** `createStateDiagram` builds an `ISkinParam` whose `getCurrentStyleBuilder()` answers the builder that the
block's `skinparam` and `<style>` declarations produce, executed in source order during the parse
(`CommandSkinParam`, `CommandStyleMultilinesCSS`, `SkinParam.java:164-167`, `CommonCommands.java:78-81`). Build it from
the core pieces the engines already use (`createMindmapSkinParam`, `executeDeclaration`, `positionedDeclarationsOf`
in `src/core/style/mindmap-style-builder.ts`, `UmlSource.styleSource`/`stylePositions`), and wrap it in
`SkinParamDelegator` over the current `SkinParamFresh`, overriding only the members a state query reaches. T1 lists
those members. Put the dispatch in `src/core/` (for example `src/core/style/style-dispatch.ts`, the shape of
`cheneer-style-dispatch.ts`), so state imports core and adds no engine copy. Leave the seven engine copies alone and
note them in `.agent-notes/` for a cleanup issue.

T1 proves equivalence: for every state input of the snapshot (D5), the builder at the end of the parse and
`currentStyleBuilderOf(pre)` (`document-back-color.ts:103`) answer the same `Value#toString` for every query T5 will
use. A difference that upstream's code explains (an inherited `previous` skinparam, `TitledDiagram.java:109-110`)
is journaled; any other is stop condition 4.

**Rejected.**
- *A state `SkinParam` copy like `activity-legacy-skin-param.ts` (384 lines):* a fourth engine copy, rejected by cms D2.
- *Hand the builder to layout through a symbol key on the theme (the activity `BOX_STYLE_AT_KEY` shape):* upstream reads
  `entity.getSkinParam()`; a theme key would make the entity's skin param a lie and couple layout to build order.
- *Port `SkinParam.java` whole into core now:* its merge order is #222's class step (#308, `SkinParam.java:181-232`).

**Evidence.** `StateDiagram.ts:312`; cms journal 4 (only `getCurrentStyleBuilder` and `getPragma` are reached at parse);
`ActivityDiagramFactory.ts:244-249` and `cheneer-style-dispatch.ts:33-55` (the dispatch shape).

### D3: The queries come from core ports of the upstream query sites

**Decision.** State reads each style through the upstream method that names it, ported into the core cuca dirs so
that a state file calling it is a consumer, not a fork (`tests/helpers/cuca-forks.ts:34-42`):
- `EntityImageStateCommon.STYLE`, `getStyleStateName`, `getStyleStateDescription`, `getStyleState`,
  `getStyleStateBody` (`EntityImageStateCommon.java:63,91-108`) in `src/core/svek/image/EntityImageStateCommon.ts`
  (moved out of `EntityImageState.ts` if that file already holds them; activity-legacy keeps working);
- `EntityImagePseudoState#getStyleQuery`, `getImplicitStereotypes` and the constructor's query/style/colours
  (`EntityImagePseudoState.java:72-94`), `EntityImageDeepHistory#getImplicitStereotypes`
  (`EntityImageDeepHistory.java:48`): the query parts only; their `drawU` stays in `renderer-pseudostate.ts` until
  #303, each unported member throwing `unported:` as `EntityImageState.ts` does;
- `Cluster.getDefaultStyleDefinition` (`Cluster.java:288-298`) on `src/core/svek/Cluster.ts`;
- the arrow query of `SvekEdge` (`SvekEdge.java:816-821`) and `EntityImageTransitionLabel` (`:65-70`), on their core
  files.

The caller passes `entity.getStereotype()`, `entity.getColors()` and `entity.getSkinParam().getCurrentStyleBuilder()`
from the projection's back-pointer (cms D3). Read each core method before calling it; fix it to the Java if it
disagrees (not a stop).

**Rejected.** *State-local query helpers:* new forks; the pin test only lets the list shrink. *A state-only `Theme`
field per missing property:* the #292 ruling forbids it.

### D4: `RenderOptions.theme` keeps the reach it has on a state diagram today

**Decision.** The published option `theme?: 'default' | 'dark' | 'sketchy' | 'monochrome' | Partial<Theme>`
(`render-options.ts:30`) reaches a state diagram's strokes, text and background today. The move keeps that:
- A per-element value whose `Value#toString` equals the untouched skin default yields to the theme's value when the
  caller passed a theme. This is the rule `style-element-scope.ts:404-415` already applies (`keepDefault`, the
  `defaultBuilder` comparison); reuse it from core, do not write a second one. Without a caller theme the output is
  the jar's.
- The `state*` graph fields stop being written by build-theme. A caller who sets one in a `Partial<Theme>` still
  gets it, at the tier it has today (for `state*ByStereo`: below the inline `#colour`, above the style), read by one
  small caller-tier reader. A named theme sets none of them (T5 checks `theme.ts`/`theme-dark.ts`).
- Every field stays declared, its JSDoc untouched, so `dist/*.d.ts` is byte-identical.

T11 files a `needs-ruling` issue: the `state*` fields are now caller-only knobs; keep them, or delete them from the
public type (a d.ts change, as the maintainer ruled for two other fields on #156).

**Rejected.**
- *Drop the caller theme's reach on state, as chen and activity-legacy already do:* that silently changes a published
  option; those two engines' loss was never ruled on.
- *Delete the `state*` fields now:* a d.ts change, and the 2026-11-28 ruling on #222 says the d.ts must not move.
- *Park #306 on the question:* the question is about one tier of readers, not the move (the skill's "plan the
  rest" rule).

**Evidence.** `build-theme.ts:212-215` (Stage 4, caller wins); the 2026-11-28 probe (`theme: 'dark'` → state strokes
`#CCC`; chen, activity-legacy unchanged); `dist/plantuml-engine.d.ts:2582,2643-2644` (`state*ByStereo`).

**Addendum 2026-11-28 (T6, issue #312).** D4's rule alone does not keep today's reach under a caller `Partial<Theme>`
that sets `colors.elements`: `deepMergeTheme` (`theme-merge.ts:141-157`) replaces the whole `elements` map, so before
this mission a document-styled pseudo-state drew the skin default under such a theme, and the untouched-default rule
would let the document style show (48 snapshot inputs in mode 5, stop condition 8). The caller tier therefore records
`elementsReplaced` and, when set, always answers the reader's pre-mission value. Named themes and a `Partial<Theme>`
without `colors.elements` follow the rule as written. Filed `needs-ruling` (#312); the rows stay as they are until the
maintainer rules, and the mission continues (execution prompt: a question that blocks only some rows does not stop it).

### D5: An SVG snapshot in five render modes proves each step

**Decision.** T2 writes `measurements/svg-snapshot.mts`. Inputs: every `in.puml` in `test-results/dot-cache/state/`
and every `.puml` under `tests/fixtures/` whose first block routes to the state engine (reuse the routing of
`plans/cuca-model-state/measurements/ast-snapshot.mts`). Modes: (1) the survey's options; (2) `theme: 'dark'`;
(3) `'monochrome'`; (4) `'sketchy'`; (5) a `Partial<Theme>` that sets `colors.border`, `colors.text`, one element
bucket and `stateBorderColorByStereo`. `compare` prints the first differing element path per input and mode.

A difference is allowed only on a row the authored gate (T3) shows moving toward the jar, journaled with the
upstream line; in modes 2-5, only where mode 1 of the same input moved at the same path (stop condition 8).

**Rejected.** *Survey alone:* it covers 299 corpus rows and no authored fixture (`.agent-notes/cms-T5.md`) and never
renders a caller theme. *The cms AST snapshot:* this mission changes render and sizing, not the AST.

### D6: The order of moves

**Decision.** T1 (skin param), T2 (snapshot capture), T3 (member fixtures, red); T4 (`Stereogroup`, because it changes
the stereotype and colours every query reads); T5 (core query sites), T6 (pseudostates, #238); T7a/T7b (boxes, #244),
T8 (composites); T9 (transitions, #292); T10 (retire the writers, fitness test). Each later reader assumes the earlier
entity data. Splitting a task is push-forward; reordering is an amendment here with the date.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. A browser-safe library with no runtime service; the SVG snapshot, the survey, the goldens and
  the authored gates are the instruments.
- **Rollback:** Reversible. Revert the squash commit (or reset to `state-style-queries/pre-squash~N`). No data or
  schema change; `dist/*.d.ts` is checked unchanged; the caller-theme reach is checked unchanged (D4, D5).
- **Scalability:** one merged-style lookup per element and query. `StyleBuilder#getMergedStyle` caches by query
  (read the core method in T5; if it does not, journal the cost on the largest state fixture before and after).
  One builder per parse, never module scope (a `{{ }}` embed re-enters the parser, `.agent-notes/cuts-plan.md`).
- **On-call / failure modes:** (1) a style with no caller in mode 1 loses its colour: the snapshot names the path;
  (2) a caller theme stops reaching state: modes 2-5 of the snapshot; (3) a `<style>` the parser rejects: the parse
  refuses as `CommandStyleMultilinesCSS` does (`java:92-93`), checked by an existing `style-2997` row on a state
  diagram or a new probe.
- **Backwards compatibility:** no published type moves; the option keeps its effect (D4). The field question is filed.

## Pre-flight (planning, 2026-11-28, base `eb413fb99`)

- [x] Every Modify file in every write-set exists (29 state files, 11 core files); every Create file's parent
      directory exists (`src/core/svek/image/`, `src/core/style/`, `tests/fixtures/`, `tests/architecture/`).
- [x] `npm test -- --maxWorkers=4` green at `eb413fb99`: 2396 test files passed, 1 skipped; 51,760 tests passed,
      5 expected-fail, 7 skipped, 6 todo; coverage 97.01 / 92.62 / 97.52 / 98.04.
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out; the brief creates no other branch.
- [x] Working tree clean apart from this brief, `.agent-notes/ssq-plan.md` and `.plan-mission-progress.md` (deleted at
      hand-off).
- [x] Every task spec carries an observability line and a rollback classification.
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- Member counts measured at `eb413fb99` (README "Starting state"); `test-results/dot-cache/state` holds 299 rows.
- `typecheck`, `build` and `format:check` were not run at planning; T0 runs them on the base.
