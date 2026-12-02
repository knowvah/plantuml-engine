# Decisions (dsq)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #222 --branch feature/parity-queue` on 2026-11-30 at `2f507e3b9`. #222's
steps 1 and 2 are merged; its remaining done-when is steps 3 (#307) and 4 (#308), so this brief plans step 3 under the
2026-11-26 one-engine-per-mission ruling (step 1's D1). Nobody confirmed these decisions; each records the rejected
options and the evidence so the user can audit it.

### D1: Description's style layer only; notes, drawing classes, class and other engines stay where they are

**Decision.** This mission moves the description engine's style reads (component, usecase, deployment, archimate,
C4 through stdlib) onto per-element queries. In scope: leaves (`EntityImageDescription` and the leaf-type images the
engine already queries: json, map, requirement), groups and their headers, links and their labels and cardinalities,
and the description cascade writer. Out of scope, each with its owner:
- notes and link notes (`renderer-note.ts`, `renderer-cluster-note.ts`, `link-note-*.ts`, `noteTagCascade`): layer #304;
- porting the drawing classes themselves (`EntityImageDescription#drawU`, `Cluster#drawU`): #302, #303. Only their
  *query* parts come into core here (D3);
- the shared element-bucket writers (`style-map-element.ts`, `style-map-theme.ts`, `classCascadeRoundCorner`,
  `packageBackground`, `arrowThickness`, the cardinality fields): class and others still read them until #308;
- skinparam-only settings with no style query upstream (`actorStyle`, `componentStyle`, `packageStyle`, `dpi`,
  `nodeSep`/`rankSep`, `linetype`, `topurl`, `guillemet`, `fixCircleLabelOverlapping`, margins): they stay on the theme;
- `Stereogroup`: upstream's description commands do not use it, so there is nothing to port.

**Rejected.** *Description and class together:* the 2026-11-26 ruling orders one engine per mission, and class owns
the shared writers. *Moving description notes too:* a note's style is drawn by `EntityImageNote`/`Opale`, whose
re-mirror (#304) also changes its geometry (ssq D1, the same call).

**Evidence.** #307 body ("Files to retire or rewrite"); `grep -rl Stereogroup ~/git/knowvah/plantuml/src/main/java/net`
lists `activitydiagram3/**`, `statediagram/command/CommandCreate{State,PackageState}.java`, `stereo/*` only; the
inventory below (class C rows are all note files).

### D2: Every element reads `entity.getCurrentStyleBuilder()`, not a style-block count

**Decision.** `annotateEntityStyles`/`annotateLinkStyles` stop asking `builderAt(styleGeneration)` and read the builder
upstream reads: `node.entity.getCurrentStyleBuilder()` for an entity (core `Entity.ts:470`, `Entity.java:760-773`:
the last builder when `isSkinParamUsed()`, else the one current at creation), the diagram skin param's
`getCurrentStyleBuilder()` where upstream reads that (`EntityImageNote`, `EntityImageJson.java:144-150`,
`EntityImageMap.java:142-148`), and the link's own builder for a link (`CommandLinkElement.java:322`,
`SvekEdge.java:899-900`). The stereotype is `entity.getStereotype()` and the colours `entity.getColors()`.

T1 proves equivalence first: `measurements/builder-equivalence.mts` (from the ssq script) parses every description
input of the snapshot (D5) and compares, for every node and link, the old builder and the entity's on every query T4
will use, by `Value#toString` per PName. 0 differences, or each one explained by upstream code and journaled; any other
is stop condition 4. Only then do the readers switch. A node without an entity (hand-built test ASTs, `entity?:` in
`ast.ts:185`) keeps the old builder path; T8's fitness test lists that fallback.

**Rejected.**
- *Keep `builderAt(styleGeneration)`:* a second mechanism for what core `Entity` already answers; it ignores
  `isSkinParamUsed` for nothing (the comment at `description-entity-style.ts:190-192` re-derives it) and #307 names
  `Entity.java:760-772` as the target.
- *Port `SkinParam.java`'s merge order now:* that is #308 (`SkinParam.java:181-232`).

**Evidence.** `description-entity-style.ts:180-222`; `description-ast-from-diagram.ts` (cmde D4 sets `node.entity`);
ssq journal 8 (628 state inputs, 0 differences, same proof).

### D3: The queries come from core ports of the upstream query sites

**Decision.** Description reads each style through the upstream method that names it, ported into the core cuca dirs
so a description file calling it is a consumer, not a fork (`tests/helpers/cuca-forks.ts`):
- `EntityImageDescription`'s three queries (`EntityImageDescription.java:142-160`: `queryTitle` with the
  `USymbolActorBusiness` branch, `styleStereo` with `forStereotypeItself`, `getStyleQuery()`), as functions on core
  `src/core/svek/image/EntityImageDescription*.ts`, with `eventuallyOverride(colors)` where upstream applies it;
- `Cluster#getStyle` (`Cluster.java:387-392`: `USymbols.PACKAGE` when the group has none) on core `Cluster.ts`, beside
  the existing `getDefaultStyleDefinition`;
- `ClusterHeader#getStyle` and its stereotype style (`ClusterHeader.java:142-165,211-228`) on core `ClusterHeader.ts`;
- `SvekEdge#getDefaultStyleDefinition` (already core) and `GraphvizImageBuilder#getStyleArrowCardinality`
  (`GraphvizImageBuilder.java:124-130`) through `style/style-reads.ts#linkStylesOf`.
`description-entity-style.ts` then only calls these and stores the results. Read each core method before calling it;
fix it to the Java if it disagrees (not a stop).

**Rejected.** *Keep the queries in `description-entity-style.ts`:* they are engine-local copies of upstream methods
(the state step moved its equivalents into core, ssq D3). *A description-only `Theme` field per missing property:* the
#292 ruling forbids it.

### D4: `RenderOptions.theme` keeps the reach it has on a description diagram today

**Decision.** Reuse the ssq caller tier (`src/core/style-caller-theme.ts`: `hasCallerTheme`, `isUntouchedDefault`,
`callerThemeValue`, the `elementsReplaced` addendum). Today a caller theme reaches a description diagram only on the
background and on cluster fills/borders (probe in README "Starting state"); every moved read passes its full pre-dsq
expression as the caller value, so those renders stay. Without a caller theme the output is the jar's.
`descriptionCascadeArrowColor` and `descriptionArrowTagCascade` stay declared with their JSDoc (d.ts byte-identical);
build-theme stops writing the cascade half; a caller who sets one still gets it through the caller tier. T9 comments
on #313 (the same question for the `state*` fields) rather than filing a twin.

**Rejected.** *Drop the cluster reach:* silently narrows a published option. *Delete the two fields:* a d.ts change
(2026-11-28 ruling on #222). *Park on #312/#313:* they concern one tier of readers, not the move.

**Evidence.** `measurements/caller-theme-probe.mjs` at planning (`dist/plantuml-engine.js`, built 2026-11-30 17:00);
`dist/plantuml-engine.d.ts:3408,3413`; ssq D4 and its addendum.

**Amendment 2026-12-01 (code review, journal 17).** A caller-themed `skinparam mode dark` render stays unannotated
(journal 8), so its links fall to `renderer-edge.ts#edgeLineColor`'s style-less fallback, which T8 had stopped reading
`descriptionCascadeArrowColor` in: a caller who set it lost it (base `#0B0B0B`, then `#E7E7E7`). Restored there, as this
decision says, and pinned (`tests/unit/description/description-caller-theme-dark.test.ts`; the fitness test allows that
one read). **Ruled 2026-12-01 (maintainer, #222 `[sseely]` note):** on the same path the document's own `<style> arrow { LineColor
red }` no longer reaches the links under a caller theme (base `#F00`, now the theme's `#E7E7E7`). Upstream decides it: a
caller theme is `--theme` config inserted right after `@startuml` (`CliOptions.java:116-117`, `ReadFilterAddConfig`,
`TContext#executeTheme`), so the document's later `<style>` wins; a link reads only its merged arrow style, then its own
colours (`SvekEdge.java:899-917`); `skinparam mode dark` is only the output `ColorMapper.DARK_MODE`
(`TitledDiagram.java:293`, `ColorMapper.java:68-73`). The caller tier cannot carry that rule (its `elementsReplaced`
branch and its pre-move fallbacks, measured 2026-12-01: 39 description `partial` rows lose document arrow colours, 6
state `skinparam mode dark` rows draw light fallbacks), so it is implemented by #312: the caller theme becomes config
lines after `@startuml`, retiring the tier and the dark caller-theme path of `index.ts#layoutSync`. Until #312 lands this
commit keeps the probe's grey links. Probe: `skinparam mode dark`, `<style> arrow { LineColor red }`,
`component A`, `component B`, `A --> B`, any caller `Partial<Theme>`.

### D5: An SVG snapshot in five render modes proves each step

**Decision.** T2 copies `plans/state-style-queries/measurements/{svg-snapshot,toward-jar}.mts` into this brief and
points them at description: inputs are every `in.puml` under `test-results/dot-cache/{component,usecase,c4}/` whose
first block routes to the description engine, plus every `.puml` under `tests/fixtures/` that does. Modes: (1) the
survey's options; (2) `theme: 'dark'`; (3) `'monochrome'`; (4) `'sketchy'`; (5) a `Partial<Theme>` that sets
`colors.border`, `colors.text`, `graph.packageBackground`, the `component` element bucket and
`descriptionArrowTagCascade` for a tag a fixture carries (T2 picks it and journals it).

A difference is allowed only on a row the authored gate or `toward-jar` shows moving toward the jar, journaled with the
upstream line; in modes 2-5 only where mode 1 of the same input moved at the same path (stop condition 8).

**Rejected.** *Survey alone:* it covers corpus rows only, never an authored fixture or a caller theme. *A shared
engine-parameterised script in `scripts/`:* tooling outside the brief for one more mission; class (#308) can lift it.

### D6: The order of moves

**Decision.** T2 (snapshot capture on the pure base), T1 (entity builder + equivalence; its `compare` proves it moves
nothing), T3 (member fixtures, red); T4 (core query sites, no reader moves); T5 (leaves), T6 (clusters, #250); T7 (links);
T8 (retire the writer, fitness test). Each later reader assumes the earlier entity data. Splitting a task is
push-forward; reordering is an amendment here with the date.

## Starting inventory (planning, 2026-11-30)

Class-A reads (style-derived, theme fallback after or instead of a per-element style), from an Explore pass over
`src/diagrams/description/*.ts`; re-verify each before moving it:

| Area | Reads (file:line at `2f507e3b9`) | Task |
|---|---|---|
| Leaves | `renderer-entity.ts:141-154` (title/stereo fonts and colours via `textFont`, `stereotypeTextFont`, `stereotypeFontColor`), `:173` thickness, `:199,207` border/background, `:211` round corner, `:226` shadowing, `:235-236` alignment, `:241` minimum width, `:249-256` wrap width, `:311-316` port fallback; `description-entity-image.ts:58-63` object stereotype bucket; `description-cluster-header.ts:84` minimum width; `layout.ts:315` wrap width, `:352` default font | T5 |
| Clusters | `renderer-cluster.ts:144-145,177-182` header fonts/colours, `:195,219` title alignment, `:225` `rootElementBackground`, `:242-245` background (style not consulted), `:260-262` border, `:272` `styleOverrides` line colour, `:292` **shadowing (style never read: #250)**, `:305-313` corner/stroke, `:375` stereotype alignment | T6 |
| Links | `renderer-edge.ts:38-58` label font, `:130` `descriptionArrowTagCascade`, `:140` `arrowThickness`, `:164-167` cardinality font, `:181` `maxMessageSize`, `:192-193` lollipop colour, `:212-219` line colour chain, `:275-276` label alignment; `link-edge-attrs.ts:280`; `description-elk-adapter.ts:117,393,460,470,500,565`; `layout.ts:255,385-386` | T7 |

Core helpers called with `theme` for those values: `theme-element-resolve.ts` (`resolveElementPaint`,
`stereotypePaint`, `stereotypeFontColor`, `resolveElementFontSize`, `resolveElementShadowing`,
`resolveElementLineThickness`, `resolveElementMinimumWidth`, `resolveElementRoundCorner`,
`resolveClusterTitleAlignment`, `elementGradient`), `usymbol-resolve.ts` (`textFont`, `stereotypeTextFont`),
`arrow-label-font.ts` (`resolveArrowLabelFont`, `resolveCardinalityFont`). They stay (other engines call them);
description stops calling them outside the caller tier.

#250's mechanism: a `<style>` stereotype tag's `Shadowing` never reaches `shadowingByStereo` (`collectTagStyle`,
`style-map-element.ts:224-262`, has no shadowing case), and the cluster path (`renderer-cluster.ts:292`) reads only
`resolveElementShadowing`. The fix is the cluster reading `Cluster#getStyle().getShadowing()` (`Cluster.java:316-317`),
not a new `collectTagStyle` case.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. A browser-safe library with no runtime service; the SVG snapshot, the survey, the goldens and
  the authored gates are the instruments.
- **Rollback:** Reversible. Revert the squash commit (or reset to `description-style-queries/pre-squash~N`). No data or
  schema change; `dist/*.d.ts` is checked unchanged; the caller-theme reach is checked unchanged (D4, D5).
- **Scalability:** one merged-style lookup per element and query, as today (`annotateEntityStyles` already queries per
  node). One builder per parse, never module scope (a `{{ }}` embed re-enters the parser).
- **On-call / failure modes:** (1) a style with no reader in mode 1 loses its colour: the snapshot names the path;
  (2) a caller theme stops reaching description clusters: modes 2-5; (3) an entity-less node (hand-built AST, ELK test
  harness) draws skin defaults: keep the old builder fallback (D2) and the class engine's entity-less leaves untouched.
- **Backwards compatibility:** no published type moves; the option keeps its effect (D4).

## Pre-flight (planning, 2026-11-30, base `2f507e3b9`)

- [x] Every Modify file in every write-set exists (12 description files, 7 core files); every Create file's parent
      directory exists (`tests/fixtures/`, `tests/architecture/`, `tests/unit/description/`, `tests/unit/core/`,
      `tests/oracle/svg-conformance/`, this brief's `measurements/`).
- [x] `npm test -- --maxWorkers=4` green at `2f507e3b9`: 2415 test files passed, 1 skipped; 51,966 tests passed,
      5 expected-fail, 7 skipped, 6 todo; coverage 97.02 / 92.57 / 97.53 / 98.05.
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out (equal to `origin/main`); the brief creates no other branch.
- [x] Working tree clean apart from this brief, `.agent-notes/dsq-plan.md` and `.plan-mission-progress.md` (deleted at
      hand-off).
- [x] Every task spec carries an observability line and a rollback classification.
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- Member counts measured at `2f507e3b9` (README "Starting state").
- `typecheck`, `build` and `format:check` were not run at planning; T0 runs them on the base.
