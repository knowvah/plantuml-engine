# Next Missions (in order)

> **Sequence engine, 2026-09-01:** see `planning/sequence-next-missions.md`
> for the post-`sequence-coordinate-convergence` analysis — freshly measured
> at `7fd45458`, and it argues for text-convention and element-deficit work
> BEFORE the Y axis despite Y being 63.9% of the remaining error.

**Refreshed 2026-08-17 (after SI26).** Treat this file as the *ordered, human-readable*
what-next; `planning/mission-index.md` is the executable grind queue with exit
bars and measurements, and `plans/<name>/README.md` is the brief for anything
with a name. **When they disagree, the brief and the tree win — verify before
repeating a status from here.**

This file has now gone stale twice in six weeks — the 2026-07-04 version listed
two shipped missions as "not started", and the 2026-08-15 version was out of
date within a day (both of its top two entries landed on main that same
evening). Verify against `git log` and the tree before acting on any line here.

Standing corpus signals, **measured at SI26's close-out 2026-08-17** on a clean
tree at `756ae57c` (not carried forward from a previous refresh):
`shape-match-report.ts` **785 doc-size-exact / 26,256 matched-shapes** of 1,074
fixtures. DOT EQUAL **class 705/711 · state 266/268 · component 259/263 ·
usecase 92/93 · object 78/80**. `label-size-backlog` totals **11** (class 5 ·
description 4 · state 2 · object 0 — untouched by SI25/SI26). svg-state ratchet
**60** pins; svg-class ratchet **314** pins (`ratchet.json` entries); **14,533**
tests across 595 files (+2 ratchet cases from the SI26 pins), coverage
95.37/90.36/96.93/96.47.

Two corrections to what this block used to say. The long-standing
"**25952 rigid-aligned shapes**" figure **matches no metric the report emits** —
the two it prints are `doc-size-exact` and `matched-shapes`. And the
"class DOT-parity 712/712 · state 268/268" line predated SI22's D7, which
re-baselined every count by asserting label BOX size; the numbers above are the
post-D7 measurements.

---

## class-scale-export (cse) — DONE 2026-12-23 (one commit on `feature/parity-queue`, #344; per-task history on the local tag `class-scale-export/pre-squash`)

A class diagram draws at 1x and core `TextBlockExporter.ts#exportTo` scales it once, with its chrome and margin, as the jar does (`core/TextBlockExporter.java:171-178, 310-320`). That also closes #198 (ELK ignored `scale`) and #406 (a scaled SVG sprite was an error page). Every `scaleK` in class is gone, and `tests/architecture/class-export-scale.test.ts` keeps it out. Each `newpage` page exports itself. Class, state, sequence, description and activity share one `maybeDrawBorder` (`diagram-border.ts`). Every pass over a finished body edits whole attributes through `serialized-markup.ts#editAttributes`, so neither a text nor a tooltip that reads like one changes. `skinparam pathHoverColor` prints only a hex. `tests/oracle/svg-conformance/class-scale-export.authored.test.ts` holds the rows at 0 diffs; `dist/*.d.ts` is unchanged.

Follow-ons: #409 (14 other engines draw no diagram border); the published border and scale comments (entry 8 of the activity list below, "Stale published comments"). Brief: `plans/class-scale-export/`.

## teoz-over-several-push (tosp) — DONE 2026-12-17 (one commit on `feature/parity-queue`, #268; per-task history on the local tag `teoz-over-several-push/pre-squash`)

In a teoz `&` run, a note over several participants and the tile beside it are now pushed apart, as the jar does through `PlayingSpace#ensureDisjoint` (`PlayingSpace.java:238-286`) unless `cannotPushApart` holds (`:294-311`, ported with #3022). The port registered nothing for such a pair, because `noteTileFootprint` had no anchor for `RealUtils.middle`, so its diagram came out narrower (the issue's repro was 219 wide against the jar's 276). `Anchor` is now `PointAnchor | MiddleAnchor` (`sequence-layout-participant-constraints.ts`), and `anchorReal` resolves `'M'` through `RealMiddle2` (`sequence-real-force.ts`). The `Scan` carries the head widths and their pre-solve `posB` (`preSolvePosB`, `sequence-layout-shared.ts`, shared with `addTileMargins`). A lone `NoteTile` spans the midpoint ± `used / 2` and `posB(ls1)`/`posD(ls2)`, with `getUsedWidth` read before the solve (`NoteTile.java:176-188,315-332`). A `/` group's `NotesTile` gives one midpoint per member over several (`NotesTile.java:165-169,228-246`). `leastOf` and the group footprints are typed `PointAnchor`, so no midpoint reaches them. `tests/oracle/svg-conformance/teoz-over-several-push.authored.test.ts` holds 26 rows at 0 diffs against the jar: the issue's repro, 21 planned rows (5 of them controls at 0 on the base) and 4 push-forward probes (a run of four, a self message, two group members over several, a created participant). No render hash outside the new rows moved, and `dist/*.d.ts` is unchanged. Follow-on: #379 (a `&` tile after a group: the group gives no footprint for a standalone note child, `otherChild`, and the diagram ends above the group frame, probably the unmodelled ink term of `PlayingSpace#getPreferredHeight`). Brief: `plans/teoz-over-several-push/`.

## elk-engine-backend (eeb) — DONE 2026-12-15 (one commit on `feature/parity-queue`, #265; per-task history on the local tag `elk-engine-backend/pre-squash`)

`!pragma layout elk` lays out through `@knowvah/elk-engine` 1.2.3, the only ELK backend, as the maintainer ruled on #265 (2026-11-24); elkjs is gone from `package.json`, the bundle and `src/`. `createElkEngineBackend` (`src/core/elk/elk-engine-backend.ts`) mirrors upstream's `elk/proxy/` layer: one wrapper per true elk-engine object, built through `ElkGraphUtil` and laid out by `RecursiveGraphLayoutEngine` with a 1:1 port of ELK's `NullElkProgressMonitor` (`elk-engine-null-monitor.ts`), with `LayeredMetaDataProvider` registered alone, as the jar's service file lists it. `elk-engine-options.ts` plays `Reflect`'s role: the `CoreOptions` field, the enum constant by simple name, `new ElkPadding(top, right, bottom, left)`, and the `[OUTSIDE]` set that behaves as the proxy's `EnumSet` of proxy enums. `loadElk()` keeps its signature, dynamically imports the package (one value edge, fitness-tested in `elk-import-boundary.test.ts`), stays external in `vite.config.ts`, and starts no worker (a Web Worker caller is untested). The contract suite passes unchanged; all 93 ELK fixtures render byte-identical to elkjs under both measurers (`plans/elk-engine-backend/measurements/ab-report.md`), so nothing was re-pinned, and elk-engine rendered them in 1737 ms against elkjs's 3800 ms. A Playwright case renders an ELK class diagram in the playground through `render()`. `dist/*.d.ts` changed only in doc comments. Follow-on: #282 (the licence page's elk-engine credit; `License.ts:122` and `License.test.ts:115` still say elkjs ships). Maintainer check (D4): CI's `npm ci` needs Actions read access to the private GitHub Packages `@knowvah/elk-engine`, as it has for dot-engine; a 403 there means granting it under the package's Manage Actions access. Brief: `plans/elk-engine-backend/`.

## no-valid-start-error (nvs) — DONE 2026-12-15 (one commit on `feature/parity-queue`, #263; per-task history on the local tag `no-valid-start-error/pre-squash`)

A source with no closed `@start…@end` block draws the jar's library string-API error image, as the maintainer ruled on #263 (mirror the string API, every diagram type, no divergence). It drew the Welcome panel. `SourceStringReader#outputImage` draws `noValidStartFound` when `blocks.size() == 0` (`SourceStringReader.java:174-177,265-277`): green-on-black bold sans-serif 14, `@start<type> without @end<type>` when a block opened and never closed, else `No valid @start/@end found, please check the version`. `readBlockUmls` (`BlockUmlBuilder.ts`) records the type at the end of the split, where upstream records it (`BlockUmlBuilder.java:142-147`; `START_TYPE` keeps case, so the jar's `@startUML without @endUML` holds). `noValidStartSvg` (`error-diagrams.ts`) draws it through `GraphicStrings.createForError` and `exportTo`, and `welcomeSvg` is gone (`PSystemWelcomeFactory` still draws Welcome for `@startuml`/`@enduml`). `renderAll` still returns `[]`. `tests/integration/no-valid-start.test.ts` holds 13 rows (a CRLF row added in review) at 0 diffs through `renderSync`, `renderPagesSync`, `render` and `renderPages`, against oracles that `tests/fixtures/no-valid-start/NoValidStartProbe.java` renders through the string API. Upstream's `vega` `T07.05` is among them. `expectNoErrorDiagram` now rejects the image. No `.d.ts` change. No follow-on filed. Brief: `plans/no-valid-start-error/`.

## stdlib-json-channel (sjc) — DONE 2026-12-15 (one commit on `feature/parity-queue`, #249; per-task history on the local tag `stdlib-json-channel/pre-squash`)

`%load_json('<bundle/x.json>')` reads the bundle's JSON channel, as the jar does through `Stdlib.getJsonResource` (`Stdlib.java:117-138`), which `SpmBuilder.java:70-110` fills with every `.json` file outside a skipped `_x_` folder. Before this mission the port had no such channel, so the JSON-driven `all.puml` files (`office`, `awslib14`, `material7.4.47`, `azure`) included nothing. `BundleData.json?` holds the channel. `StdlibStore`/`IncludeStore.getJsonResource?` is the lookup, including the jar's `NullPointerException` when a present channel lacks the key (our error page). `withStdlib`, `withThemes` and `BackedIncludeStore` forward the seam, and the preprocessor wires it into `TimEnvironment#getStdlibJsonResource`. The assets reader, the fixture store and both package emitters carry the channel (`@knowvah/plantuml-stdlib-aws`'s `awslib14.remote.js` ships `all.json` inline). The prefetch walk resolves the bundles that `%load_json` literals name. `tests/unit/core/tim/stdlib-json-*.test.ts` holds the 22 upstream rows (`vega/stdlib{,2}/office`, `gcp`, `material7.4.47` listsprite) at 0 diffs under `renderSync` and under `render()` with an eager store, plus 16 edge rows that agree with the jar (12 draw, 4 crash). Probe: 37 of 43 rows at 0. The other 6 kept their diff counts.

Follow-ons: #374 (needs ruling, held under #373): with a registry alone, `render()` cannot serve the computed `!include <bundle/$x>` those `all.puml` files issue, so the 22 rows are `it.todo` on that path. #375: the PUML channel ignores skipped `_x_` folders. #376: `%get_all_stdlib`/`%get_stdlib` are unwired (the jar answers 36, we answer 0). #377: the archimate icon that azure-iot draws, 12 diffs. Brief: `plans/stdlib-json-channel/`.

## unclosed-loop-errors (ule) — DONE 2026-12-15 (one commit on `feature/parity-queue`, #248; per-task history on the local tag `unclosed-loop-errors/pre-squash`)

Coverage only: an unclosed `!foreach`/`!while` already errors as the jar does (ported in `a65806836`; `CodeIteratorForeach.java:72-79`, `CodeIteratorWhile.java:71-77`). `tests/unit/core/tim/unclosed-loops.test.ts` now holds what #248's done-when names: seven authored nested/mixed error rows, the false-`!if` drawing row (0 `compareSvg` diffs), three push-forward rows (outer `!while` left open, `!foreach` in a false `!while`, `!foreach` left open in an `!include`d file, located in that file as the jar locates it), eight review rows (two blocks of one kind both left open, where the jar reports the innermost, `!while`/`!if` crossed, an open `!if` ending in `!else`/`!elseif`, three levels), and upstream's `vega/preproc/T03.01`–`T03.04` (`tests/fixtures/vega-preproc/`) checked as `VegaInputFile#checkErrorExpectations` checks them. No `src/` change; `DIVERGENCES.md`'s stale "unclosed `!ifdef` is TOLERATED" paragraph corrected. No follow-ons filed. Brief: `plans/unclosed-loop-errors/`.

## teoz-self-note-stack (tsn) — DONE 2026-12-15 (one commit on `feature/parity-queue`, #240; per-task history on the local tag `teoz-self-note-stack/pre-squash`)

Two or more `left`/`right` notes on one self message stack outward, as the jar does since upstream `be41235dc` (#2939): each `CommunicationTileSelfNote*` wrapper anchors on the tile it wraps (`TileBuilder.java:102-121`), which is the earlier note's wrapper once there are two. The port anchored, measured and margined every self note off the bare loop, so the second note sat on the first. The note chain (`sequence-layout-note.ts`) now carries each wrapper's drawn extent, and one per-wrapper step, `wrapExtent` (`sequence-note-anchor.ts`), feeds the layout chain, the box margin (`sequence-tile-margins.ts`) and a group's clearance (`sequence-layout-group-clearance.ts`), where a `top`/`bottom` wrapper hands on its layout `getMaxX` (`Tile.java:85-91`). `tests/oracle/svg-conformance/teoz-self-note-stack.authored.test.ts` holds 25 rows at 0 diffs against the jar: upstream's `T37.01`–`T37.05`, the issue's two repros, 11 authored rows and 7 push-forward probes (top/bottom wrappers between notes inside a group, reverse loops, three lefts). No render hash outside the new rows and no survey verdict moved. Brief: `plans/teoz-self-note-stack/`.

No follow-on and no issue filed.

## svg-sprite-text-fill (stf) — DONE 2026-12-15 (one commit on `feature/parity-queue`, #239; per-task history on the local tag `svg-sprite-text-fill/pre-squash`)

A `<text>` in an SVG sprite drawn by the Nano parser, with no fill on itself, its `<g>` ancestors or its `style=`, draws black as the jar does (upstream `d65e76ebf`, `SvgNanoParser.java:310`); it drew white. A set fill still goes through `getColorOrWhite`, so an unparsable one or `fill="none"` stays white. `tests/oracle/svg-conformance/svg-sprite-text-fill.authored.test.ts` holds eight authored rows at 0 diffs against the jar (`unset`, `set`, `invalid`, `group`, `group-nested`, `style`, `fill-none`, and upstream's `svg2GroupsWithStyle.puml` without its sax pragma). The SAX parser already matched the jar on the same cases; no follow-on filed. No survey verdict or render hash outside the new rows moved. Brief: `plans/svg-sprite-text-fill/`.

## include-resolution (icr) — DONE 2026-12-13 (one commit on `feature/parity-queue`, #237 with #247, #241 and #352; per-task history on the local tag `include-resolution/pre-squash`)

`!include`, `!includesub`, `!import`, `!theme` and `puml.read` find a file as the jar does: in the folder of the file that names it, then in each imported archive. `src/core/nio/PathSystem.ts` is a port of upstream's class over the synchronous store, and the interpreter and the prefetch walk (`src/core/include-prefetch-walk.ts`, split out of `include-resolver.ts`) share it, so the two look in the same places. The fetcher is asked for the first key of each place only. An include is remembered by file and selector, so `lib.iuml!0` and `lib.iuml!1` both draw, and a selector that matches no block is an error. A computed target (`!include $path`) no longer rejects `render()` when the store holds the file. The key of a nested relative include changed: `b.iuml` named in `lib/a.iuml` is `lib/b.iuml`. `tests/integration/include-resolution.test.ts` holds 105 cases against the jar in three ways (`renderSync` with a store, `render()` with a store, `render()` with a fetcher): 99, 99 and 91 agree (both draw at 0 diffs, or both draw an error page). No survey row changed. Brief: `plans/include-resolution/`.

Follow-ons, all filed:

1. **#360** (`queue:held`, blocked by #237): a selector is a regular expression in the jar (`DiagramExtractor#checkUid`).
2. **#361** (`queue:ready`): a line that ends in `\` in an included file without `@start` is merged after preprocessing (`UmlSource#loadInternal`).
3. **#364** (`queue:ready`): a setting and a declaration are ordered wrongly across an include.
4. **#362** (`needs-ruling`): `render()` rejects a file that includes itself, with a typed error that is public API. The jar skips the second include.
5. **#363** (`needs-ruling`): the jar always fails on `!includesub https://…!X`. We draw it.

## negative-zero-numbers (nzn) — DONE 2026-12-13 (one commit on `feature/parity-queue`, #234; per-task history on the local tag `negative-zero-numbers/pre-squash`)

An SVG number that rounds to zero from below prints `0`, never `-0`. `trimZeros` in `src/core/svg-format.ts` was the older upstream version, without the last test of `StringUtils.java:639-642`. Of 19139 renders, two changed, both `kenari-17-dajo806` (`colors Chocolate`), and only from `-0` to `0`. `compareSvg` sees the two as equal, so the refusal sweep now reads the numeric attributes of each of its renders (`test-results/dot-cache` and `oracle/goldens/svg-*`) as text and rejects the token (`tests/helpers/svg-negative-zero.ts`), with no allowlist. No survey row changed, and d.ts is byte-identical. Brief: `plans/negative-zero-numbers/`.

No follow-on and no issue filed.

## version-dot-status (vds) — DONE 2026-12-13 (one commit on `feature/parity-queue`, #232; per-task history on the local tag `version-dot-status/pre-squash`)

The `version` page prints the same Graphviz line as `testdot`, `<b>@knowvah/dot-engine</b> ""2.13.5""`, from one `addDotStatus` in `src/diagrams/version/PSystemVersion.ts`, as upstream's two pages do (`PSystemVersion.java:175`, `:238`). The maintainer ruled on 2026-11-23 that #182's rulings 2 to 4 cover both pages. The `library is used!` line, the file-generation probe and its messages are gone, so the page no longer runs a layout. `authored-utility/cov-version` is signed against #182's ruling 1. Its pin went up from 120 to 130 (79 to 97 diffs), because the ruled page pairs its runs differently. `testdot` is byte-identical, no other authored row moved, and d.ts is byte-identical. Brief: `plans/version-dot-status/`.

No follow-on and no issue filed.

## swimlane-keyword (swk) — DONE 2026-12-13 (one commit on `feature/parity-queue`, #231; per-task history on the local tag `swimlane-keyword/pre-squash`)

`swimlane [#colour] NAME [as LABEL]` draws lanes; it drew our error page before. `src/diagrams/activity/swimlane-dispatch.ts` holds both lane commands and one port of `ActivityDiagram3#swimlane`. The `|...|` form gained what it lacked from the same Java: two-colour gradients (`|#red|blue|L1|`), its trailing `;`, and line breaks in names and titles. `|#a|L1|`, `|#light blue|L1|` and `|#line:red|L1|` are error pages now, as in the jar. 86 authored rows in `tests/oracle/svg-conformance/activity-swimlane-keyword.authored.test.ts`: 66 at 0 diffs, 11 refused on both sides, 4 neutral (the jar errors on the colour), 5 open (#357, #358, #359). One corpus render moved, `zezaju-29-duni146`, still an error page. Brief: `plans/swimlane-keyword/`.

Follow-ons, all filed `queue:ready`:

1. **#357**: a `partition` or `switch` that is the whole diagram is missing from the jar's trailing special lane, and a `switch` in a later lane draws its case boxes in the earlier lanes too. One mechanism: a shape drawn outside `ug.draw(Ftile)` (`Swimlanes#drawWhenSwimlanes`).
2. **#358**: lanes with no instruction draw a 0 by 0 page here. The jar draws the empty lanes.
3. **#359**: `\l` and `\r` lose their alignment in a lane title, and do not break the line in an `if` condition (`Display#getWithNewlines`). `label-newlines.ts` is a second, partial copy of that method.

Not filed, from the review:

- Code review: `npm run codeql` fails on `js/bad-tag-filter` at `tests/unit/core/svek/svek-edge-sametail-comment.test.ts:16`, on the base (journal row 11). Revisit before the next push: fix it or dismiss it on GitHub.
- An activity refusal is numbered one line lower than the jar's, so it can tie with the sequence engine's and lose the error page to it (row `late`). See `.agent-notes/swk-render-hash-scope.md`.

## else-when-colour (ewc) — DONE 2026-12-13 (one commit on `feature/parity-queue`, #230; per-task history on the local tag `else-when-colour/pre-squash`)

A branch's own arrow colour, written in its parens, colours the connection from the condition to that branch: `else (-[#red]-> no)` on a two-branch `if`, and `elseif (y?) then (-[#red]-> yes)` under `!pragma useVerticalIf true`. `withBranchInColor` (`layout/conditional-builder-arrows.ts`) ports `Branch#getInColor` (`Branch.java:163-175`) in one place, and the three builders that upstream calls it from use it. An empty last `elseif` branch of a vertical `if` also takes its trailing arrow's colour. 36 authored rows in `tests/oracle/svg-conformance/activity-branch-colour.authored.test.ts`: 33 at 0 diffs, one neutral (the jar errors on the colour), two open (#353, #355). No corpus render moved. Brief: `plans/else-when-colour/`.

Follow-ons, all filed `queue:ready`:

1. **#353**: empty parens (`else ()`, `else (->)`, `elseif (..) then ()`) draw a blank label in the jar, and none here.
2. **#354**: `skinparam conditionStyle emptyDiamond` is ignored by the jar (`ConditionStyle#fromString`); we draw the empty diamond.
3. **#355**: under `useVerticalIf`, the coloured arrow before the `if` also colours the last-else connection (`topInColor`).
4. **#356**: `if (..) then ()`, `if (..) is () then`, `while (..) is ()`, `repeat while (..) is () not ()` and `endwhile ()` need a character in the parens (`(.+?)`), so the jar reads them differently or refuses them. Probes and oracles: `plans/else-when-colour/measurements/separable/`.

## empty-nested-signoff (ens) — DONE 2026-12-13 (one commit on `feature/parity-queue`, #229; per-task history on the local tag `empty-nested-signoff/pre-squash`)

The #229 ruling (2026-11-23) is carried out, with no code, test or pin change. `authored:json/empty-nested` keeps its drawing, and its residue (9.375 / 9.901 / 1 / 9) is an accepted Smetana-family delta: named in a paragraph of DIVERGENCES.md "Smetana-backed diagram types", signed as `authored-json/empty-nested` in `oracle/accepted-divergences.json`. Both records say that the last 1 px in y was not isolated to a source. Brief: `plans/empty-nested-signoff/`.

Follow-ons:

1. **30 other authored json-family rows** (json 20, yaml 9, hcl 1) are neither conformant nor named in DIVERGENCES.md. `residue.mts --all` prints them as `authored:` rows without `[conformant]`; the largest is `authored:json/nested-arrays` (3.262 / 2.933 / 3 / 0). 24 of them have no entry in `oracle/goldens/json-family-positional.json`, so no ceiling stops their residue growing. The keys are in `plans/empty-nested-signoff/decision-journal.md` row 7. #136's check must say how such rows count (commented there). No new issue.
2. **No gate retires an `authored-*` ledger entry.** `emitter.golden.test.ts` looks up `svg-*` ids only, so `authored-json/empty-nested` (and the ten `authored-utility/` ids) stay in force after their row closes. For the json family, a test can map `authored-<type>/<slug>` to the pin key `authored:<type>/<slug>` and fail when the row measures 0.

## include-walk-bundle-relative (iwb) — DONE 2026-12-13 (one commit on `feature/parity-queue`, #228; per-task history on the local tag `include-walk-bundle-relative/pre-squash`)

`render()`, `renderPages()`, `renderAll()` and `prepareIncludeStore()` draw diagrams that include the `archimate` bundle, and so does the docs playground. The prefetch walk in `src/core/include-resolver.ts` now tracks whose folder a text's relative targets resolve in (`TextOrigin`). In a file reached by `!include <…>` they are skipped, because the jar looks them up inside the library, where no file exists (`InputFileStdlib#getParentFolder`). In a theme that the user's own text names with `!theme … from <…>` they are still fetched, because the jar looks them up beside the diagram (`EaterTheme#getNewImportedFiles`), but a miss no longer ends the walk early. Targets in the user's own text keep their typed errors. `tests/integration/archimate-includes.test.ts` pins 12 sources to the jar at 0 diffs through the async path. `$ARCH_LOCAL = %true()` with `Archimate.puml` still ends on an error page, as in the jar. Brief: `plans/include-walk-bundle-relative/`.

Follow-ons:

1. **Computed include targets** (`!include $p`) are fetched literally and reject, though the docs say they are skipped (#352).
2. **A `<<$archimate/…>>` stereotype** loses its label or icon in class, object, class packages and sequence heads (#351, held behind #302 and #303).
3. **The current-folder port** (#247) must reproduce both folder rules above; commented there with the citations.

## svg-dimension-style (sds) — DONE 2026-11-25 (one commit on `feature/parity-queue`, #193; per-task history on the local tag `svg-dimension-style/pre-squash`)

`skinparam svgDimensionStyle false` drops the root `style`, `width` and `height` in the jar for every styled diagram: `TextBlockExporter.java:420` hands `skinParam.svgDimensionStyle()` to the SVG option with no diagram-type branch (`UgDiagram`/`NewpagedDiagram` call `styled`), and `SvgGraphics.java:795-799` writes the three attributes only when it is true. Only class and the unchromed description path returned the internal `SvgDimensionStyleFlag`. Now sequence (puma, teoz, `newpage`), state, activity and the chromed description path read `theme.svgDimensionStyle`, and the 13 klimt engines (timing, gantt, mindmap, wbs, salt, nwdiag, legacy activity, ebnf with regex, board, cheneer, wire, packetdiag, chart) read a new `svgDimensionStyle()` on their `SkinParam` port (`SkinParam.java:1216-1218`), for both the klimt option and the fragment. 47 authored probes in `tests/oracle/svg-conformance/svg-dimension-style.authored.test.ts`, all exact (23 gap rows, 11 controls, 13 push-forward: scale, dpi, handwritten, border, svginteractive, warning banner, dark mode, `FALSE`, a title). No verdict moved in any engine; d.ts byte-identical.

Follow-on:
- **#295 (`queue:ready`)**: an unterminated classifier body (`class A {` then `@enduml`) draws class `A`; the jar reports "Syntax Error?" because `isMultilineCommandOk` returns `null` when the source ends mid-command (`PSystemCommandFactory.java:391-409`).
- Not filed (pre-existing, nearest #227): bare `listsprites` lists the archimate sprites at `770x455` against the jar's `844x667`, with or without the flag; the jar keeps the root attributes there, so it is not a #193 row.

## activity-arrow-embed (aae) — DONE 2026-11-22 (one commit on `feature/parity-queue`, #188; per-task history on the local tag `activity-arrow-embed/pre-squash`)

An activity-3 arrow label holding `{{ … }}` now draws where the jar does. The jar's block is the full embed (`Snake.java:247` sees 61x68). `CompressionXorYBuilder` removes the gap the image does not occupy (`SlotFinder.java:84-109`, no `UImageSvg` branch), and `UGraphicCompressOnXorY` maps each draw call's own point through `ct()` (`:107-116`). So a label now rides compression on its first draw, and every later draw takes its own offset (`ActivityEdgeGeo.labelShapeDeltas`, the frame-title rule). The canvas inks the drawn label where it is drawn (`edgeLabelInk`/`edgeLabelDrawnTopLeft`), and the walk-time label box sizes lanes only. A switch case's leading `-> label;` replaces the case text (`Branch.java:231-238`); in a branch with no instruction the label stays the branch's special (`InstructionIf.java:165-167,183,196`, `InstructionSwitch.java:165-166`), for `if` and `switch`. The authored gate holds 50 rows at zero and none open. That includes act3 3 → 0, act3-open 30 → 0, and one probe per `Snake.withLabel` site (`gtile/*` is unreachable, `Gtile.java:47`). No verdict moved in any engine against `229a5a836`, and the d.ts files are byte-identical.

Follow-ons:

1. **`gh issue create` is denied in headless queue sessions** (`.agent-notes/aae-T4.md`); `gh issue comment` works. A brief that routes residuals to new issues should plan for that.
2. **Per-draw compression for other blocks.** Edge labels and frame titles now map each draw through `ct()`; `if-label`/`if-own-label` still move as one anchor (`shapes-of.ts#ifLabelTextAnchor`). A diamond label holding an embed after a text line would show it; no fixture yet.

## empty-block-ink (ebi) — DONE 2026-11-21 (one commit on `feature/parity-queue`, #187; per-task history on the local tag `empty-block-ink/pre-squash`)

The #187 ruling (2026-11-16) is carried out. An empty json/yaml/hcl block's ink now ends at `x + w - 1` / `y + h - 1`, as `LimitFinder#drawRectangle` records the only shape it draws (`LimitFinder.java:184-188`, `document-dimensions.ts`). A block with lines still reaches `x + w` through its cells' `UEmpty` (`TextBlockMarged.java:83`). `residue.mts --all` moved exactly 11 rows: `hcl/function-call` and `hcl/for-expression-empty-array` dw 1 → 0, six json rows dh 1 → 0, `json/jidata` 3 / 5 → 2 / 4, `authored:json/nested-arrays` dh 1 → 0, and `authored:json/empty-nested` dw 0 → 1 (U-REC, per the ruling). The 9 corpus ceilings are tightened, and both authored rows are now pinned in `json-family-positional.json`. In DIVERGENCES.md, the empty-container label sentence now states the measured mechanism (graphviz's single-space field plus PAD, 19.75 × 25.5, against Smetana's 15 × 17), and both hcl rows are in the row table. No verdict or survey field moved in any engine against `177d1d9e8`, and the d.ts files are byte-identical.

Follow-ons:

1. ~~**#229 (`needs-ruling`)**: `authored:json/empty-nested`'s node 9.375 / dh 9. Under L (each empty node at Smetana's 15 × 17) it falls to 1.000 / dh 1, so it is the empty-label item three times over. Under E+S1+L, 1 px of y is left on the `n` node and the canvas, which is not the U-CLIP class, so the row is not named yet.~~ Done by #229 (empty-nested-signoff, 2026-12-13): the 2026-11-23 ruling accepts the deltas as the Smetana family, the last 1 px included. The row is named in DIVERGENCES.md and signed in `oracle/accepted-divergences.json`; no code changed.
2. **The DIVERGENCES Smetana row table has no gate against the positional pin.** `yaml/bafemu`, `jozapu` and `ketunu` had gone stale since `cfb9ecd55`; ebi corrected their residue. bafemu and jozapu now measure 0 positional residue but are still non-conformant, so their mechanism cells need a re-diagnosis. A table/pin consistency test would catch the drift (`.agent-notes/ebi-T2.md`). It should also cover the `authored:json/empty-nested` paragraph and its ledger entry, which copy the pin's four values by hand.

## embedded-diagram-preprocess (edp) — DONE 2026-11-21 (one commit on `feature/parity-queue`, #185; per-task history on the local tag `embedded-diagram-preprocess/pre-squash`)

The #185 ruling (option C) said to re-measure once upstream shipped the fix. Upstream `58b9b3d53ee` (#3016) preprocesses a one-line embed's body (`EmbeddedDiagram.java:89-103`, a non-null `DefinitionsContainer` → `BlockUml.java:149-160` runs `TimLoader`) and is in the pin `a720bdd`, so `nacave-78-dijo807` and `subdiagram-theme-1` are conformant. Both are pinned in the svg-class ratchet (1152 entries) through `plans/embedded-diagram-preprocess/tools/pin-goldens.mts`; no `oracle/accepted-divergences.json` or `DIVERGENCES.md` entry (D1). Upstream's five `vega/nonreg/group3015` cases plus an outer-variable probe are in `tests/fixtures/embedded-diagram-3015/`, compared against jar oracles on the page and inside the decoded `data:image/svg+xml` payloads (`compareSvg` skips them). An embed's lines are now labelled `block`, as `BlockUml.convert` labels them (`BlockUml.java:119-127`), so a broken embed's error page prints `[From block (line N) ]` (internal `InternalRenderOptions.sourceDescription`; d.ts unchanged). `census-class.json` refreshed (0-diff 1114 → 1151). 0 verdict movers in every engine against `ed104a1f6`. No issue filed.

Follow-ons:

1. **D5, open on #185**: an embedded error page draws our banner (`plantuml-engine version …`) where the jar draws `PlantUML version $version$ …`. The 2026-10-10 ruling covers top-level error pages only. No corpus row has a broken embed; the edp test sets that one text element aside.
2. **41 files cite `EmbeddedDiagram.java:N` from older pins** (`.agent-notes/edp-plan.md`); edp re-cited only the lines it touched. A separate re-citation PR.
3. **`EmbeddedDiagram#getNeutrons` returns one neutron at a720bdd** (`EmbeddedDiagram.java:289-292`); the port still throws (ADR-9). An embed inside a wrapped line may differ; unmeasured (`.agent-notes/edp-T1b.md`).

## version-key-tools (vkt) — DONE 2026-11-21 (one commit on `feature/parity-queue`, #182; per-task history on the local tag `version-key-tools/pre-squash`)

`testdot`, `keydistributor`, `keygen`, `keyimport [key]` and both `keycheck` forms (the one-argument one of upstream 3a4d1675141 among them) now draw a plantuml-engine page where they drew `Syntax Error?`: `PSystemVersionFactory.ts` claims all six of upstream's regexes (`PSystemVersionFactory.java:62-87`), in upstream's classes (`PSystemVersion.createTestDot`/`createKeyDistributor`, new `PSystemKeygen`, `PSystemKeycheck`), by maintainer ruling on #182 (2026-11-13, "inspired by, not conformant"). `testdot` prints `fullDescription()` and `<b>@knowvah/dot-engine</b> ""2.12.3""` (`DOT_ENGINE_VERSION` in `core/version.ts`, drift-pinned to the installed package and `package.json`); the key pages print the `about` header and lines that say this port has no Professional Edition and decodes no key. `PLSSignature` decoding and every branch it gates are cited, not ported (D3). Ten authored rows in `tests/fixtures/utility/`: `cov-keydistributor` is conformant at 0; seven are signed in `oracle/accepted-divergences.json` as `authored-utility/<slug>` (testdot 29, keygen family 28, keycheck 9); two refused near misses score the error-page residual 5. `DIVERGENCES.md` gained "Key tools and `testdot` describe plantuml-engine". The test harness's "our error page" detectors now share `tests/helpers/our-error-banner.ts` (it also requires the banner's `MY_GREEN` fill), because the testdot page prints `fullDescription()` too. 0 verdict movers in every engine against `e490366c6`; d.ts byte-identical. No issue filed.

Follow-ons:

1. **D7 question on #182** (review comment, not a block): should `version` adopt rulings 2-4 so it prints the same Graphviz block as `testdot`, as upstream's two pages do? **Answered 2026-11-23: yes (#232); done in `version-dot-status`, 2026-12-13.**
2. **`build-authored-baseline.mts` lags `authored-baseline.json`** (`.agent-notes/vkt-T2a.md`): its SPECS still carry pre-rename reasons and listsprite's pre-port `parityGap`, and `cov-refuse-about`, `cov-charlie-leading-tab`, `cov-noise-not-noise` measure 5 against pins 7/6/7 (already at the base). The `cov-version` and `cov-testdot` SPECS are current (`version-dot-status`, 2026-12-13). Bring the rest up to the JSON and re-pin before the next full `--write`.

## stdlib-aws-v1 (sa1) — WITHDRAWN 2026-12-14, after release 0.5.0 (one commit on `feature/parity-queue`, #226; per-task history on the local tag `stdlib-aws-v1/pre-squash`)

The mission packaged the legacy `aws` (v1) bundle, and 0.5.0 released it. The maintainer ruled the same day not to ship it: the library is MIT (milo-minderbinder/AWS-PlantUML), but no licence was found for the Amazon artwork in its sprites. AWS icons come from `awslib14` only. The demo editor fix, the stale-copy check, the licence checks of the docs site and the documentation corrections stay. Decision: `plans/stdlib-aws-v1/decisions.md` D7.

Follow-ons: none filed. `.agent-notes/sa1-T5.md` lists two stale statements in other packages.

## playground-stdlib (ps) — DONE 2026-11-21 (one commit on `feature/parity-queue`, #172; per-task history on the local tag `playground-stdlib/pre-squash`)

`!include <bundle/…>` works in the docs playground for every bundle the workspace stdlib packages ship (`C4`, `archimate`, `cloudinsight`, `cloudogu`, `bootstrap`, `bootstrap1.13.1`, `awslib14`, `awslib`, `tupadr3`). `docs-site/.vitepress/theme/playground-render.ts` builds a `stdlibRegistry` of static `import()` thunks, and a sequencer awaits `prepareIncludeStore` then calls `renderSync`, dropping superseded results; `StdlibChunkLoadError` goes to the error pane. `npm run docs:stdlib` copies the remote bundles' assets, with their licence files, to `/stdlib/<bundle>/`. `docs.yml` and the `e2e` job restore the vendored stdlib and run `build:stdlib` (unverified until CI runs). No `src/` change; `dist/*.d.ts` identical. Each stdlib bundle is its own lazy chunk (entry chunk +22.8 KB); the site grows by 37 MB of `/stdlib/` assets.

Follow-ons:

1. ~~**Legacy `aws` v1** (the issue's own repro) is in no package~~: ruled out on 2026-12-14 (#226), entry above.
2. **Jar-internal sprites and emoji** draw without artwork in the browser: `assetStore` is synchronous and nothing prefetches those assets (#227, D5 verdict "needed", measured 9/9/1 diffs → 0).
3. ~~**`archimate` via `render()`/`prepareIncludeStore`** errors~~: done 2026-12-13 by iwb (#228), entry above; its e2e case is a `test`.

## state-note-embed (sne) — DONE 2026-11-17 (one commit on `feature/parity-queue`, #168; per-task history on the local tag `state-note-embed/pre-squash`)

A `{{ … }}` block in a state note now draws as the one `<image>` the jar's `EmbeddedDiagram` atom draws, at `(marginX1, marginY)` (`Opale.java:127`). `src/diagrams/state/state-note-stripes.ts` builds a note body's stripes the way `BodyEnhanced2#getArea` builds its blocks (separators decorated, an embed's lines kept whole), each block through the shared label stripe walk (`state-label-style.ts#segmentStripes`/`placeStripes`); the note's box stays on `buildNoteBody`. `src/diagrams/state/state-embed-draw.ts` draws an atom for labels and notes alike (D3) and a separator as the `UHorizontalLine` inside the note's `UGraphicStencil`. A `note on link` is sized and drawn the same way (`ComponentRoseNote` is `enhanced`: `BodyFactory.create3`), through one `measureStateLinkNoteDim` that all four callers share. The state note reader now takes an embedded block as one step (`state-note-multiline.ts`, calling `multiline-candidate.ts`'s port of `PSystemCommandFactory#addOneSingleLineManageEmbedded2`), so an `end note` inside `{{ }}` is body, and an unterminated `{{` or a note never closed is `Syntax Error?` at the note line, as in the jar. `timing/cov-embedded-state` and `wire/cov-embedded-state-note` are at 0 and leave both gates' `OPEN_ROWS`; 20 authored rows in `tests/fixtures/state-note-embed/` (16 at 0 with the jar's `<image>`s, 4 error pairs), held by `state-note-embed.authored.test.ts`. Nothing was lost in any engine, and no divergence was added.

Follow-ons:

1. **An embed-free state note with a `--`/`==`/`..`/`__` separator** draws the separator as text (#209): the stripe path's block walk already handles it, behind the embed guard D2 kept.

## legacy-partition-link (lpl) — DONE 2026-11-17 (one commit on `feature/parity-queue`, #157; per-task history on the local tag `legacy-partition-link/pre-squash`)

A legacy activity link to a partition draws as the jar draws it. The edge names the group's special point (`Cluster.getSpecialPointId`, now exported from `src/core/svek/Cluster.ts`); a linked cluster declares it inside the `a`/`p0`/`i`/`p1` wrappers, under swimlanes `a`/`i` only (`wrapperLevels` gained that branch, shared by builder, emitter and node order), and under kermor not at all (`DotInputNode.implicit`: graphviz's default node, `ClusterDotStringKermor.java:69-165`). The solve trims the spline to the partition box (`simulateCompound`), the draw pulls it to the package's magnetic border (`Cluster.ts` now keeps it for a symbol-less PACKAGE, opt-in) and shifts a group self-link the jar's way (`SvekEdge.java:863-869`). `partition-link` 21 → 0 plus 10 authored fixtures, all 0, DOT pinned EQUAL; `OPEN_ROWS` is the ELK/Smetana trio only. No issue filed. Follow-on (`.agent-notes/lpl-T2a.md`): description's cluster magnet does not set the PACKAGE flag; three engines each carry the group-autolink shift.

## unread-theme-fields (utf) — DONE 2026-11-17 (one commit on `feature/parity-queue`, #156; per-task history on the local tag `unread-theme-fields/pre-squash`)

`businessActorFill` and `businessUsecaseFill` are gone from `ThemeGraphColors`, from every built-in theme and from `SIMPLE_SELECTOR_MAPPINGS` (`actor.business`, `usecase.business`), by maintainer ruling on #156 (option 1). Nothing read them: a business actor or use case fills from its own signature's `BackGroundColor` (`EntityImageDescription.java:143-152,164-166`), read since dss T3a through the `actor-business`/`usecase-business` buckets. Absence pins cover the four built-in themes and `computeSimpleSelectorOverrides`. `dist/plantuml-engine.d.ts` lost exactly the two members; `CHANGELOG.md` names it under Removed. 0 verdict movers in every engine against `1689e015e`; every `parity-*.json` moved only `generatedAt`. No issue filed, no follow-on.

## version-builtin (vb) — DONE 2026-11-17 (one commit on `feature/parity-queue`, #155; per-task history on the local tag `version-builtin/pre-squash`)

`%version()` now returns this port's version (`versionString()`, `0.2.0`) by maintainer ruling on #155 (option c), where upstream returns `Version.versionString()` (`GetVersion.java:63-66` → `Version.java:47-49`) and the dev-build oracle prints `$version$`. The change is one line in `createDefaultTimEnvironment()` (`TimEnvironment.ts`); `GetVersion` keeps its environment seam (D1). No `0.0.999` fallback was added, because no reachable path yields an unknown version (D2). Two corpus rows moved, and both are signed in `oracle/accepted-divergences.json`: `svg-activity/rekefe-90-baju604` (diverged, the 5 legend-line attributes, maxDelta 2.65 → 16.95) and `svg-c4/kipive-74-lele070` (was conformant as a pair of error pages; the jar refuses `$version$` but accepts `0.2.0`, so now we draw where the dev-build oracle errors; accepted on #206, 2026-11-17). Its refusal and routing baselines were re-pinned. `DIVERGENCES.md` gained "`%version()` prints this port's version". d.ts byte-identical. Follow-on: **#205**, where `2.13.0` then `0.2.0` draws a class diagram and the jar falls through to description (pre-existing, found while measuring kipive-74).

## class-comment-bytes (ccb) — DONE 2026-11-16 (one commit on `feature/parity-queue`, #151; per-task history on the local tag `class-comment-bytes/pre-squash`)

`compareSvg` drops comments, so 154 of the 1234 class/object golden-ratchet pins were "conformant" with the wrong `<!--...-->` bytes. Three upstream mechanisms covered all of them. D1: only `EntityImageClass` and `EntityImageDescription` write an entity comment (`GeneralImageBuilder.java:107-242`), so objects, maps, json and states write none (`renderer-group.ts#entityImageCommentKind`). D2: a hidden node or edge draws through `UHidden` (`SvekResult.java:82-101`) after `AbstractUGraphic#draw` has written its comment (`:128-131`), so it leaves exactly its comment, and a hidden link still takes its id (`SvekEdge.java:944`, so its visible twin is `-1`). D3: every comment prints `Entity#getName()`, the quark name, fixed when the quark is made under the separator of that moment, now stamped as `Classifier.quarkName`/`Namespace.quarkName` at creation (`class-namespace.ts#quarkNameOf`). Both ratchets now assert comment bytes on the render they already make (`comment-bytes-gate.ts`; both `comment-open.json` lists are empty), and `tests/oracle/svg-conformance/class-comment-bytes.authored.test.ts` holds 19 rows (18 probes and the issue fixture): 17 at zero, 2 open on #203. All 955 cached class/object rows compare equal in comments. No verdict or diff count moved in any engine; d.ts byte-identical.

Follow-ons:
- **#203 (`queue:ready`)**: after a mid-diagram `set namespaceSeparator`, a bare name is looked up by recomputing `leafName(id, current sep)` (`class-namespace-resolve.ts:316-345`), not by the names `Plasma` registered at creation (`Plasma.java:63-108`): an extra leaf in `separator-changed-mid` (335 diffs), a missing one in `separator-none-then-dot` (157). Reading `Classifier.quarkName` there is the likely fix.
- **#204 (`queue:ready`)**: a note with a single link takes its host's hidden flag (`CucaDiagram.java:769-776,799-819`), so the jar hides a note on a hidden class; ours draws it (the D5 rule at `renderer-leaf.ts:165-170`), 12 diffs on `hidden-class-with-note`.

## emoji-edge-artwork (eea) — DONE 2026-11-16 (one commit on `feature/parity-queue`, #150; per-task history on the local tag `emoji-edge-artwork/pre-squash`)

Upstream's `Emoji.retrieve` is one global table (`Emoji.java:111-118`), so every creole line draws an `AtomEmoji`'s artwork (`AtomEmoji.java:66-68`, `Emoji.java:175-182`); ours handed the emoji store only to the desc path (`descAtomOps`), so `buildTextBlock` drew the platform glyph on edge labels. The registry-backed `AtomImageResolver` now carries the store (`emojiArtwork`) and `drawAtoms` draws through `drawEmojiAtom`, with byte-identical output when no store is wired. `SvekEdge#drawEndText` and `measureQuantifierBlock` take the label's resolver (`SvekEdge.java:328-340`: one `skinParam`), so a quantifier draws its emoji and sizes its sprite, and legacy activity's edge input carries the registry resolver. `emoji-mixed-edge` left `PENDING`. 19 authored probes in `tests/oracle/svg-conformance/emoji-edge-artwork.authored.test.ts`: 13 at zero, 6 open on #199-#202. No verdict or diff count moved in any engine; d.ts byte-identical.

Follow-ons:
- **#199 (`queue:ready`)**: the class engine sizes and draws its edge label (`class-edge-label-measure.ts:225`) and quantifier (`edge-label-box.ts#computeQuantifierBox`) as raw text, so `<:name:>` is measured as glyphs (58 and 97 diffs).
- **#200 (`queue:ready`)**: a description group title draws the glyph (`buildClusterTitle` passes `descAtomOps` no `emojiArtwork`) and its tab moves (7.167 vs 6), 39 diffs.
- **#201 (`queue:ready`)**: the state transition label's own creole block (`state-label-style.ts#labelCreoleBlock`) gives the emoji no width and no artwork, 3 diffs.
- **#202 (`queue:ready`)**: every description note, standalone or on a link, draws no artwork: `buildNoteBody` calls `buildDesc` with no `emojiArtwork` (`leaf-sizing.ts:247-277`), and the link note gets `undefined` sprites (`renderer-edge.ts:205`), 9 diffs each.

## usymbol-group-scale (ugs) — DONE 2026-11-16 (one commit on `feature/parity-queue`, #149; per-task history on the local tag `usymbol-group-scale/pre-squash`)

Under `scale`, `SvgGraphics#format` multiplies every emitted number by the document scale (`SvgGraphics.java:467-474`), so upstream's cluster, drawn in layout units through the scaled `UGraphic`, scales every literal inside `USymbol#asBig` as well. Ours drew the pre-scaled `NamespaceGeo` at scale 1, so every non-folder USymbol group left its literals unscaled (the node's 10 px corner, the rectangle's `2 + dimStereo` title offset, the database's 20 px cap). `renderNamespaceUSymbol` now unscales the geo and theme and draws with `SvgOption.scale`, as the #140 leaf does. The cluster header stereo (displayed stereotype and group legend) was a 3-dp string spliced unscaled on every draw path. It now keeps a deferred twin (`ClusterHeaderStereo.deferredBody`), which `placedClusterHeaderBody` formats once at the factor, on the USymbol and folder/rect paths. 37 authored probes in `tests/oracle/svg-conformance/usymbol-group-scale.authored.test.ts`: 34 at zero, 3 open on #196/#197. No verdict or diff count moved in any engine; d.ts byte-identical.

Follow-ons:
- **#196 (`queue:ready`)**: `package X <<Group>>`/`<<Partition>>` draws the folder tab, because `class-container.ts#USYMBOL_REGISTRY_TO_KEYWORD` maps neither name; upstream draws `USymbolFrame#asBig` (`CommandPackage.java:179-183`, `USymbols.java:81,87`). 84 diffs at every scale.
- **#197 (`queue:ready`)**: `skinparam packageFontSize` sizes and draws a USymbol group's title. Upstream's title style is `{…, <usymbol>, composite, title}` with no `package_` (`ClusterHeader.java:152-160`). 101 diffs at every scale.
- ~~**#198**: the class ELK path ignores `scale` entirely.~~ **Struck by class-scale-export (2026-12-23):** svek and ELK both export through core `exportTo`.

## usecase-title-style (uts) — DONE 2026-11-16 (one commit on `feature/parity-queue`, #148; per-task history on the local tag `usecase-title-style/pre-squash`)

A usecase is drawn by `EntityImageDescription` in the jar (`GeneralImageBuilder.java:169-175`; `EntityImageUseCase` is never constructed), so its border reads `styleTitle`, `{root, element, componentDiagram, usecase[, business], title}`, on the entity's own builder (`EntityImageDescription.java:142-153`, `Entity.java:755-767`). Ours modelled the dead class: no `title` in the signature, and the diagram's last builder. `description-entity-style.ts` now takes the usecase down the shared path, so `skinparam titleBorderColor`/`titleBorderThickness`/`titleBackgroundColor` and `<style> title { }` reach it, and a `<style>` declared after it does not (no skinparam). 12 authored probes in `tests/oracle/svg-conformance/usecase-title-style.authored.test.ts`: 11 at zero, 1 open on #195. No verdict or diff count moved in any engine; d.ts byte-identical.

Follow-on:
- **#195 (`queue:ready`)**: with `allowmixing`, the class engine strokes a mixed-in usecase and actor from flat theme tiers (`renderer-usymbol-entity-style.ts#resolveForecolor`/`#resolveStroke`), never the merged `styleTitle`, so `title*` skinparams miss them (`skin-title-allowmixing`, 61 diffs).

## description-entity-images (dei) — DONE 2026-11-16 (one commit on `feature/parity-queue`, #147; per-task history on the local tag `description-entity-images/pre-squash`)

The description factory registers `CommandCreateMap`, `CommandCreateJson`, `CommandCreateJsonSingleLine` and `CommandCreateDomain` (`DescriptionDiagramFactory.java:129-137`) and draws each leaf with its own image (`GeneralImageBuilder.java:183-187,235-256`); this port had neither, so every such source was a Syntax Error page. Ported to core: `EntityImageJson` + `TextBlockCucaJSon`, `TextBlockMap` + `EntityImageMap` (over the existing `BodierMap`), and `BoxedCharacter`, `EntityImageDomain`, `EntityImageMachine`, `EntityImageDesignedDomain`, `EntityImageRequirement` (`src/core/descdiagram/`, letter outlines captured from the jar). `gacoxo-93-guti295`, `liripi-72-kefa167`, `rukitu-26-seme622` and ten authored `dei-*` fixtures are conformant, dotEqual and pinned. No conformant row lost in any engine; d.ts byte-identical.

Follow-ons:
- **Problem Frames legacy skinparams (not filed: `gh issue create` was denied in the unattended run; file it).** The four images read `ColorParam.<x>Border/<x>Background`, `LineParam.<x>Border` and `FontParam.DESIGNED_DOMAIN/MACHINE/..._STEREOTYPE` through `SkinParamUtils.getColor`/`getThickness`/`FontConfiguration.create` (`EntityImageDomain.java:90-97,128-132` and siblings; defaults `ColorParam.java:73-76`, `FontParam.java:132-139`); `description-entity-image.ts` draws the defaults. Probe: `skinparam domainBackgroundColor #FFAAAA` + `skinparam machineBorderColor #0000FF` over a `<<Lexical>>` and a `<<Machine>>` domain: jar `fill="#FAA"` / `stroke:#00F`, ours `#FFF` / `#000`. `legacy-stereotype-font.ts` is the precedent for reading a legacy chain off `preprocessed.skinparam`. Labels: `parity`, `queue:ready`.
- **D1 shared seam (its own mission).** Class (`class-json-sizing.ts`, `class-map-sizing.ts`) and state (`state-json-sizing.ts`) keep their own json/map copies; re-point them at the core `EntityImageJson`/`EntityImageMap`/`TextBlockMap` in a dedicated shared-seam mission, measured against every class and state pin.

## unresolved-colour (ucol) — DONE 2026-11-15 (one commit on `feature/parity-queue`, #145; per-task history on the local tag `unresolved-colour/pre-squash`)

A colour token the jar cannot parse still draws a valid colour wherever the jar draws, and each call site picks it from one `HColorSet` method (`HColorSet.java:58-76`). Class and description stored the raw token, which reached `fill`/`stroke`. Ported per site: an arrow-style token is `getColorOrWhite` (`WithLinkType.java:161-163`; class T2a, description T3a), a `name:value` part is `getColorOrNull` and its null clears the key (`Colors.java:111-113`; class T2b, description T3b), and a `<style>` value is `ValueImpl.asColor` → `getColorOrWhite` (`ValueImpl.java:92-108`; T2c, in the shared element-scope bucket writer and the class cascade). T2b also replaced the class link's trailing-colour grammar with upstream's `COLORS_REGEXP`: `A --> B #line:red` had drawn `:red` as a label. The refusal gate now asserts that every committed fixture draws only `#hex`/`none`/`black`/`white`/`url(#id)` (`tests/helpers/svg-colour-validity.ts`), and 28 probes hold the behaviour at zero in `tests/oracle/svg-conformance/unresolved-colour.authored.test.ts`. No conformant row was lost in any engine.

**What remains (follow-ons, none blocks #145):**

1. **#189 (`queue:ready`)**: activity-3 `-[#zzblue]->`. The jar errors (`HtmlColorAndStyle.java:100` `getColor`); we draw the default. Mirror the error or sign the row (2026-10-10 rule); if we draw, it is #143's neutral, not the default.
2. **#190 (`queue:ready`)**: `object X #line:<c>`. The jar errors for every `name:value` (`CommandCreateEntityObject.java:140-142` passes the whole capture to `getColor`); we draw.
3. **#191 (`queue:ready`)**: `actor X #line:<c>` routes to sequence; the jar's sequence factory fails on the same `getColor` (`CommandParticipant.java:183-185`) and description draws.
4. `class-arrow-multi` (`-[#zzblue;#red]->`), `seq-declared-arrow` and `seq-participant-line`: both sides error, conformant under the 2026-10-10 rule. No issue. The brief had `class-arrow-multi` as "we draw"; we error, and did at the base.

---

## edge-label-embed (ele) — DONE 2026-11-15 (one commit on `feature/parity-queue`, #144; per-task history on the local tag `edge-label-embed/pre-squash`)

A `{{ … }}` in a svek link label is one `EmbeddedDiagram` stripe in the jar (`SvekEdge.java:299-300` → `CreoleParser.java:146-170`). State, description and legacy activity measured and drew it as text; class measured a lone `{{` as text. The walk, the atom and `SheetBlock1`'s stacking now live in `src/core/svek/edge-label-embed.ts`. `state/xetase-70-zaza808` is conformant and pinned (state 299/299), and 29 authored probes hold the behaviour in `tests/oracle/svg-conformance/edge-label-embed.authored.test.ts` (27 at zero, 2 open on #188). No conformant row was lost in any engine.

**What remains (follow-ons, none blocks #144):**

1. **#188 (`queue:ready`)**: activity-3 arrow labels (`FtileFactoryDelegator.java:103-112`) draw the embed at the right size but in the wrong place (61x68 at y 83.444 vs 92; the open probe moves every node 31.5 lower). Probes `act3`, `act3-open` are open rows in the authored gate.
2. **Description dzeta for embed-free labels** (`link-edge-attrs.ts#computeLinkDzeta`): the jar eats the margined creole block (`SvekEdge.java:1159-1203`), and ours eats one unmargined line. It only matters when `/10` beats the 35 nodesep floor (a horizontal label wider than ~330 px). No corpus row is known to hit it (`.agent-notes/ele-T2a.md`).
3. **Harnesses that bypass `renderSync`** must register the nested renderer before layout, or a `{{` measures 42x42 (`.agent-notes/xetase-embedded-diagram-label.md`). The class and state harnesses now do this.

---

## hcl-yaml-oracle-gap-rows (hyogr) — DONE 2026-11-15 (one commit on `feature/parity-queue`, #142; per-task history on the local tag `hcl-yaml-oracle-gap-rows/pre-squash`)

#109 captured 12 `@starthcl` and 4 `@startyaml` rows that no gate held. 7 hcl rows are pinned zero-diff in `oracle/goldens/svg-hcl/ratchet.json` (1 → 8, with a per-type ratchet floor). 3 hcl rows pass the jfp D3 proof and are named in the DIVERGENCES Smetana row table (U-REC, U-ARROW, U-CLIP). The 4 yaml rows are byte-identical twins of named rows (source, oracle and render), and are named by paragraph. 2 hcl rows wait on #187. There is no `src/` change, and no conformant row was lost in any engine.

**What remains (follow-ons, none blocks #142):**

1. ~~**#187 (`needs-ruling`)**: `hcl/function-call` and `hcl/for-expression-empty-array`. (a) DIVERGENCES' empty-container label rationale ("`''` reproduces Smetana's no-text-extent outcome") is measured false: graphviz gives an empty record field a space glyph plus PAD (`shapes.c:3436-3438`), 19.75 in-rank against Smetana's 15, which is 2.375 px of node Δ. (b) The faithful `LimitFinder` ink for an empty block (`x+w−1`, `LimitFinder.java:184-188`) closes their dw and moves 10 rows toward the jar, but raises `authored:json/empty-nested` dw 0 → 1, a U-REC cancellation. The fix and its measurement are in the hyogr journal, T2a row.~~ Done by #187 (empty-block-ink, 2026-11-21): K landed (`document-dimensions.ts`, `LimitFinder.java:184-188`), 10 ceilings tightened, `authored:json/empty-nested` pinned at dw 1 (U-REC); the label sentence corrected and both rows named in the row table. empty-nested's node / dh residue was accepted on 2026-11-23 (#229).
2. **DIVERGENCES.md is three files concatenated**: `82b9128ea` (2026-11-06) spliced older copies of the whole file in after line ~462 (`## General` at 15, 475 and 847). It needs a dedicated cleanup PR that diffs the tail copies for unique text first (`.agent-notes/hyogr-T2b.md`).
3. **Edge `penwidth` is not forwarded** by `graph-layout-build-edges.ts`. Upstream never sets it, so nothing is wrong today, but an S1 counterfactual that only sets the attribute measures nothing (`.agent-notes/hyogr-T2a.md`).

---

## dot-oracle-gap-rows (dogr) — DONE 2026-11-14 (one commit on `feature/parity-queue`, #141; per-task history on the local tag `dot-oracle-gap-rows/pre-squash`)

The 57 `@startdot` rows #109 captured were in no ratchet. 55 are now pinned in `oracle/goldens/svg-dot/ratchet.json`: 47 zero-diff rows at T1, and 8 jar error pages at T1b. The error pages are conformant under the 2026-10-10 rule, held by score, with error parity asserted. The ratchet holds 60 rows; the dot survey reads 60 / 2 / 0, unchanged. 0 conformant losses in any engine, and no `src/` change.

**What remains (follow-ons, none blocks #141):**

1. **#186 (`needs-ruling`)**: `quoted-labels` and `skinparam-font-color`. The oracle host's graphviz kerns `Node A` through pango (Times New Roman), and dot-engine's `LutTextMeasurer` has no kerning (dogr T2; `.agent-notes/dogr-T2.md`). The options are a host-font divergence, or a font-derived kern table in `@knowvah/dot-engine`. The same mechanism reaches any dot-engine-measured label with a kern pair (svek edge labels too), so a dot-engine kern table would need the every-engine survey.
2. **Error-page pins in zero-diff ratchets**: other zero-diff ratchets can reuse T1b's shape for survey-conformant jar error pages: `jarError` + `weightedScore` + `diffCount` on the entry, AC1/passthrough filtered to non-error rows, and error parity via `setErrorPageObserver`. The pin tool has a `--jar-error` path (`plans/dot-oracle-gap-rows/tools/pin-goldens.mts`).
3. **Pinning drifts the parity report**: any `ratchet.json` change needs `npm run parity:dashboard` in the same task. The D9 drift gate reads the pinned count and last-pin date (`scripts/parity-dashboard-goldens.ts:157`). Briefs should not defer the dashboard to survey batches.

---

## class-oracle-gap-rows (cogr) — DONE 2026-11-14 (one commit on `feature/parity-queue`, #140; per-task history on the local tag `class-oracle-gap-rows/pre-squash`)

The 151 class rows #109 captured were in no ratchet. 148 are now conformant and pinned in `oracle/goldens/svg-class/ratchet.json`: 110 at T1, plus 38 driven to zero by porting the upstream mechanism each lacked (T1b, T2a-T2e, T3a-T3f, T4a-T4h, and the splits T4f2, T4f3, T4h2). The class survey reads 871 / 3 / 0 (was 834 / 19 / 21); 0 conformant losses in any engine.

**What remains (follow-ons, none blocks #140):**

1. **#185, closed out by embedded-diagram-preprocess (edp)**: `nacave-78-dijo807` and `subdiagram-theme-1` put `!theme` inside a one-line `{{ }}` note embed. Upstream's #3016 fix (`58b9b3d53ee`, `EmbeddedDiagram.java:89-103` → `BlockUml.java:149-160`) preprocesses the embed, and it is in the oracle pin `a720bdd`, so both rows conform since that re-pin. edp pinned them in the class ratchet; no divergence is recorded.
2. **`vanadi-41-geru001`** is accepted under the Smetana ruling (nested yaml image 1 px, `oracle/accepted-divergences.json`, cogr D4). A yaml-engine fix that closes it retires the entry.
3. **Three unpinned, non-#109 conformant class rows** (D1): `luzive-62-zote562`, `sadamo-18-siva346`, `zuduxu-90-kosi876`. Pin them with `plans/class-oracle-gap-rows/tools/pin-goldens.mts`.
4. **No class `diff-baseline`** (D2): open class rows are not held shrink-only. The mission did not need one; the measurer was the record.
5. **`compareSvg` never reads inside an embed's data URI**, so an embed row can hold wrong nested content at n=0 (T4f3 found the nested `<!--entity c1.comp12…-->` comment against the jar's `<!--entity comp1234-->`). `renderer-usymbol-entity.ts` names the entity comment by `classifier.id`; the jar uses the leaf name.
6. **Description multiline openers drop their url** (`applyElementDecorations`), the twin of cogr T3d's class fix. No corpus row shows it.
7. **Early links in description**: description's generation-count style thunk keeps every skinparam in every generation, so a description link made before a `skinparam` may be over-themed (cogr T4h2 ported positional builders for class only). No row shows it.
8. **#149 (scale)**: cogr T4c fixed scaled USymbol *leaves*; the group-title path `class-namespace-usymbol-shape.ts#renderNamespaceUSymbol` has the same root (draws pre-scaled inputs at scale 1).
9. **JSON/YAML cell creole**: size-tagged, linked, image, bullet and tab cells stay on the plain path (cogr T4e); no row uses them.

## sequence-oracle-gap-rows (sogr) — DONE 2026-11-13 (one commit on `feature/parity-queue`, #139; per-task history on the local tag `sequence-oracle-gap-rows/pre-squash`)

The 94 sequence rows #109 captured had no `diff-baseline.json` row, so no gate held them. All 94 are now conformant and pinned (86 at T1, 8 by porting one upstream mechanism each), plus 11 authored rows (9 `sogr-partition-*`, 2 `sogr-anchor-*`). The sequence survey is 1248/1248 conformant; 0 conformant losses in any engine.

**What remains (follow-ons, none blocks #139):**

1. **`repin-sequence-baselines.ts` cannot add rows (sogr D2).** A capture that adds sequence rows needs `plans/sequence-oracle-gap-rows/tools/seed-baseline.mts` (mission-local) before pinning. Teaching the shared script to seed missing rows would remove the step.
2. **Anchor on a `messageExo` that carries a note.** T3a records note-wrapped tile extents only for `message` owners (`sequence-layout-note.ts`); an exo owner's chain extent is (0,0), so an anchor on an exo message with a note still reads the bare `CommunicationExoTile`. Not checked against a jar oracle.
3. **`--++` on a self message.** `AbstractMessage.addLifeEvent` (`:159-164`) rejects an ACTIVATE after a same-message DEACTIVATE on one participant; the port's default `--++` order is unprobed for self messages (T3c only fixed `++--`).
4. **Note-group constraint order.** `scanEvents` pushes `/ note` group constraints before message constraints; Java registers them in tile order (T2b; no row moves today).
5. **No `UClip` in the klimt port.** T3b reduced `UClip`'s line, polygon and text rules for link anchors in `renderer-link-anchor.ts`, following the port's geometry-space pagination (`sequence-page.ts`). A real `UClip` would let every shape answer to the page clip the way upstream's drivers do.
6. **No page-2 differences** were found (`teoz-ng-001-5` page 2 is 0 diffs). No authored row was left open.

## partition-skinparam-order (pso) — DONE 2026-11-13 (one commit on `feature/parity-queue`, #138; per-task history on the local tag `partition-skinparam-order/pre-squash`)

An activity frame (`partition`, `group`, `package`, `rectangle`, `card`) takes its fill, line and title colour from ONE merged style, built at the command from the builder current there (`CommandPartition3.java:160-161`, `FtileGroup.java:99-102`). `Partition*` (on `composite`) and the symbol's own key are equally specific, so the later declaration wins (`DarkString.java:54-57`), and a key declared after the frame never reaches it. The existing hidden resolver became the public `graph.activity.compositeStyleOf` (beside `boxStyleOf`); `activity-renderer-composite.ts` reads the three colours off `node.compositeStyle` after the gated stereotype and bucket tiers and before the flat tiers (pso D2), which stay as the fallback for a hand-built theme. Rows: 43 planned + 5 authored `<engine>__frameorder-*` in `diagram-style-scope`; 15 open → 0, 33 guards stay at 0. d.ts: the field, `ActivityCompositeStyleResolver` and its JSDoc only. 0 verdicts moved in any engine (every survey file changed only `generatedAt`).

**What remains (follow-ons, none blocks #138):**

1. **Merged-style-first order for positional `<style>` (pso D2, dss-T3d).** The new read sits under the gated bucket tiers, which are snapshots of the document's final builder. Putting the merged read first would make `<style>` blocks positional for frames too. No authored row moves today; author one (a `<style>` after the frame) before reordering.
2. **No Theme field carries `skinparam mode dark` to renderers.** Merged-style reads pass `isDark=false` and rely on the dark-mode buckets answering first (`.agent-notes/pso-T2.md`). A read placed before the bucket tiers would need its own dark source.
3. **`rows.mts` measures `stockError` rows raw.** Pin tools fed a full measure must skip them (`plans/partition-skinparam-order/measurements/pin-rows.mjs`, `activity-authored-rows/measurements/lower-dss.mjs:17`).

## factories-tail-port (ftp) — DONE 2026-11-13 (one commit on `feature/parity-queue`, #135; per-task history on the local tag `factories-tail-port/pre-squash`)

The last four `PSystemBuilder` factories are known types. **Welcome** (java:133) is `welcomePlugin` (`src/diagrams/eggs/PSystemWelcomeFactory.ts`), registered first as a bare `PSystemFactory`: `PSystemFactoryBase` gains `'PSystemFactory'`, and `isEmptyDescription` lets it run and merges its `null` (`NULL_SYSTEM`, hoisted to `parse-refusal.ts`) away, so `emptySvg` lost its `isWelcomeSource` special case. **ListFonts** (java:148) is `src/diagrams/font/`, reading the #169 seam now at `src/core/available-font-family-names.ts`. **Crash** (java:200) is `src/diagrams/crash/` with `@startcrash` (`'crash'` in `DiagramType`), a `BPM`-typed `TitledDiagram`. **Path** (java:179, INSECURE only) is not ported: under the default LEGACY profile both sides error; INSECURE is ruling issue #178. Shared fix: error-page listings expand tabs at `TileText` tab stops (`error-page-exact.ts#tilePieces`). Corpus: `gujuga-46-vifa350`, `vesuzo-97-jelo022` pinned (conformant); the 4 ListFonts rows 120 → 21 diffs, named under #169. `svg-factories` 43 → 49 slugs, 21 pins. 35 authored fixtures (`cov-{welcome,listfont,listfonts,crash,path}-*`): 11 zero-diff, 18 error pairs (2 of them the `finalizing` pages, whose body text needs follow-on 1), 6 #169 pages; all 17 drawn oracles byte-stable over three jar renders. 0 conformant lost in every engine.

**What remains (follow-ons, none blocks #135):**

1. **`PSystemBuilder`'s catch (ftp T1d), reverted per D7.** The port (`dispatcher.ts#attempt` catching a throwing `parse` as `EXECUTION_ERROR` "Fatal crash error, … with: " + t over the whole block, `PSystemBuilder.java:274-281`) is faithful but unmasks two divergences: the class engine runs commands without `ProtectedCommand` (`AbstractDiagram#executeCommand`, `ProtectedCommand.java:65-75`), so `j : y` on a JSON entity throws out of `parse` (`src/diagrams/class/class-map-commands.ts:358` via `parser.ts:276`); and the state engine never mirrors `BodierJSon#addFieldOrMethod`'s throw (`BodierJSon.java:94-96`). With the catch, `tests/fixtures/odd-T4a/n-i` draws a state diagram where the jar draws class's error, and `colon-add` names line 13 instead of 12. Port `ProtectedCommand` into the class and state dispatchers (and the JSON bodier throw), then re-land T1d (commit `a1542e925` on the pre-squash tag) and re-measure `cov-crash-finalizing`, `cov-crash-drawing-then-finalizing`.
2. **The ReportLog crash page** (`CrashReportHandler`, `ReportLog`, `CrashImage`, `GraphvizCrash`) stays unported by the existing ruling (`src/core/UgDiagram.ts:22-24`); 5 `cov-crash-*` fixtures are jar crash pages we answer with our error page (2026-10-10 rule).
3. **Every earlier plan's `fixtures.mts`** (cmf, lsp, …) still matches `plantuml-ts version` in its banner regexes, so since #177 it prints error pairs as diffs; only this plan's copy is fixed (ftp D3).
4. **`scripts/parity-dashboard.ts#D7_FOOTNOTE_MEMBERS`** still names `CRASH` (now an engine) besides lsp follow-on 3's list; `tests/unit/scripts/parity-dashboard.test.ts:323-340` pins it, so it needs its own edit with the test.
5. **`#136` body**: `Blocked by #178.` could not be added (the edit was denied in the unattended run); add it by hand.

## listsprite-factory-port (lsp) — DONE 2026-11-12 (one commit on `feature/parity-queue`, #134; per-task history on the local tag `listsprite-factory-port/pre-squash`)

`klimt/sprite/{ListSpriteDiagramFactory,ListSpriteDiagram,CommandListSprite}.java` ported file for file into `src/core/klimt/sprite/`, registered at `PSystemBuilder.java:170` between Definition and Math; `@startsprites` gets its own `'sprites'` tag (`DiagramType.java:193-200`). The page is a `HELP`-typed `TitledDiagram` that draws each sprite through the creole sprite atom wrapped as `Sprite#asTextBlock` (`sprite-text-block.ts`, lsp D4), over its creole name, in upstream's 1024-wide flow. Both corpus rows (`folutu-01-xuzo995`, `nujapi-78-mota753`) go diverged → conformant and are pinned in `svg-factories` (41 → 43 slugs, 19 pins); 47 authored `cov-sprites-*` fixtures, 42 zero-diff and 5 error pairs, 0 open, all byte-stable over three jar renders. `cov-refuse-listsprite` (svg-utility) closes ufp's parity gap: 192 → 0. Shared fix: `CommandSpriteBase64` moved from the sequence engine to `src/core/sprite-command-base64.ts`. Overall: 0 lost, +2 conformant. No divergence added; `dist/*.d.ts` unchanged.

**What remains (follow-ons, none blocks #134):**

1. **Hoist the copied command-factory plumbing** (lsp D1): `src/core/klimt/sprite/listsprite-common-commands.ts` is a copy of regex's. `CommonCommands` belongs in `src/core/` (`SkinParam` moved there with #350); the same follow-on as ceep 1.
2. **`CommandSpriteBase64` in every engine**: `CommonCommands.java:79` registers it for every command factory, but only sequence and listsprite call `matchSpriteBase64Command`; 22 other dispatchers refuse a `data:image/png;base64,` sprite line (`.agent-notes/lsp-T2c.md`). An undecodable payload is also consumed silently where the jar errors (`CommandSpriteBase64.java:90`).
3. **`scripts/parity-dashboard.ts#D7_FOOTNOTE_MEMBERS`** still names `SPRITES` (and `HELP`, `BPM`, `CREOLE`, `MATH`, `LATEX`, `DEFINITION`, `FLOW`, which have engines too); `tests/unit/scripts/parity-dashboard.test.ts:323-340` pins the list, so the footnote needs its own edit with the test.
4. **Stale `diagram-type-set.ts` doc comment**: its "no engine for" list (`:23-25`) names engines that now exist.

## chen-eer-engine-port (ceep) — DONE 2026-11-12 (one commit on `feature/parity-queue`, #133; per-task history on the local tag `chen-eer-engine-port/pre-squash`)

`net/sourceforge/plantuml/cheneer/` ported file for file into `src/diagrams/cheneer/` on the `CucaDiagram` base, the four `EntityImageChen*` images and `MiddleSubset` into `src/core/svek/`, registered at `PSystemBuilder.java:199`. Drawn through real graphviz (one-leaf diagrams through the new shared `src/core/svek/EntityImageDegenerated.ts`) and through ELK under `!pragma layout elk`. The corpus has no `@startchen` row: 91 authored fixtures (upstream's 4 vega Chen fixtures, 44 planning probes, 43 authored), 78 zero-diff and 13 error pairs, 0 open; 66 jar `svek-1.dot` files structurally equal and size-exact. Shared fixes on the way: the "Empty description" page lists the start line and the next one and names the upstream type (`packetdiag` prints `packet`), and `DotInputGraph` carries `!pragma ratio`/`aspect`. Overall conformant unchanged, 0 lost. No divergence added; `dist/*.d.ts` unchanged.

**What remains (follow-ons, none blocks #133):**

1. **Hoist the duplicated cuca-engine plumbing** (ceep D2): `src/diagrams/cheneer/{common-commands-1,cheneer-style-dispatch}.ts` are copies of activity-legacy's; `CommonCommands` belongs in `src/core/` (`SkinParam` moved there with #350). A refactor touching an engine with 124 pinned rows, so its own mission.
2. **`!pragma ratio`/`aspect` in the other svek engines**: only Chen's DOT build reads `getDotStringSkek`'s two lines (`net/atmp/CucaDiagram.java:405-412`); class, description, state, object and activity-legacy never pass them (`.agent-notes/ceep-T3c.md`). Author a fixture per engine and spread the same attributes.
3. **`Style#getStroke(Colors)`** (`Style.java:322-328`) is inlined in `src/core/svek/image/EntityImageChenSupport.ts`; hoist it onto `Style.ts` when a second caller appears.
4. **ELK arrow style under a diagram-name `<style>` rule**: `MyElkDrawing.java:202` styles the line from `classDiagram` while the label uses the diagram's own name (`.agent-notes/ceep-T3d.md`); no fixture exercises an `activityDiagram { arrow {...} }` rule under ELK.

## flow-engine-port (flp) — DONE 2026-11-12 (one commit on `feature/parity-queue`, #132; per-task history on the local tag `flow-engine-port/pre-squash`)

`net/sourceforge/plantuml/flowdiagram/` ported file for file into `src/diagrams/flow/`, and the reachable part of `golem/` into `src/core/golem/`, registered at `PSystemBuilder.java:185`. The one `@startflow` row, `bemixo-79-xulu250`, left the unknown-type sentinel and is multiset-equal to its oracle (605×421), but stays `diverged`: the jar draws its boxes in `HashMap<Tile, …>` identity-hash order, which changes per run (6 renders, 6 SVGs), and the port draws in insertion order, one order the jar can produce. 69 authored fixtures: 17 one-box and `cov-embedded` zero-diff, 13 error pairs (all also error on release 1.2026.8), 38 multi-box fixtures each multiset-equal to the oracle or a recorded layout (3 shift fixtures have 2-4 jar layouts). `svg-flow` ratchet with a multiset tier; routing re-pinned `agree`. Overall conformant unchanged, 0 lost. No divergence added; `dist/*.d.ts` unchanged.

**What remains:**

1. **Ruling #174**: how a row whose jar output follows identity-hash order counts (sign per row, an order-insensitive FLOW compare, or leave open). It names bemixo and the 38 multi-box fixtures, and blocks #132's close for those rows only.
2. **The #136 "Blocked by #174" comment and the #132/#136 close-out comments** are in `.agent-notes/flp-T3c.md` and `.agent-notes/flp-T5.md`; `gh issue comment` was denied.

## git-engine-port (gip) — DONE 2026-11-11 (one commit on `feature/parity-queue`, #131; per-task history on the local tag `git-engine-port/pre-squash`)

`net/sourceforge/plantuml/gitlog/` ported file for file into `src/diagrams/git/` and registered at `PSystemBuilder.java:191`, laid out through `core/graph-layout` with `SmetanaForGit`'s graph (a new `box` node kind and a raw `smetanaRankSep`, byte-neutral for every other engine) and drawn through klimt (new `json/Arrow.ts`). The 4 `@startgit` rows left the unknown-type sentinel: juzane-95 and mebafo-26 reach `structural-match`, lagapi-44 and figagi-40 differ only in numbers and in 1 / 10 curves' cubic-piece counts. Every residue is proven Smetana arithmetic (our DOT = SmetanaForGit's graph; dot-engine = `dot -Tdot` 16.1.0; real dot at the jar's box sizes reproduces the jar) and named in `DIVERGENCES.md`'s git table: U-BOX (`poly_init` rounding, graphviz `2b255ca79`), the `\N` label, U-ARROW, U-CLIP, U-NS. Overall 5,708 of 5,927 conformant (unchanged), structural-match 120 → 122, 0 lost. 55 authored fixtures: 1 zero-diff, 8 jar crash pages paired with ours, 46 pinned at verdict + `maxDelta` ceiling. `svg-git` ratchet with a structural tier. No divergence added; `dist/*.d.ts` unchanged.

**What remains:**

1. **No conformant git row is possible under the Smetana ruling** while boxes carry the `\N` label minimum and `poly_init` rounding; the rows sit at their ceilings. A future ruling to emulate Smetana sizing (rejected here, D9) would be the only route.
2. **`DIVERGENCES.md` holds its first ~1100 lines three times** (pre-existing): a docs cleanup PR should drop copies 2-3 (`.agent-notes/gip-T3c.md`).
3. **`CLAUDE.md` still says "`@startgit` (`SmetanaForGit`, unbuilt)"**: the user's call to edit.

## bpm-engine-port (bpe) — DONE 2026-11-11 (one commit on `feature/parity-queue`, #130; per-task history on the local tag `bpm-engine-port/pre-squash`)

`net/sourceforge/plantuml/bpm/` ported file for file into `src/diagrams/bpm/` and registered at `PSystemBuilder.java:141`, drawing through activity's `FtileCircleStart`, `FtileDiamond` and `FtileBox`, ported at their upstream paths beside `FtileBoxOld`. All 7 `@startbpm` rows went diverged to conformant with zero diffs on the first survey and are pinned in `svg-bpm`; overall 5,701 to 5,708 of 5,927, 0 lost. 77 authored fixtures: 57 zero-diff, 20 jar error pages where we also error. No divergence added; `dist/*.d.ts` unchanged.

**What remains:**

1. **Duplicate merge ids** (`cov-duplicate-merge-id`, D4): the jar's `HashMap` of identity hashes picks a different `getById` match from run to run (6 renders, 2 SVGs); the port picks the earliest-inserted. No fixture can pin a jar that disagrees with itself.
2. **`AbstractFtile.ts` still has no `Ftile` graph members** (swimlanes, link renderings, `getMinMax`): the slice stops where `FtileBoxOld`'s did, and the first `Ftile`-graph consumer adds them.
3. **The #130/#136 comments** are in `.agent-notes/bpe-T5.md`; `gh issue comment` was denied.

## creole-math-factories-port (cmf) — DONE 2026-11-11 (one commit on `feature/parity-queue`, #129; per-task history on the local tag `creole-math-factories-port/pre-squash`)

The five factories no plugin registered (`PSystemDefinitionFactory`, `PSystemMathFactory`, `PSystemLatexFactory`, `PSystemCreoleFactory`, `HelpFactory`) plus `PSystemBasicFactory` and `LanguageDescriptor` are ported and registered at their `PSystemBuilder` lines. Of the 41 in-scope rows, 17 are conformant and pinned in the new `svg-factories` ratchet (def 2/2, help 4/5, creole 11/21); math and latex draw Batik's document byte for byte except the glyph group (KaTeX, named per row in `DIVERGENCES.md`). JLaTeXMath's rollback is mirrored from a names-only vocabulary generated from the jar, and `latex-metrics/` gained accents, over/under lines and braces, stacks, `\\` newlines, negations, dots and the kern/ligature loop: 503 of 510 creole `<math>` images size as the jar. 68 authored fixtures. 0 rows lost in any engine.

**What remains:**

1. **#169** (`help font` host font list, D8) and **#170** (creole rollbacks the jar sizes from a PNG export measured by host AWT fonts; JLaTeXMath's shared `SymbolAtom` state) need rulings. #136's `Blocked by #169/#170` lines could not be added from the session (`.agent-notes/cmf-T3g.md`).
2. **KaTeX limits** named in `DIVERGENCES.md`: `^`/`_` alone, `\boxempty`, `\frac{a`, runs of spaces in `\text{}`.
3. **`!theme` error pages** list the theme's expanded lines in the jar and not here (`.agent-notes/cmf-T3b.md`), in every engine.
4. **`DIVERGENCES.md` is spliced into itself** since #121 (`.agent-notes/cmf-T3g.md`); a cleanup restores it.
5. **svek and class label paths** still size `<latex>` atoms through KaTeX only; the rollback reaches the klimt creole path, `AtomMath` and the top-level diagrams.

## wire-engine-port (wrp) — DONE 2026-11-11 (one commit on `feature/parity-queue`, #128; per-task history on the local tag `wire-engine-port/pre-squash`)

`net/sourceforge/plantuml/wire/` ported file for file into `src/diagrams/wire/` and registered at `PSystemBuilder.java:189`. `wire` went 0/0/18 to 18/0/0, byte-identical on the first survey and pinned in `svg-wire`. 113 authored fixtures, one open. No divergence added; 0 rows lost in any engine.

**What remains:**

1. ~~**A `{{ }}` in a state note** (`cov-embedded-state-note`, and timing's `cov-embedded-state`): #168, a state-engine gap, not a wire defect.~~ Done by #168 (sne, 2026-11-17).
2. **Bold on the creole atom path never reaches `jarMeasurer`** (`.agent-notes/wrp-T3.md`): every production bold creole run measures plain, because `FontSpec.weight` is what `JarMeasurer` reads and the atom path passes `styles`. The deterministic survey cannot see it, and wire's `print` translates locally. A shared fix is unpinned work.
3. **`SkinParam#sheet`'s parser cache** (`SkinParam.java:1304-1323`) is core's since #350 (csp, 2026-12-23), for the sixteen engines on `src/core/skin/SkinParam.ts`. Sequence (`sequence-creole-sheet.ts`), activity (`activity-creole-sheet.ts`, `activity-text-sheet.ts`) and salt (`SaltDictionary.ts`) still build a parser per call, which differs only where one bounder measures and another draws.

## timing-engine-port (tep) — DONE 2026-11-10 (one commit on `feature/parity-queue`, #127; per-task history on the local tag `timing-engine-port/pre-squash`)

`src/diagrams/timing/` is a file-for-file port of `net/sourceforge/plantuml/timingdiagram/` (the 68 files minus `package-info.java` and the unreachable `CommandStopAt`), registered at `PSystemBuilder.java:187`. `@starttiming` stays unsupported (D10). New shared pieces: `src/core/decimal/BigDecimal.ts`, `src/core/time/GregorianCalendarGmt.ts`, `checkSimpleDateFormatPattern`, `CommandFootboxIgnored`. Two shared fixes: the single-line title commands now match the trimmed line (`SingleLineCommand2.java:94`), and `WithLinkType#applyStyle` resolves colours through `HColorSet#getColorOrWhite` (`WithLinkType.java:162`). All 158 rows are conformant: 145 in `timing` (139 byte-identical and pinned in `svg-timing`; 6 jar error pages where we also error, pinned by score) and 13 in `unknown`, pinned in `svg-timing`. Overall 5,514 → 5,666 conformant of 5,927. 141 authored fixtures in `tests/fixtures/timing`: 131 at 0 diffs, 9 error pairs, 1 open. Nothing was lost in any engine, and no divergence was added.

Follow-ons:

1. **A `{{ }}` in a state note** (`cov-embedded-state`): the jar draws one `<image>`, the state engine draws the block as note text, for any embedded type (`renderer-note.ts`, `state-note-layout.ts#measureNote` have no nested renderer). `state/xetase-70-zaza808` (`{{` on a transition) probably shares it. Filed as #168 by wire-engine-port. Done by #168 (sne, 2026-11-17); `xetase-70-zaza808` had already closed through ele (#144).
2. **A trailing space in other single-line commands**: the title commands are fixed at `src/core/annotations/commands.ts`; other engines' hand-rolled matchers should be checked against `SingleLineCommand2`'s `doTrim` if a corpus row shows a half-space offset.

## regex-engine-port (rep) — DONE 2026-11-10 (one commit on `feature/parity-queue`, #126; per-task history on the local tag `regex-engine-port/pre-squash`)

`src/diagrams/regex/` is a file-for-file port of `net/sourceforge/plantuml/regexdiagram/` (all nine classes) on the tiles of `src/diagrams/ebnf/`, registered at `PSystemBuilder.java:197`. `StyleExtractor#applyStyles` went to its upstream home `src/diagrams/json/StyleExtractor.ts`, so the tile style is frozen in the constructor from the skin and `<style>` blocks before any `skinparam` runs (`PSystemRegex.java:82-97`). The preprocessor now hands its artifact's warnings to the diagram beside its options (`PreprocessorResult.warnings`), so `No such !option foo` draws as the jar's does. All 46 `@startregex` rows are conformant: 44 byte-identical and pinned in `svg-regex`, and `bakuza-41-bulo451` and `tajefa-31-pefi801`, jar error pages where we now also error, pinned by score. Overall 5,468 → 5,514 conformant of 5,927. 94 authored fixtures in `tests/fixtures/regex`: 74 at 0 diffs and 20 jar error pages where we also error. Nothing was lost in any engine, and no divergence was added. The two signed "jar errors, we draw" acceptances moved to `retired`, unsigned; #167 asks for the maintainer's confirmation (with #165, #166).

Follow-ons:

1. **Preprocessor warnings in the other engines.** Only `regex/index.ts#preprocessingArtifactOf` adds `styleSource.warnings`; every engine that rebuilds its artifact from `styleSource.options` (ebnf, nwdiag, board, …) still drops `No such !option` / `No default value for` (`.agent-notes/rep-T3a.md`). No corpus row outside regex shows it today.
2. **The gates' 4096-byte golden head** misreads 46 Welcome-style jar error pages as jar-rendered (`PSystemError.java:217-218` puts the banner at byte ~5353): `refusal-coverage-gate.ts` and `routing-conformance-gate.ts`. Rows are pinned `known-gap` with the mechanism (wbs, regex precedent); raising `HEAD_BYTES` would reclassify all 46 (`.agent-notes/rep-T3a.md`).
3. **A `ProtectedCommand` page names the Java class** (eep follow-on 2) shows in eight regex fixtures (`NoSuchElementException`, `IllegalStateException`, `IndexOutOfBoundsException`): error pairs either way.

## ebnf-engine-port (eep) — DONE 2026-11-10 (one commit on `feature/parity-queue`, #125; per-task history on the local tag `ebnf-engine-port/pre-squash`)

`src/diagrams/ebnf/` is a file-for-file port of `net/sourceforge/plantuml/ebnf/` (all 32 classes, the five regex-only tiles included) on klimt, registered at `PSystemBuilder.java:196`. Its seams went to their upstream homes: `CharInspector`/`CharInspectorImpl` and `I18n` (with the eight `i18n*.properties` bundles) in `src/core/utils/`, `UBrexCommandMultilines2` in `src/core/command/`, `FloatingNote` in `src/diagrams/activity/ftile/vcompact/`, and `UText#getDescent`/`#calculateDimension`. All 44 `@startebnf` rows are conformant: 43 byte-identical and pinned in `svg-ebnf`, and `ladifa-97-keme950`, a jar error page where we now also error, pinned by score. `class/vamero-64-fore412` (`{{ebnf}}` in a component) moved to conformant. Overall 5,423 → 5,468 conformant of 5,927. 70 authored fixtures in `tests/fixtures/ebnf`: 64 at 0 diffs and 6 jar error pages where we also error. Nothing was lost in any engine, and no divergence was added. `ladifa`'s signed "jar errors, we draw" acceptance moved to `retired`, unsigned; #166 asks for the maintainer's confirmation (with #165).

Follow-ons:

1. ~~**Regex engine (#126)**~~ DONE by regex-engine-port (#126). It can now import the tiles from `src/diagrams/ebnf/` (`ETileOptional`, `ETileNamedGroup`, `ETileRegexGroup`, `ETileRegexGroupAllBut`, `ETileLookAheadOrBehind` are tested against cached regex rows), `UBrexCommandMultilines2` and `I18n`; it needs its own layering allowlist entry, as `src/diagrams/ebnf/` → `src/diagrams/activity/ftile/` has.
2. **A `ProtectedCommand` page names the Java class.** The jar prints `t.toString()` (`java.lang.IllegalStateException`), the port the thrown `Error`'s message (`IllegalStateException`), in nwdiag's and EBNF's `protectedMessage`. An error pair either way (`cov-unterminated`).
3. **The empty-source Welcome page** (nwp follow-on 2) shows in `tests/fixtures/ebnf/cov-empty` too.

## nwdiag-engine-port (nwp) — DONE 2026-11-10 (one commit on `feature/parity-queue`, #124; per-task history on the local tag `nwdiag-engine-port/pre-squash`)

`src/diagrams/nwdiag/` is a file-for-file port of `net/sourceforge/plantuml/nwdiag/` on klimt (root commands, `core/` model, `next/` layout and drawing), registered at `PSystemBuilder.java:155`. All 68 `@startnwdiag` rows are conformant: 64 byte-identical and pinned in `svg-nwdiag`, and 4 jar error pages where we also error, pinned by score. `unknown` went from 864/4/180 to 932/4/112. There are 57 authored fixtures in `tests/fixtures/nwdiag`: 51 at 0 diffs and 6 jar error pages where we also error. Nothing was lost in any engine, and no divergence was added. The four signed "jar errors, we draw" acceptances for those rows moved to `retired`, unsigned; #165 asks for the maintainer's confirmation.

Follow-ons:

1. **Klimt factories crash where the jar reports an execution error.** Upstream wraps every command in `ProtectedCommand` (`AbstractDiagram.java:174`, `ProtectedCommand.java:54-77`), so a `Throwable` becomes `error("You should send a mail … " + t)` at the command's line. Only `NwDiagramFactory#protectedDispatch` mirrors it. Packet, chart and board let the throw escape and draw a whole-source crash page. Error pairs either way, so no gate sees it (`.agent-notes/nwp-T3a.md`).
2. **The empty-source Welcome page** names line 1 and omits the `@end` line from the echoed source. The jar names line 2 (`PSystemCommandFactory.java:116-120`). This is shared by every klimt engine and is an error pair.
3. **Scaled chrome text rounds twice** (bep follow-on 1) is fixed for nwdiag by board's `numbersDeferred` shape (`cov-legend-scale-2`). Packet, chart, mindmap, wbs, salt and gantt still carry it.

## style-colour-reads (scr) — DONE 2026-11-06 (one commit on `feature/parity-queue`, #122; per-task history on the local tag `style-colour-reads/pre-squash`)

dss follow-ons 17-22, re-measured with 100 authored rows (`tests/fixtures/diagram-style-scope/`, pinned): 15 open in 4 families, all to 0. Kermor group note as `EntityImageNoteLink` (T1a), state arrow `HeadColor` off the merged arrow style (T1b), state notes under `skinparam noteBackgroundColor` (T1c), sequence `FontColor transparent` measured but not drawn (T1d). dss rows `1172 open 39` (54 at T0). 0 verdict movers in every engine vs `8fe32c695`; no corpus row was open on these mechanisms. `dist/*.d.ts` identical.

### Follow-ons (mechanism, owner)

1. ~~**Ruling #156** — drop the unread `businessActorFill`/`businessUsecaseFill` public `Theme` fields (a d.ts change), or keep them.~~ — **done by utf (2026-11-17, `unread-theme-fields/pre-squash`, #156)**
2. **State arrow tag tier `HeadColor`** — `withStateArrowHead` reads the untagged merged arrow style; `arrow { .tag { HeadColor } }` (`withTOBECHANGED(stereotype)`, `SvekEdge.java:816-821`) is not read. No row.
3. **Captured spot glyph 0.001 off** — the class `C` spot path differs from the jar at two coordinates and a trailing space, within `compareSvg` normalization (`.agent-notes/scr-T2a.md`). No row measures it.

---

## legacy-activity-engine-port (laep) — DONE 2026-11-09 (one commit on `feature/parity-queue`, #123; per-task history on the local tag `legacy-activity-engine-port/pre-squash`)

The legacy activity engine (`net/sourceforge/plantuml/activitydiagram/`, the `(*) -->` syntax) is ported file for file
in `src/diagrams/activity-legacy/` and registered at `PSystemBuilder.java:137`. All 124 legacy rows went from diverged
to conformant (activity 118, unknown 4, network 2) and are pinned in `svg-activity-legacy`, with 102 authored fixtures
(90 at zero, 8 jar error pages we also refuse, 4 named open rows) and a DOT-parity gate of 214 structurally equal
fixtures. Activity 755 → 873, unknown 860 → 864, network 1 → 3 conformant; 0 lost in any engine; `dist/*.d.ts`
identical to the base.

### Follow-ons (mechanism, owner)

1. ~~**A link to a partition** (`partition-link`, 21 diffs): the `zaent` special point, `ltail`/`lhead` and
   `DotPath#simulateCompound` (`ClusterDotString.java:149`, `SvekEdge.java:252-258, 671-672`). Filed as #157.~~ —
   **done by lpl (2026-11-17, `legacy-partition-link/pre-squash`, #157)**
2. ~~**`!pragma layout elk` on the legacy model** (`pragma-elk` 15, `pragma-elk-if` 33): `CucaDiagramFileMakerElk` over
   an adapter for the legacy diagram. Filed as #158.~~ — **done by lae (2026-11-23, `legacy-activity-elk/pre-squash`,
   #158)**: `ActivityLegacyElkAdapter`, 29 ELK rows, 28 at 0 and 1 error-page pair
3. **State keeps its own start, end, choice and bar drawings** where `src/core/svek/image/` now has the shared
   `EntityImageCircleStart`/`CircleEnd`/`Branch`/`SynchroBar` (D2): switching state is a refactor, not a port fix.
4. **No shared `GraphvizImageBuilder`**: description, state and legacy activity each compose the svek pieces (D2).
5. **State and description size a `note on link` from its raw text** (`state-dot-graph.ts:195`,
   `state-transition-label.ts:272`, `state-composite-edge-label.ts:63`, description via `link-edge-attrs.ts:340`),
   where `SvekEdge.java:311-312` measures the drawn `EntityImageNoteLink`; laep fixed the legacy engine
   (`.agent-notes/laep-T4.md`). Author a probe (a stereotype under `ShowStereotype false`) before changing either.
6. **`pragma-smetana`** (16 diffs) stays the library-forced Smetana delta (DIVERGENCES.md).

---

## activity-authored-rows (aar) — DONE 2026-11-06 (one commit on `feature/parity-queue`, #121; per-task history on the local tag `activity-authored-rows/pre-squash`)

Activity survey 610/35/233 → 755/4/119 (conformant/structural-match/diverged); 145 of the 154 in-scope corpus rows conformant and pinned, `unknown/dijapi-54` pinned in the unknown tree, every authored and `loops-*` dss row at 0. The other 9 are named: 3 LaTeX rows (KaTeX), `nomave-73` (QR codes, MIT edition), `rekefe-90` (#155), 4 legacy-engine rows (#123). 0 conformant rows lost in any engine; `dist/*.d.ts` identical.

### Follow-ons (mechanism, owner)

1. **`\r`/`\l` natural-alignment escapes in activity labels** — `Display.java:291-296`; `label-newlines.ts` documents the gap (a per-label alignment override through `ActivityIf`/`renderIfLabel`). No corpus row.
2. **Diamond `HorizontalAlignment` reads the `diamond` bucket over `root`**, not the full counter-priority merge (`ConditionalBuilder.java:241`): a later `skinparam defaultTextAlignment` after a `diamond {}` style would differ. No corpus row.
3. **Box stereogroup colours** — only the `#`-label arm of `Stereogroup#getInnerColors` is ported (`Stereogroup.java:184-185`); the `###`/`##` and `name:value;` labels are not.
4. **A `ULine`/`URectangle` inside a plain-branch frame title** gets only its start-point translate under compression; the jar also moves line ends and resizes rects (`UGraphicCompressOnXorY.java:96-108`). No fixture.
5. **`<<icon>>` boxes and `!option debug` rects** are not in the swimlane lane extents or the group ink (`measureLaneExtents`, `canvas-origin-group-ink.ts`). No row needs them yet.
6. **A group frame's merged style** carries FontSize, FontName and LineThickness, not bold/italic or font-face extras (`activity-composite-theme.ts`). No row uses them.
7. **The activity harness duplicates `activityPlugin`** (`render-fixture-activity.ts`): a theme wrapper added in `activity/index.ts` must be mirrored there (it bit twice: `withActivityDocumentArrow`, and the asset store, now `activityRatchetOptions()`).

## state-divergence-drive (stdd) — DONE 2026-11-04 (branch `feature/parity-queue` off `4258f6c97`, collapsed to one unsigned commit per the queue ruling, not pushed; working history on the local tag `stdd/pre-squash`; issue #112)

The 174 open state rows of `parity-state.json` (159 diverged, 15 structural-match of 299) went to **297 of 299 conformant**, 293 pinned in `state.golden.ratchet.test.ts` (110 at the start), 0 conformant losses in every engine against `4258f6c97`. Every mechanism carries its Java `file:line` in `plans/state-divergence-drive/decision-journal.md` (rows 1-46). The two rows left are named in `plans/state-divergence-drive/measurements/final-rows.md`.

### Follow-ons (mechanism, owner)
1. **`xetase-70-zaza808`** — a `{{ }}` edge label is an `EmbeddedDiagram` atom upstream, drawn as an `<image>` of the nested diagram; every engine measures edge labels through the flat creole seam (`core/edge-label-box.ts`). Issue #144 (`parity`, `queue:ready`, blocked by #136).
2. ~~**`viroxo-69-fito663`** and the ten `state__hist-*` dss rows~~ — DONE 2026-11-04. Not a dot-engine delta: our anchor sat in `i` where the jar declares it in `ee` (`ClusterDotString.java:148-152`), and `dotEqual` could not see it. State is 298 of 299. `docs/graphviz-issues/39-border-point-cluster-sink-port-node-placement.md`.
3. **`LIST_WITH_NUMBER` creole headers** (`AtomTextUtils.createListNumber`, a `CreoleContext` counter) are still not carried by the flat creole seam; `LIST_WITHOUT_NUMBER` is (T6d). No state row exercises it.
4. **`data-entity-1`/`data-entity-2` on a link into a composite** print this port's `__zaent_<id>` anchor where the jar prints the cluster's `entNNNN` uid (`jijuze-43`, `lumamo-63`); `compareSvg` ignores `data-*`, so no row moves. `renderer-group.ts#wrapLink`.
5. **`CommandLinkStateCommon`'s `node` edge-label style** (`statediagramedgelabelstyle node`, `createTransitionWithIntermediateNode`) is unported; no corpus row.
6. **A `frame` composite's gradient back colour** — `renderer-frame-cluster.ts` returns the fragment body and drops `extraDefs`; the default frame has no gradient (`group { BackGroundColor transparent }`), so nothing moves today.

## c4-divergence-drive (c4dd) — DONE 2026-11-05 on `feature/parity-queue`

Issue #114. `c4` 7 to 10 of 11 conformant: `biluko-70`, `rosoga-84`, `vakasu-51`. `gikaju-64` stays a signed error page. 0 losses in any engine. 9 of 10 conformant rows pinned, across two ratchets; `kipive-74` stays out as an error page. Three zero-diff ELK rows of other buckets pinned by the same eligibility rule: `dirofi-81`, `foraba-98`, `xoviku-63`. 34 authored C4 and DomainStory probes at 0 diffs, 65 more authored rows across T1b to T3b. `plans/c4-divergence-drive/` holds the journal.

**Follow-ons:**
- #148: `usecase U` under `skinparam titleBorderColor`: the jar paints the ellipse, ours does not. Mechanism not confirmed.
- #149: a class USymbol group's title is `2 * (scale - 1)` short under `scale`.
- #150: emoji artwork on an edge label: `buildTextBlock` has no seam for it.
- #151: comment bytes on 6 conformant class rows and under `set namespaceSeparator`.
- D2 option C stays the known route if a later row needs `PreprocessorResult.lines` compiled too: only `dataLines` folds a stdlib sprite.

## description-divergence-drive (ddd) — DONE 2026-11-04 on `feature/parity-queue`

Issue #113. In scope 508 conformant to 709 of 716: `component` 266/266, `usecase` 93/94, `unknown` jar-DESCRIPTION 350/356. `c4` 2 to 7. 0 losses in any engine. 282 pinned. Mechanisms in `plans/description-divergence-drive/decision-journal.md`.

**Follow-ons:**
- #147: `json`, `map`, `domain` and `requirement` images in description (`gacoxo-93`, `liripi-72`, `rukitu-26`).
- A port cluster that is also an edge end adds `E` passes of `manageEntryExitPoint` (`SvekEdge.java:663`), where `geo.portFinalBbox` assumes `E = 0`. No row moves on it. `.agent-notes/ddd-T5d.md`.
- Unported, no row in scope: `skinparam padding` on a `Display` block; a `<color:x>` in chrome text under monochrome; a class-routed `node B #...;line:blue [` drops `line:`. `.agent-notes/ddd-T5c.md`.
- D2's one standing limit: `skinparam mode dark` keeps the flat reads, because the parser has no `@media` side (#120).
- Smetana rows `zomoba-18`, `revezi-19` still draw a path `id` and order some extremities unlike `SmetanaEdge`; both named, not chased.

## style-mode-cascades (smc) — DONE 2026-11-06 (#120; branch `feature/parity-queue`, squashed to one commit on `47346297c`, unsigned, not pushed; per-task history on the local tag `style-mode-cascades/pre-squash`)

Dark mode, monochrome and reverse colour, malformed `<style>`, and the `FontSize`/`LineThickness`/`RoundCorner`/`Shadowing` cascades under `skin rose`, `!theme` and a late skinparam. 131 authored dss rows; every in-scope row (93) conformant, 0 losses in every engine, d.ts identical. Activity: `gigefo-15`, `finadu-74`, `titope-07`, `ronovu-01`, `vifiba-70` conformant and pinned.

### Follow-ons (mechanism, owner)
1. **Two-tier cascade storage** — skinparam values and `<style>` values live in separate theme tiers; `skinparam-supersedes-cascade.ts` restores counter order for the measured pairs only (`classFontSize`, `stateBorderThickness`, `roundCorner`, `arrowThickness`, `<style> class { LineThickness }`). Siblings unmapped: `classBorderThickness`, `*BackgroundColor`, `*FontName`, class `Shadowing`, the activity corner vs an earlier `<style>`. Structural fix: one merged `Style` per element (D7). Author rows first.
2. **Activity builder capture** — *partly struck by aar T6a (2026-11-06): the if, while and repeat diamonds now read the builder captured at their opener (`activity-theme-at.ts`); repeat-inline and `backward:` boxes remain.* Only plain `:label;` boxes take the builder current at their command (`activity-box-builder-at.ts`); `InstructionIf.java:104`, `InstructionRepeat.java:105`, `InstructionWhile`, repeat-inline and `backward:` also capture it.
3. **Activity shadows not ported** — diamond, fork bar, spot (`FtileDiamond.java:89`, `FtileCircleSpot`); swimlane extents ignore shadows (`swimlane-context.ts#itemsExtentOf`).
4. **Rounded Opale** — tip notes and the class link-box are not wired.
5. **Mapper gaps** — `backgroundGradient` is not mapped by monochrome/reverse in activity, sequence, state or class (`SvgGraphics.java:178-181`). ~~`diagramBorderColor`~~: struck by class-scale-export (2026-12-23), mapped in `diagram-border.ts#diagramBorderOf`.
6. **Stale `known-*` routing/refusal baseline rows** — a fixed row stays `known-misroute`/`known-gap` silently (found on `gigefo-15`, stale since ubt).

## diagram-style-scope (dss) — DONE 2026-11-03 (branch `feat/diagram-style-scope` off `4f653cac9`, one commit per batch after the squash, unsigned, not pushed; lands via PR after the user's `git rebase --force-rebase -S 4f653cac9`; working history on the local tag `dss/pre-squash`)

Document background and element `BackgroundColor`, `LineColor`, `FontColor` read through the ported `StyleBuilder`, precomputed into the existing theme. **865 authored rows, 792 conformant** (`tests/fixtures/diagram-style-scope/`, shrink-only pin `oracle/goldens/diagram-style-scope.json`); the 73 open rows are named in the brief's README. 0 conformant losses in 28 engines vs b0, d.ts identical. dbp follow-ons 5 and 7 and the two bucket leaks are closed (`class__scope-note-objectdiagram`, `state__scope-state-classdiagram` at 0).

### Follow-ons (mechanism, owner)
Stays filed by the user's ruling (D8 did not reverse it):
1. ~~**Dark mode's other diffs**~~ — **struck by smc T2a/T2b (2026-11-06, `style-mode-cascades/pre-squash`):** dark colours read off a dark-tagged style builder (`StyleBuilder.ts#setDarkScheme`), every engine, every source; the dark-only `@media` document colour crashes as the jar does (T1c). Was: `sequence__scope-dark-*` 17, `component__probe-dark` 63; `skinparam mode dark` with no `<style>` leaves state and component boxes light (`#F1F1F1`, jar `#313139`) and state notes `#FEFFDD`, jar `#714137`; dark-only `@media` document colour. The D3 gate is the likely reason, not diagnosed.
2. ~~**Monochrome and reverse root background.**~~ — **struck by smc T3a/T3b (2026-11-06):** activity, sequence and state map the root background, state maps its fragment; `gigefo-15` pinned.
3. ~~**`FontSize`, `LineThickness`, `RoundCorner`, `Shadowing` cascades**~~ — **struck by smc T4a-T4e (2026-11-06):** rose shadows, late skinparams, `!theme` + `<style>`, state note and name fonts; `component__probe-skin-rose` and `-skinparam-after-style` conformant, `finadu-74` pinned. Was: `skin rose`'s residues (`component__probe-skin-rose` 13); `skinparam componentBackgroundColor` after `<style>` loses `note { FontSize }` (`component__probe-skinparam-after-style` 35); state reads no `LineThickness` (`somuke-94`, `sugico-41` 4 left, `xefuma-94`). — **state part struck by stdd T3b/T5a (2026-11-04, `stdd/pre-squash`):** `LineThickness` reads through `stateArrowLineThickness`/`stateBorderStrokeAttrs`, `somuke-94` and `sugico-41` conformant; `xefuma-94` is an `unknown`-bucket row (#119). The component/skin items stay.
4. ~~**Malformed `<style>`**~~ — **struck by smc T1b (2026-11-06):** a style cut stops the parse at the failing block, as `CommandStyleMultilinesCSS` does. Was: the jar draws an error page, ours the diagram (D6, D6a; `sequence__scope-malformed-*` 6).

Needs a ruling only the user can sign:
5. **A gradient `LineColor` reaching `partition`** — the jar throws `UnsupportedOperationException` at `HColor.java:126`, from `FtileGroup.java:102`; we draw. Check the latest release jar under the error-page ruling.
6. **`:a| <<foo>>`** — jar error, ours draws: same check.
7. ~~**`skinparam Partition*` vs `rectangle*` last-wins**~~ — **struck by partition-skinparam-order (pso, #138, 2026-11-13, `partition-skinparam-order/pre-squash`):** a frame's fill, line and title colour read off its merged positional style through the new `graph.activity.compositeStyleOf` (`FtileGroup.java:99-102`); 48 `__frameorder-` rows at 0. Was: needs D3 opened or a `Theme` field.
8. **Stale published comments on the border and the scale** — the frozen d.ts holds them, so correcting them is a public d.ts change; `//` notes beside them say what is true (class-scale-export, 2026-12-23). In `dispatcher-types.ts`, `RenderFragment`: `diagramBorderColor` names `withDiagramBorderRect` (now `diagram-border.ts#diagramBorderRect`); `diagramBorderThickness` and `diagramBorderRoundCorner` say "Sequence" and cite `TextBlockExporter.java:221-223` (`:326-343`, five engines); the engine lists of `scaleSpec` and `numbersDeferred` omit class and state. In `theme-graph-colors-b.ts`, `diagramBorderColor` says thickness and corner are not modelled.

Layout and parser, not colour reads:
9. ~~**A floating note after `end split`**~~ — **struck by aar (2026-11-06, `activity-authored-rows/pre-squash`, #121):** T2b hands the note to the last branch (`InstructionSplit.java:155-158`, `InstructionList.java:190-196`); all 10 `activity__loops-*` rows and the `splitnote-*` rows at 0. Was: `InstructionSplit.java:155-158` hands it to the last branch's last instruction; `activity__loops-*` 311, `split` + note alone 87. Ours not traced.
10. ~~**`-> label;` before a merge branch, `end merge`, or a box and note**~~ — **struck by aar (2026-11-06, `activity-authored-rows/pre-squash`, #121):** T2b (`AbstractParallelFtilesBuilder` labels) and T2c; the `mergelabel-*` rows at 0. Was: 10-19 px off the jar's width.
11. **Legacy activity `(*) -->`** — no engine (`net/sourceforge/plantuml/activitydiagram/`), separable port (`activity__probe-legacy` 21).
12. ~~**`CommandActivityLong3`'s leading colour**~~ — **struck by aar (2026-11-06, `activity-authored-rows/pre-squash`, #121):** T1b (`CommandActivityLong3.java:126`); `long3-*` rows at 0 (`long3-oneline-colour` is a stock-jar error, pinned `stockError`). Was: `#red:a` / `b;` draws with a deprecation warning, the colour parsed and not applied (`CommandActivityLong3.java:126`); we refuse it.
13. ~~**`(X)` for letters outside A, B, E, G**~~ — **struck by aar (2026-11-06, `activity-authored-rows/pre-squash`, #121):** T5a scraped the 32 upper-case and 26 lower-case outlines (no case folding, `CommandCircleSpot3.java:61`); every `spot-*` row at 0. Was: draws `<text>` where the jar draws an outline (`activity-spot-glyph-data.ts:103`, `DriverCenteredCharacterSvg.java:72-81`); needs glyph data through the platform-outline seam.
14. **State** — border-point cluster with a link 8 px wide (`state__hist-*`); `__zaent_` link id (`Link.java:106-114`, 57 of 273 fixtures); literal `\n` in a one-line note; a note as a link endpoint `B --> N` makes a bogus state; a cluster composite with `--` regions draws a dashed-rect leaf; an implicit second note's link id `__note_0`, jar `GMN2`; our error page cites the previous line. — **struck by stdd (2026-11-04):** `__zaent_` id (T1a), the one-line `\n` note, the note endpoint and the implicit second note id (T5b), the `--` region leaf (T6a); the `state__hist-*` 8 px is dot-engine placement on a border-point cluster, graphviz issue 39.
15. ~~**Two positional `<style>` blocks in activity**~~ — **struck by aar (2026-11-06, `activity-authored-rows/pre-squash`, #121):** T6a: if/while/repeat diamonds read the builder captured at their opener (`InstructionIf.java:104`); `unknown/dijapi-54` conformant and pinned. Was:(`dijapi-54`, first diamond `#F00`, jar `#00B`) — D2's stated consequence: a bucket is a snapshot.

Colour reads still open, each small:
16. ~~**A group whose body starts with an inline colour arrow**~~ — **struck by aar (2026-11-06, `activity-authored-rows/pre-squash`, #121):** T3c: `FtileGroup#getInLinkRendering` returns the body's (`FtileGroup.java:124-126`); `groupin-*` rows at 0. Was: `FtileGroup` reads the inner colour on a merge's in-connector; we mark it decorated and take the default (TE1).
17. ~~**`note on link` attribute colour**~~ — description side DONE by ddd, state side by stdd T5b. — **struck by scr (2026-11-06, `style-colour-reads/pre-squash`, #122):** T1a, the kermor group note draws through `buildLinkNoteBlock` (`EntityImageNoteLink`, `ComponentType.NOTE`) with its own `#colour` (`Cluster.java:393-399`); `component__kgn-*` at 0. `#blue;line:red;text:x` stays unparsed (no row).
18. ~~**`note { FontColor #111 } root { FontColor #?black:white }`**~~ — **struck by scr (2026-11-06, `style-colour-reads/pre-squash`, #122):** re-measured at planning, `component__probe-cond-root` 0 and pinned.
19. ~~**`#RRGGBBAA` font colour; `element { HeadColor }`; `##00FFFF` state line**~~ — `xeziki-47`, `fikuga-98` struck by stdd. — **struck by scr (2026-11-06, `style-colour-reads/pre-squash`, #122):** T1b, state reads `HeadColor` from the merged `{root, element, stateDiagram, arrow}` style (`Rainbow.java:84-95`), transparent head drawn as a line; `state__head-*` at 0.
20. ~~**Class notes ignore `skinparam noteBackgroundColor`; nested class `#000` path**~~ — **struck by scr (2026-11-06, `style-colour-reads/pre-squash`, #122):** the class half re-measured 0 at planning; T1c fixed the state half (fill falls back to `theme.colors.noteBackground`). The nested `<text>` spot is a seam artefact (T2a, `DIVERGENCES.md` "Embedded `{{ }}` sub-diagrams").
21. ~~**chart prints `theme.colors.background` raw**~~ — chart part DONE by chart-engine-port (#116), the file is deleted. ~~Board's body (`board__selector-activitydiagram` 15)~~ DONE by board-engine-port (#118): 0; packet's DONE by packet-engine-port (#117).
22. ~~**Tidying**~~ — **struck by scr (2026-11-06, `style-colour-reads/pre-squash`, #122):** T2a corrected the `EntityImageState.java` citations; `sacupe-57`, `zonamu-61`, `fupumu-08` closed by ddd; `object__stereo-*` at 0. `businessActorFill`/`businessUsecaseFill` (public d.ts) are on the ruling issue #156.

## unknown-bucket-triage (ubt) — DONE 2026-11-06 (one commit on `feature/parity-queue`, #119)

The 18 `unknown` rows the jar types as engines we draw: 14 conformant (activity 12, state 1, sequence 1) and 4 named in `DIVERGENCES.md` (2 HCL copies under the Smetana delta, 2 `sudoku` rows under the MIT-edition ruling). Five rows went to #121/#123 with comments. `unknown` 845 to 859 conformant, `activity` 595 to 605, `sequence` 1228 to 1229; 0 lost in every engine. 106 conformant `unknown` rows pinned through a new `unknown` tree in the activity (49), sequence (52) and state (5) ratchets. No new divergence, no needs-ruling issue.

Follow-ons:

1. **`!theme` + a `<style>` class: a plain activity box reads the flat tiers** (finadu-74's 50 diffs; a T3b probe). On #120.
2. ~~**`if (...) then <<foo>>` gives the diamond the stereotype style**~~ — **struck by aar (2026-11-06, `activity-authored-rows/pre-squash`, #121):** T6a group 2: the diamond's merged `withTOBECHANGED(stereotype)` style drives the test label font (`FtileFactoryDelegatorIf.java:79-80`, `ConditionalBuilder.java:117-118`); vupecu-35 pinned. Was:(`FtileFactoryDelegatorIf.java:79-80`); vupecu-35's 28 diffs. On #121.
3. **`<style> activityDiagram { partition { LineThickness } }` reaches no activity frame.** On #138.
4. ~~**A sprite group title is compressed shape by shape in the jar**~~ — **struck by aar (2026-11-06, `activity-authored-rows/pre-squash`, #121):** T6a: each plain-branch title shape moves by `ct()` of its own point (`UGraphicCompressOnXorY.java:107-108`) and the tab path counts toward the canvas (`LimitFinder.java:164-167`); authored `activity__title-sprite-*` at 0. Was:(`UGraphicCompressOnXorY`), so a sprite with empty space moves; ours draws the title as one block. On #121.
5. **State under `!pragma layout elk` diverges on a plain composite** (29 diffs on `X --> Y { Z }`, no table): draw order, ids, cluster header. No issue yet.
6. **`dist/plantuml-ts.d.ts` grew 1,471 lines** since `dbb996060`: T1b put `boxStyleOf?: ActivityBoxStyleResolver` on the public theme graph (`theme-graph-colors-b.ts:405`), which drags the whole `Style` type graph into the bundle. Additive only; no consumer exists. An opaque type there would undo it.
7. **The dashboard counts an engine's `unknown`-tree pins under that engine**, not under `unknown` (as it does for the 634 `svg-class/unknown` pins), so the `unknown` ratchet cell stays 366.
8. **ogc-captured sequence rows have no `svg-sequence/diff-baseline.json` row**, so the sequence pin tool refuses them (jovijo-34, now conformant). On #139.
9. ~~**Activity text blocks drawn into throwaway graphics** now report their `ensureVisible` fold (`activity-draw-extent.ts`); shapes drawn as strings still report none.~~ — **struck by #445 (2026-12-30):** the activity body is drawn on one `UGraphicSvg` (`activity-ug.ts#openActivityGraphic`), whose fold covers every shape. Any other engine splicing throwaway graphics still has the gap.

## board-engine-port (bep) — DONE 2026-11-05 (one commit on `feature/parity-queue`, #118)

`src/diagrams/board/` is a file-for-file port of `net/sourceforge/plantuml/board/` on klimt; the old parse/layout/string-template pipeline is deleted. `board` 0/0/4 to 4/0/0, all 4 pinned in `svg-board`; 67 authored fixtures in `tests/fixtures/board`, 62 at 0 diffs and 5 jar errors where we also error. 0 lost in every engine, no other bucket moved. No new divergence, no needs-ruling issue.

Follow-ons:

1. **Scaled chrome text rounds twice on packet, chart, mindmap, wbs, salt and gantt.** Their `rawTextBlock` fragments are not `numbersDeferred`, so chrome strings are formatted at scale 1 and post-multiplied (`TextBlockExporter.ts#scaleToken`): `scale 2` + `footer ftr` gives `textLength="17.626"` where the jar writes 17.625 (`8.8125 × 2`, formatted once, `SvgGraphics.java:468-475`). Measured 1 diff each on packet, mindmap and wbs on 2026-11-05 (`/tmp/bep-T5/fo`); chart, salt, gantt share the shape, unmeasured. Board's fix is `isExportScaled(...) ? { numbersDeferred: true }` in `board/index.ts#rawTextBlock`, as `description/index.ts:173` does. No corpus row exhibits it.
2. **`javaStringHashCode` has local copies** (`board/BArray.ts`, `tim/TFunctionSignature.ts`, `klimt/drawing/svg/svg-seed.ts` as `bigint`, and others per bep D3). Consolidating them in `src/core/` is a refactor this mission did not do.
3. **Error-page line numbers.** `cov-grid-empty`: jar line 2, ours line 1; `cov-grid-plus-first`: jar line 2, ours line 4 (the throw escapes the factory, so our page names the block's last line). Both conformant by the 2026-10-10 ruling.

## packet-engine-port (pep) — DONE 2026-11-05 (one commit on `feature/parity-queue`, #117)

`src/diagrams/packetdiag/` is a file-for-file port of `net/sourceforge/plantuml/packetdiag/` on klimt, with `nwdiag/VerticalLine.ts` and `NwDiagram.toSet` at their upstream home for #124. `packet` 0/0/6 to 6/0/0, all 6 pinned in `svg-packet`; upstream's 62 `vega/packet` sources plus 84 authored probes in `tests/fixtures/packet`, 132 at 0 diffs and 14 jar errors where we also error. 0 lost in every engine; activity `limazo-01-ximu737` gained (the creole fix below). No new divergence.

Follow-ons:

1. **Chart's sprite registry carries no Twemoji store** (`ChartDiagramFactory.ts:290`, `createSpriteRegistry()`), so a chart label `<:smile:>` likely measures and draws no outline, as packet's did until T3c. Unmeasured: no chart fixture has an emoji. `gantt/index.ts:311-313` and now `packetdiag/index.ts` show the wiring.
2. **Refusal `consumed` differs by engine.** Packet counts the offending line (`PSystemCommandFactory.java:171-174`); chart, wbs, mindmap and gantt pass the 0-based index. Only cross-factory error choice reads it.
3. **Error-page text.** Ours says "Assumed diagram type: packetdiag" where the jar says "packet"; and a draw-time crash (`4-2: x`) shows our Welcome page where the jar shows its crash page. Both conformant by the 2026-10-10 ruling.

## chart-engine-port (cep) — DONE 2026-11-05 (one commit on `feature/parity-queue`, #116)

`src/diagrams/chart/` is a file-for-file port on klimt. `chart` 0/0/29 to 29/0/0, all 29 pinned in `svg-chart`; 164 authored fixtures, 129 at 0 diffs and 35 jar errors where we also error (each reproduced on the stock jar). 0 lost in every engine. No new divergence.

Follow-ons, each measured against the jar on 2026-11-05 and none of them a chart row:

1. **`!option handwritten true` is ignored on wbs, mindmap, salt and gantt.** The jar draws by hand (`TitledDiagram.java:114-118` falls through to `UgDiagram.java:117-121`); those plugins read only the skinparam and parse with a fresh `PreprocessingArtifact`. Diffs 5, 3, 1, 12 on one-line probes. `UmlSource.styleSource` now carries `options`; `chart/index.ts#preprocessingArtifactOf` is the shape.
2. **`page` is too narrow on gantt and salt.** `CommandPage.java:61` is `x*`, so `page 2 3` matches, and `page 0x1` errors `Argument must be positive` (:89-90). `GanttDiagramFactory.ts:73` and `PSystemSaltFactory.ts` require one `x` and treat it as a no-op: `page 2 3` errors in ours and draws in the jar on both, and `page 0x1` draws in ours and errors in the jar on gantt.
3. **`build-authored-baseline.mts` in `plans/lengthadjust-document-wide/tools/` loosens rows.** `--write` turns `files-*` from `textLength: exact` to `baseline`. Patch rows by hand until its classifier knows ddc's fix.
4. **lint-staged runs `prettier` before `eslint --fix`,** so a `consistent-type-imports` fix can commit a file `format:check` rejects (`.agent-notes/cep-T1b.md`).

## document-background-paint (dbp) — DONE 2026-11-02 (branch `feat/document-background-paint` off `fe794c0a9`, one commit per batch after the squash, unsigned, not pushed; lands via PR after the user's `git rebase --force-rebase -S fe794c0a9`; working history on the local tag `dbp/pre-squash`)

A `<style> document { BackgroundColor }` gradient no longer emits invalid SVG in
any ported engine, and a black one no longer draws a rect the jar omits. **85
authored rows, 79 conformant** (`tests/fixtures/document-background/`, shrink-only
pin `oracle/goldens/document-background.json`); the 6 open rows are
board/packet/chart. 0 verdict movers in 28 engines vs b0, d.ts identical. Beyond
the brief, by user ruling (D7): chrome blocks paint an inherited gradient, and
gantt/mindmap/salt/wbs lead with the rect at the final canvas (wbs family E).

### Follow-ons (mechanism, owner)
1. **Unported engines' document background** — timing. ~~regex~~ DONE by regex-engine-port (#126): `regex: 'regex'` (java:283-284). ~~nwdiag~~ DONE by nwdiag-engine-port (#124): `nwdiagDiagram` is in `document-back-color.ts` and the engine draws the document background through `TitledDiagram#calculateBackColor`. ~~ebnf~~ DONE by ebnf-engine-port (#125): `ebnf: 'ebnf'` (java:280-281). Arrives with each port.
2. **board / packet root background** — `background:black` is not normalised to `#000000`, and `red/blue` is written raw (invalid SVG), under large unrelated diffs. Rows pinned at 18/20, 36/21. Their engines have no fidelity gate yet. ~~chart~~ DONE by chart-engine-port (#116): its rows are 0/0. ~~packet~~ DONE by packet-engine-port (#117): its rows are 0/0. ~~board~~ DONE by board-engine-port (#118): its rows are 0/0.
3. **chronology** — the pinned jar answers "@startchronology is not recognized"; ours draws. Not authored. Needs the error-page ruling's latest-release-jar check before it can be an accepted row.
4. **Converge sequence/activity onto `svg-backcolor.ts`** (D2 kept their verified copies) and the two `LEADING_BACKGROUND_RECT_RE` copies (`TextBlockExporter.ts`, `description/renderer.ts`).
5. ~~**`sequenceDiagram { document { BackgroundColor } }` is ignored**~~ — struck by dss T1a (`9f7cdbaf4`, through `dss/pre-squash`): the document background reads the ported `StyleBuilder`, with the diagram's name in the signature.
6. **Mainframe, solid canvas** (`.agent-notes/dbp-T2f.md`) — `mainframe { BackgroundColor transparent }` paints the document colour (`null` conflates unset with transparent; jar `none`, `ValueImpl.java:97-98`); `LineThickness 0` title colour has no upstream basis (`BigFrame.java:96`). Mainframe rule `x1`/`x2` and thick-0 table lines: mechanisms not diagnosed.
7. ~~**`root { BackgroundColor }` stops short of entities**~~ — struck by dss T2a (`01a0752b9`) and the readers T3a (`7db9acd4e`), T3b (`dbe6d759d`), T3c (`60d5cdb69`), T3d (`197f11276`), through `dss/pre-squash`.
8. **A json refusal page drops the document gradient** — conformant under the error-page ruling; bytes differ.
9. **No gate on hcl's extended-mode gradient (D4)** — the `hcl-*` rows' body `a = 1` hits the jar's parse-error page, and `extended-baseline.json` has no hcl gradient row. Verified by direct probe only (journal 26).

## gantt-divergence-drive (gdd) — DONE 2026-10-28 (branch `feat/gantt-divergence-drive` off `01fe0c79b`, one commit per batch after the squash, unsigned, not pushed; lands via PR after the user's `git rebase --force-rebase -S 01fe0c79b`; working history on the local tag `gdd/pre-squash`)

Gantt **263/265 → 265/265 conformant** (0 structural, 0 diverged, 0 errored),
goldens 252 → 254, five authored fixtures jar-equal (emoji-separator,
emoji-note, title-hide-footbox, header-hide-footbox, caption-hide-footbox);
0 conformant losses in the other 27 engines at every close vs b0
(`plans/gantt-divergence-drive/measurements/{b0,b1,b2}-eng`). Three core/gantt
fixes, each with its Java quote in `plans/gantt-divergence-drive/fixtures.md`:
- **T1a (D1, core)** `driver-path-svg.ts` `paintsEqual` equates the string
  `'none'` with a transparent `HColorSimple` (`HColors.java:133-135`,
  `XColor.java:91-98`), so `DriverPathSvg.java:64-68`'s fast path fires:
  transparent-link paths drop `style="stroke:none;"` in every engine (only
  gantt xureco-57 moved in the corpus).
- **T1c (D3, gantt)** separator names and note bodies draw emoji from the
  injected store (`Emoji.java:175-193`, vector paths via
  `SvgSpriteParserFactory`).
- **T2a (D2, core)** `RenderFragment.drawBodyAt` hands back its klimt pass's
  canvas and `TextBlockExporter.ts#exportTo` floors `width`/`height` at it —
  the jar's canvas is `ensureVisible` over every primitive
  (`SvgGraphics.java:128-135, 620-621, 801-813`), not the block dimension.
  Gantt under `hide footbox` draws day separators 8 px below its dimension
  (`TimeHeaderSimple.java:145-146`); titled/headed gantts are now 8 px taller,
  as the jar is. The d.ts moved inside `RenderFragment` only (stop-6 amendment,
  user ruling 2026-10-27, journal rows 12/14/18).
- nakude-77 / mogafu-27: error pages on both sides, conformant by the
  2026-10-10 rule (D4); no code.

### Follow-ons filed here
- **D1 option A — `NONE_PAINT` representation mirror.** Seed
  `AbstractCommonUGraphic.ts:53,106-107` with the transparent `HColorSimple`
  singleton (`HColors.none()`, `AbstractCommonUGraphic.java:61-62`) and retire
  the string `'none'` `Paint`; 10 consumer files from `decisions.md` D1:
  `EmbeddedDiagram.ts`, `SymbolContext.ts`, `USymbolStack.ts`,
  `AbstractCommonUGraphic.ts`, `StripeTree.ts`, `driver-dot-path-svg.ts`,
  `TextBlockLineBefore.ts`, `ActorStickMan.ts`, `Cluster.ts`, `Control.ts`.
  Its own measured mission: all-engine chain at every close, expected 0 movers
  (the equality seam already produces the jar's bytes). Removes the
  `paintsEqual` special case once landed.
- **D9 — `data-*` comparator blind spot.** Our title/header `<g>` lacks
  `data-source-line` (`DiagramChromeFactory.java:373-374, 409-410` put the
  command's `LineLocation` on the `UGroup`); `tests/oracle/svg-conformance/
  normalize.ts:16` strips every `data-*` attribute for every engine before
  comparison, so no survey can see it. Measure first: a one-off compare with
  the strip disabled, per engine, to size the gap before porting the
  attribute.
- **Margin-baked arm canvas (T1b open question).** T2a fixed the
  `exportMargin` arm (gantt, wbs, salt, mindmap). The margin-baked arm
  (activity, class, sequence, description) sizes its canvas the same way and
  was not measured for ink drawn past `calculateDimension` under top chrome;
  no corpus row shows it today. Measure before porting.

---

## gantt-engine-port (gep) — DONE (final, batch 8: 263/265 conformant) (branch `feat/gantt-engine-port` off `1be33f054`, one unsigned commit per task until the squash batch, then one per batch; not pushed; lands via PR after the user's `git rebase --force-rebase -S 1be33f054`; working history on the local tag `gep/pre-squash`)

`@startgantt` and `{{gantt}}` now render as the jar does; before, both drew a
300x60 "Error: unknown diagram type" box. Gantt **1/265 -> 263/265 conformant**
after batch 8 (final): 1 structural, 1 diverged, 0 errored, 252
byte-exact goldens pinned (`oracle/goldens/svg-gantt/`), the 10 jar-error rows
conformant by the 2026-10-10 error-page rule (`plans/gantt-engine-port/
fixtures.md` counts rows b0..b7; journal row 85; row 86 un-pinned the 11 rows
that are conformant by rule rather than by bytes). The 0-conformant-losses
check against the other 27 engines is the exit batch's final chain (final at
exit).

The port is `src/diagrams/gantt/` (file-for-file with upstream
`net/sourceforge/plantuml/gantt/`, 167 files) over `src/core/time` (a `java.time`
subset in integer arithmetic, D2), one injected clock (`src/core/clock.ts`,
D3), `src/core/ubrex` (D11) and `src/core/real` (D12). Layers and seams:
`planning/gantt-deepdive.md`. Batch 8's first two families landed: T8a (`%date`
letter `Y`, the week year) and T8b (`<style>` arrow colour crash in
`GanttConstraint.ts`).

**SI2 done by `src/core/time`.** mission-index SI2 (a hand-rolled
`datetime.ts`) was never built; the `java.time` subset gantt needed is the shared
date module, and Timing (D1) can reuse it. mission-index SI2 and D4 are ticked.

**D3 fork-seam fallback: never needed.** D3 recorded an oracle-fork seam
(`-DPLANTUML_FIXED_NOW`) to be built only if capture-and-compare proved flaky
(stop 12). The capture-clock sidecar `oracle/capture-clock.json`
(`gantt/lituri-55-caju105`, `gantt/sakibi-88-zuci243`,
`fixtures/gantt/today-implicit`; journal rows 5-6) sufficed, and no journal row
records a stop 12. Only `lituri-55` stays a signed accepted divergence (the
clock row). Re-open the fallback only if a clock-dependent row compares
differently on two captures.

### ~~Open -> gantt-divergence-drive~~ — RESOLVED by gdd (2026-10-28: all four families closed, gantt 265/265; see the gdd section above. Three of the four mechanisms below were corrected there: xureco is an equality seam in `paintsEqual`, not a representation change; xikovo is body ink below `calculateDimension` that the jar's `ensureVisible` covers, not a chrome-stacking loss; nakude is an error page on both sides.)

Batch 8 landed T8c (ribupo: the asset store now reaches the gantt plugin) and T8d (vega-gantt2: the error listing matches the refused line by location) at the b8 close (journal rows 90–93). Check the brief
before repeating this table.

| firstDiff family | rows | candidate mechanism |
|---|---:|---|
| `svg/g/path/@stroke` | 1 (`xureco-57-lene839`) | `AbstractCommonUGraphic.ts:107` returns the string `'none'` where the jar returns the `HColors.none()` singleton, so the equal-colour fast path in `driver-path-svg.ts` never fires; core, high blast radius, deferred with its artifact (row 88) |
| structural, no firstDiff | 1 (`xikovo-87-rosu902`) | an 8 px canvas-height difference, mechanism not yet pinned; next step named in the batch-8 overview (row 88) |

Also open, not a family: `nakude-77-suji787` says "Gantt diagrams cannot last
more than 20 years" for a one-day diagram whose only task `displays on same row
as` itself. Both sides error (conformant), but the 20-year path suggests a
min/max input the Java does not produce; diagnose before pinning anything else
that mentions `today`. The remaining 11 rule-conformant, unpinned rows (4 jar
error pages, 7 signed accepted divergences) have no owner by design.

### Flags

- Decisions D11 (ubrex) and D12 (`real`) were added mid-mission by user-approved
  amendments after the SCC layering, computed over `gantt/` only, missed both
  edges.
- `emitter.golden` ledger: 10 `svg-gantt/*` "jar errors, we draw" accepted
  entries moved to `retired` at turn-on (journal row 87); ledger maintenance the
  gate mandates, not a new entry. `DIVERGENCES.md` is untouched.
- Follow-on tooling: `pin-gantt.mts` should exclude accepted/jar-error rows from
  a "conformant" pin list, as the wbs `b4-pinlist.mts` did (journal row 86).

---

## lengthadjust-document-wide (lad) — DONE 2026-10-24 (branch `feat/lengthadjust-document-wide` off `bf18ede54`, one commit per batch after the squash, unsigned, not pushed; lands via PR after the user's `git rebase --force-rebase -S bf18ede54`; working history on the local tag `lad/pre-squash`)

`skinparam lengthAdjust` now applies document-wide as the jar does
(`TextBlockExporter.java:306-307`): 64/64 authored rows root-exact (b0 40),
51/64 `textLength`-exact (b0 42; 13 baseline rows all improved), Σ 4121 → 1711;
0 conformant losses in 28 engines; board/files/packet/chart now route through
the document shell (`data-diagram-type`, full root `<svg>` attribute set).
User ruling 2026-10-23 (Amendment 1): json/yaml/hcl/files styling the jar drops
(`StyleExtractor.java:88-96`) is honoured as a documented extension
(DIVERGENCES.md "Extensions"; `docs-site/guide/styling-data-diagrams.md`);
conformance renders through the internal jar-compatible mode
(`src/core/internal-render-options.ts`).

Follow-ons:
- ~~**Extension gaps (T3a audit, `plans/lengthadjust-document-wide/diagnosis/
  extension-audit.md`)**~~ — **DONE in ddc batch 3 (2026-10-28):** `skinparam
  defaultFontColor` honoured by json/yaml/hcl/files, and `defaultFontName`/
  `defaultFontSize`/`shadowing`/`handwritten` by files, each with the mapping
  `FromSkinparamToStyle.java` gives a class diagram (DIVERGENCES.md
  "Extensions"). `lineColor` has no such row and stays ignored (a class diagram
  ignores it too). `<style> filesDiagram { … }` font/note styling turned out to
  be JAR behaviour (`FilesDiagram.java:62-78`), not an extension.
- **13 `textLength` baseline rows → 9:** board, packet and chart (default /
  glyphs / onechar) emit no `textLength` where the jar does
  (`SvgGraphics.java:699-705`). Owner: each engine's own drive. The four files
  rows are at 0 since the ddc files port (T1b/T2e, 2026-10-28); the four board
  rows since board-engine-port (#118).
- Non-targets kept as-is (D8): `@startdot` passthrough, `PlainDiagram`
  utility/error pages (no SkinParam at `TextBlockExporter.java:306`), the
  unported engines, the per-element `lengthAdjust: 'spacing'` literals in the
  class/state renderers.

---

## sequence-divergence-drive-3 (sdd3) — DONE 2026-10-24 (branch `feat/sequence-divergence-drive-3`, one signed commit per batch, pushed; PR #89 open against main; working history on the local tag `sdd3/pre-squash`)

**What changed:** the last 101 open sequence rows went to zero and were pinned:
**every one of the 1143 sequence rows is now byte-conformant with the jar
(compareSvg, deterministic measurer) and pinned**. Structural landings: one
`TextBlockExporter#exportTo` tail for every titled diagram (D7 Amendment 1,
route ii); the full `SvgSaxParser` (`!pragma svgparser sax`) with multi-stop
sprite gradients and `DriverImageSvgSvg`; teoz's `real/RealLine` solver for the
participant row; `RenderOptions.imageProvider` / `filename` and the
`./image-providers` subpath (network and browser providers, D3/D4);
JLaTeXMath `MatrixAtom` sizing (D6); sequence drawing through one klimt
`UGraphicSvg` per page with `UGraphicHandwritten` enabled (D5 Amendment 1,
option i) and the canvas taken from the graphic's own `ensureVisible` fold;
nested `{{ }}` diagrams inherit the enclosing skinparams. Plan:
`plans/sequence-divergence-drive-3/`; per-row ledger in its `fixtures.md`,
105 journal rows in `decision-journal.md`.

**Counts b0 → final** (ratchet-path classify, 1143 rows):

| | b0 | final |
|---|---:|---:|
| zero | 1042 | **1143** |
| paint-only | 17 | 0 |
| geometry | 52 | 0 |
| structural | 32 | 0 |
| error | 0 | 0 |
| Σ weightedScore | 3800 | **0** |

Pins 1042 → **1143** (the D9 target). Survey sequence conformant 1042 →
**1143** (1143 / 0 / 0). 0 conformant losses in all 28 engines at every close
and in the final diff against b0; the only non-sequence movers are the three
unknown-bucket twins of sequence rows (nuzise, baketu, tumuke).

### ~~Open -> sdd3~~ — RESOLVED by sdd3 (0 rows left; the family table is in the sdd2 section below)

### Follow-ons (no corpus row today; each journaled with its mechanism)

- **Handwritten outside the sequence page.** Activity's banner and body are not
  drawn through `UGraphicHandwritten` (`TextBlockExporter.java:174-175` wraps
  every TitledDiagram; no activity corpus row is handwritten). Title, legend,
  header/footer and mainframe blocks under handwritten (`core/annotations`, T8a
  F4). Handwritten + `newpage` (the jar's `enlargeClip` vs our geometric
  pagination).
- **Nested-diagram seam.** `core/nested-previous.ts` carries the enclosing
  skinparams through a one-shot module slot (synchronous, cleared in `finally`)
  so `src/index.ts`'s surface stays fixed — hoist the pipeline into a core
  module and make `previous` a parameter. The preprocessor collector hoists a
  nested diagram's own `skinparam`/`<style>` lines when `{{` is not at line
  start (`label a [{{ … }}]`, moxeku-98, corpus-only). Audit the Style-only
  exclusion list for inherited keys (`backgroundcolor` only today; other
  `FromSkinparamToStyle` keys with no legacy reader).
- **Remote images.** Rasters other than PNG (JPEG/GIF/BMP — the jar's ImageIO
  decodes them) fall to `(Cannot decode: <url>)`; thread the asset store into
  `creole-atoms.ts#buildImgSpan` when the creole layer gains a context; stale
  "this port never fetches" comment at `creole-atoms-img.ts:43-45`. The
  per-engine ratchet harnesses other than sequence pass no `filename`.
- **klimt gaps the moves worked around.** `ULine.rotate`/`UPolygon.rotate`
  (arrowhead rotation stays baked in `sequence-arrowhead.ts`); `UAntiAliasing`
  (the delay line omits `apply(OFF)`); sequence's `scaleK` remnants (class has none since #344) in
  `sequence-shadow.ts` and the layout's participant sizing (identity at the
  page's scale 1); stale `scale-geo.ts` comments.
- **Spot glyph data** (`core/spot-glyph-data.ts`) is lossy at the third decimal
  when re-centred (jefoke A `26.71` vs `26.709`, below compareSvg tolerance):
  re-scrape at integral centres.
- **Production metrics.** `driver-text-svg.ts` now measures bold/italic and
  forwards `svgAttributes` (`6e9b69ad8`); the effect on other klimt-text
  engines under `JarMeasurer` is toward the jar by construction but
  unmeasured. `MeasurerStringBounder` drops BOLD for weight-aware measurers
  (`measurer-bounder.ts:27-30`) — still open.
- **LaTeX.** Unmodelled `MatrixAtom` cases: `|` vlines, `\hline`,
  `\multicolumn`, the align/aligned/gathered/smallmatrix/cases environments,
  `\\[2pt]` row gaps; `env.lastFontId` approximated by the last cell's
  x-height (exact except cmbx). The cross-engine LaTeX diagnosis below stands.
- **Dedupe.** `PaintAdapter` (two copies), the strict base64 decoder
  (`creole-atoms-img.ts` + `sax-text-image-use-decode.ts`), `parseNumberList`
  (two copies), `UImageSvg#manageScale` (option-scale-aware copy in the
  driver).
- **Carried from earlier batches:** ~~other engines still emit root
  `lengthAdjust="spacing"` under `skinparam lengthAdjust none` (T2c)~~ DONE by
  lad 2026-10-24 (section above); description/non-ELK class sprite tints use the block font (T2h); flat-run
  engines cannot draw a stacked url label (T2e); `root { Margin }` cascades
  into sequence participants (~40 px, T2d); legend chrome ignores `skinparam
  roundcorner` (T3a A3); class paths without a string bounder would throw on a
  SAX sprite with `text-anchor` (`class-edge-label-measure.ts:57`,
  `class-edge-label-sprite-runs.ts:96`, `class-namespace-title-runs.ts:200`);
  the dolls neighbour checks fold to one bounded force per participant
  (order-sensitive only for box + `&` with a frozen read, T5c);
  `Base64Coder.decode("A===")` throws in Java and aborts the parse — the port
  reads "no image" (T4d).

---

## sequence-divergence-drive-2 (sdd2) — DONE 2026-10-21 (branch `feat/sequence-divergence-drive-2`, squashed to one commit per batch, unsigned, not pushed; lands via PR after the user's `git rebase -S b34120ea9`)

**What changed:** teoz's tile model is ported. Vertical: `YGauge`,
`LiveBoxes` (all three `addStep` passes), `NotesTile`, `Dolls`/`Doll`.
Horizontal: `PlayingSpace` width terms, `GroupingTile` extents and clearance,
and parallel sibling disjointness. Sequence labels now go through core
`DisplayCreole`/`SheetBlock`, with `Fission` wrapping. Also ported: the message
padder, `LinkAnchor`, the warning banners, the scaled canvas, and three core
preprocessor gaps (YAML front matter, a missing `!includedef`, `<style src=>`).
Plan: `plans/sequence-divergence-drive-2/`; the per-row ledger is in its
`fixtures.md`.

**Counts b0 → final** (ratchet-path classify, 1143 rows; jetigu-21 and nuzise-60
got diff-baseline rows at T-exit):

| | b0 | final |
|---|---:|---:|
| zero | 419 | **1034** |
| paint-only | 4 | 20 |
| geometry | 539 | 52 |
| structural | 166 | 37 |
| error | 13 | **0** |
| Σ weightedScore | 73273 | **4355** (−94.1%) |

Pins: 419 → **1034** (D9 floor 560). Survey sequence conformant 419 → **1035**.
There were 0 conformant losses in every engine at every close, and in the final
diff against b0. The non-sequence movers were all improvements: unknown 522 → 554
(sequence diagrams in that bucket) and usecase 67 → 68 (fajira-11).

### ~~Open -> sdd3~~ — RESOLVED by sdd3 (2026-10-24: all 101 rows zero and pinned; see the sdd3 section above) (109 rows Σ 4355 at sdd2 exit, by family)

**Prerequisites DONE 2026-10-22** (branch `fix/sequence-harness-prereqs`): the
rows `creole-emoji-case-insensitive`, `harness-no-emoji-store` and the small-family
to255 entry are closed. 8 rows pinned (1042), 1 fell (rapoto 122 → 2), 0 rose:
**101 rows Σ 3800** remain open. Re-measure before planning from this table.

The six largest families are in shared code. Fix each once at its origin,
not per call site.

| family | rows | Σ ws | origin (upstream) | ours |
|---|---:|---:|---|---|
| scale-excludes-chrome | 15 | 1162 | chrome is composed before the export scale, and the factor comes from the chromed dimension (`UgDiagram.java:128-134`, `TextBlockExporter.java:160-177,205-208`) | `renderer.ts:331` scales the body; `chrome-export.ts:36-48` adds chrome at 1x |
| handwritten-unported | 4 | 844 | `UGraphicHandwritten` wraps the exporter UGraphic (`TextBlockExporter.java:174-175`) | sequence's string renderers bypass it → **own mission** `sequence-handwritten` |
| svgparser-sax-unported | 30 | 522 | `!pragma svgparser sax` → `SvgSaxParser` (`SvgSpriteParserFactory.java:97-99`): gradients, rect, polyline, polygon, line, CSS, text-decoration, data images | pragma dropped (`command-common.ts:51`); nano only (`creole-atoms-image-resolver.ts:311`). Core; class rows too |
| par2-not-parallel | 4 | 474 | `GroupingStart.isParallel()` = `parallel ‖ isPar2GroupStart()` (`GroupingStart.java:104-114`, `GroupingLeaf.java:100-104`) | `command-grouping.ts:168` sets parallel only for `&` |
| ~~creole-emoji-case-insensitive~~ DONE (`3354a4b9c`) | 1 | 328 | `Pattern2` CASE_INSENSITIVE (`Pattern2.java:114`), `Emoji.retrieve` lowercases | `CommandCreoleEmoji.ts:28` |
| ~~harness-no-emoji-store~~ DONE (`c364f19e7`; rapoto keeps Σ 2) | 4 | 225 | not a port defect for gacemo; rapoto/savebe/tugonu have small engine residuals (sprite font colour `AtomSprite.java:77`; to255) | classify/diff-one/golden harness pass no asset store (`render-fixture-sequence.ts:121`) |
| document-margin-style-ignored | 3 | 204 | `root { Margin }` read by `TextBlockExporter.java:510-515` | hardcoded 5 |
| url-label-newline-split | 2 | 113 | `AtomTextUtils.java:79-91` | `CommandCreoleUrl.ts:72-73` |
| self-note-left-anchor | 1 | 87 | `CommunicationTileSelfNoteLeft.java:107-115,136-160` | `sequence-note-anchor.ts:101` |
| skinparam-lengthadjust-unported | 3 | 80 | `SkinParam.java:1258-1270`, `SvgGraphics.java:155-158` | `svg.ts:277,290` constant |
| alpha-hex-fill-unsplit | 12 | 71 | `SvgGraphics#fillMe` splits `#RRGGBBAA` (`SvgGraphics.java:880-888`) | core string `rect()`/`path()` (`svg-shapes.ts:61`) |
| remote-image-io | 1 | 57 | `AtomImg` fetches http (`AtomImg.java:165-169`) | no network in `src/`; needs an asset-store seam |
| latex-array-unmodelled | 1 | 35 | JLaTeXMath array (`TeXIconBuilder.java:52-73`) | `latex-metrics/nodes.ts:103` lacks `array` |
| participant-topurl-ignored | 4 | 28 | `CommandParticipant.java:189-190` | `sequence-participant-declaration.ts:237` |
| small (≤ 21 each) | 24 | 125 | filename env (`Defines.java:89-93`), group-header comment height (`ComponentRoseGroupingHeader.java:95-105`), `<text class=>` creole (`CommandCreoleSvgAttributeChange`), monochrome mapper (`TitledDiagram.java:295-297`), blotter scaled `+1` + fore==back strokeless (`GroupingTile.java:340`, `DriverPathSvg.java:65-68`), xlink title decode (`SvgGraphics.java:1147-1160`), participant underline (`Participant.java:125-126`), ~~to255 truncation~~ DONE (`1ed4a6f2b`, one shared `ColorUtils.ts#to255`), note-wrapper life step (`CommunicationTileNoteRight.java:96-98`), natural alignment (`Display.java:293-297`), HSL float32 (`HSLColor.java`), drawn-extent canvas (`SvgGraphics.java:129-135`) | see `fixtures.md` |

### Follow-ons (no sequence row; `.agent-notes/sdd2-execution.md`)
- **LaTeX/math diagnosis (filed 2026-10-22, sdd3 planning).** Of the 40 cached fixtures
  carrying `<latex>`/`<math>`, 5 are survey-conformant; 30 diverged and 5 structural-match
  (34 outside sequence: mostly `unknown`, 4 `component`, 1 `state`). Not diagnosed. compare.ts ignores
  image bytes, so each has another cause: a construct missing from `src/core/latex-metrics/` (as
  `array` was for sequence mefeke-43, ported in sdd3 D6), one of the 18 jar rollbacks
  (DIVERGENCES.md "LaTeX rendering engine"), or a non-LaTeX residual. Diagnose per row first;
  any missing constructs become one rule-by-rule latex-metrics mission (JLaTeXMath 1.0.7 sizing
  rules, decompiled from the gradle-cached jar), never a full JLaTeXMath port (user, 2026-10-22).
- `MeasurerStringBounder` drops BOLD for weight-aware measurers
  (`measurer-bounder.ts:27-30`); invisible to every gate (DeterministicMeasurer).
- `theme-merge.ts` drops Theme scalars outside `OPTIONAL_SCALAR_KEYS`
  (`skinparam footbox` silently ignored).
- Other engines' scaled canvases: check `(int)(dim+1)*scale` vs
  `(int)(dim*scale+1)` (`SvgGraphics.java:129-143`).
- `src/core/theme-graph-colors-a.ts` is 525 lines (over the 500 cap since before
  sdd2): split it like `-b`.
- ~~The sequence harness's missing asset store~~ DONE 2026-10-22:
  `sequenceFixtureOptions()` (`render-fixture-sequence.ts`) feeds every gate/tool.
- `Pattern2.cmpile` is CASE_INSENSITIVE (`Pattern2.java:114`) and only some
  creole command regexes carry `'i'` (`CommandCreoleUrl`, `CommandCreoleQrcode`,
  now `CommandCreoleEmoji`). Audit every TS port of a `Pattern2` pattern
  (creole commands: Space, Style, Latex, ColorAndSizeChange, FontFamilyChange,
  ColorChange, Monospaced, Math, ExposantChange, SizeChange; then the rest of
  `src/`) against whether its Java uses `Pattern2` or `Pattern.compile`.

## sequence-divergence-drive (sdd1) — DONE 2026-10-20 (branch `feat/sequence-divergence-drive`, unsigned, not pushed; lands via merge-commit PR after the user's `git rebase -r --force-rebase -S main`)

**What changed:** the sequence engine now reads every component's style from
upstream's per-event `StyleBuilder` (`SequenceDiagram.java:130-432`, each
`ComponentRose*`), not from constants and `theme.colors`. The style seam is
`src/diagrams/sequence/sequence-skin-param.ts` (signatures, dispatch,
`paintOf`). Each command captures the builder current at its line, and a
`skinparam` takes effect from its own line onward (T1e; the jar confirms it).
Families moved: participants, glyphs, lifelines, the destroy cross,
activations, dividers, messages (dash `applyStroke`, per-message colour,
label font, autonumber `<b>`), notes (Opale, the hnote hexagon), boxes,
groups/else (in the jar's draw order, per-else paint), refs, newpages,
delays, shadowing, lifeline titles, the legacy `SkinParam#params` store,
and `hide stereotype`. `Style#mergeNestedChildOver` is ported into
`core/style` (user ruling, D4 Amendment 2). Ten reader-less `Theme` fields
are deleted (user ruling, BREAKING on `RenderOptions['theme']`).

**Counts b0 → final** (ratchet-path classify, 1141 rows): zero **0 → 419**,
paint-only 338 → 4, geometry 513 → 539, structural 277 → 166, error 13 → 13;
Σ weightedScore **150864 → 73273 (−51.4%)**. Survey sequence conformant
**0 → 419**. Pins: svg-sequence ratchet **0 → 419** (pin round 1: 367,
round 2: 52). D10 (≥ 250) met. 0 conformant losses in every engine at every
close. Non-sequence movers were only SEQUENCE diagrams in the `unknown`
bucket, all improvements (506 → 521 conformant).

### ~~Open -> sdd2~~ — RESOLVED by sdd2 (2026-10-21; survivors in the sdd2 section above) (by family; `final-classify.json` geometry 539 rows Σ 42472, structural 166 rows Σ 30797)
- **Root canvas size** (`@viewBox`/`@width`/`@height`): geometry 412/332/235
  fixtures, structural 141/125/129. Mostly downstream of the families below.
- **Text x/y** (`text/@x` 360 + 136 fixtures, `@y` 291 + 138): label
  placement. Known sub-mechanisms: glyph-kind labels (`ComponentRoseActor.
  java:73-81`, queue margin 5), sprite-badge row alignment, the
  left-border exo label reserving no space.
- **Frame width** (`rect/@width` 192, `line/@x2` 217): `GroupingTile.java:
  216-225` and `computeTotalWidth`. The port's label loop has no upstream
  counterpart; port `CommunicationTileSelf#getMaxX`/`addConstraints`.
- **Arrowhead and note geometry** (`polygon/@points` 271 + 118, `path/@d`
  197): displaced notes (the 27 px offset of notes on messages;
  `CommunicationTileNote*` unported) and arrowheads following displaced
  messages.
- **Nested activation geometry**: extra level-2 bar, zero-height step
  fallback, missing `Math.max(createY, position)` (`LiveBoxes.java:330`),
  self-message activation start (`CommunicationTileSelf.java:120-121`), and
  activation after a divider binding to the previous message
  (`SequenceDiagram.java:275,392`).
- **childCount** (178 structural fixtures): element-set differences; triage
  per fixture.
- **Box geometry**: Doll's teoz layout (y, `BOX_PAD`, title height).
- **Document scale** (javedu-98, kepuxa-88, nabesa-52, vikelu-53): scale
  factor resolution.
- **`stereotypePosition bottom`** (`Participant.java:130-135`): row order and
  the lifeline title (todetu-82, xakuro-97, rising +2 since T3e).
- **Paint, outside the sequence engine:** `%reverse_hsluv_color` rounding in
  the TIM builtin (davipu-63, fixecu-74, losilu-30, naliba-15; the last 4
  paint-only rows, title chrome); `core/svg-shapes.ts` emits an 8-digit fill
  without `SvgGraphics#fillMe`'s `fill-opacity` split (`SvgGraphics.java:
  879-887`; alpha bands and notes in every engine); `StereotypeDecoration.
  ts:139-141` misses `StringUtils.isEmpty`'s whitespace rule (fakova-98,
  jefoke-95, nimoxu-60); the jar's unknown-skinparam warning banner is not
  drawn.
- **Small, unexplored or 0-row:** `partition` (unported), exo `hidden`,
  `note across` VMERGE/stereo/colour, `Note#withPosition` for exo-overridden
  notes, negative `Shadowing`, `topurl`/`footbox` legacy reads, the
  `<style> note { HorizontalAlignment }` vs `noteTextAlignment` question,
  `sequenceParticipant underline`, the jar's `<img data:>` display rewrite,
  the creole `]` after `</color>` under a transparent FontColor (pizupi-41).
- **Not counted:** jetigu-21-zaje860 and nuzise-60-temi305 are in
  dot-cache/sequence (moved from activity by aepp/T1e, 2026-10-10) but not in
  the sequence diff-baseline, so no ratchet sees them.

### Error rows -> command mission (D8)
The 13 `error` rows are unchanged: CommandUrl, CommandLinkAnchor,
CommandActivate2, CommandStyleImport, YAML front-matter, URL notes, `hide`
stereotype gender, and one `!includedef` harness gap.

### Flags
- **Halt, then ruling (D4 Amendment 1 → 2):** `Style#mergeNestedChildOver`
  was unported. The user ruled "follow A for the port, but expand" to
  additive ports of unported `core/style` members.
- **Stop 6 caught at integration (journal row 47):** merging T3a and T3e
  broke a pinned golden (nifixi-65), because the blotter's transparency test
  missed `PAINT_NONE`. It was fixed before any close commit, deviating from
  "halt", and is flagged for review.
- **Stop 11 / D5 Amendment 1:** `RenderOptions` exposes `Partial<Theme>`. The
  user ruled delete (T3g, BREAKING CHANGE).
- **Public behaviour (D5):** `Partial<Theme>` `colors.border` and
  `fontFamily` no longer reach sequence participants or labels; the jar's
  routes (`skinparam participantBorderColor`, `defaultFontName`) do.
- **Harness fix (journal row 40):** `render-fixture-sequence.ts` now seeds
  def ids as `index.ts` does.
- **Dependabot:** `origin/main` gained two dev-only PRs (vitest 5.0.5 et
  al.). Rebase onto the updated `main`.

---

## graphviz-tracker-consume (gtc) — DONE 2026-10-19 (branch `fix/graphviz-tracker-consume`, unsigned, not pushed; lands via merge-commit PR after the user's `git rebase -S 9094705aa`)

**What changed:** every in-scope TRACKER box (14, 16, 28, 29, 30, 32, 33, 34) is ticked per D2 on
dot-engine 2.4.0; no residual traced into dot-engine. Fixes were all post-layout drawing: `<style>`/root
container colours, component FontStyle and a description arrow cascade (`root, element, componentdiagram,
arrow`), `skinparam arrow<<tag>> { Color;line.Bold() }`, the edge-label TextBlockMarged UEmpty and
alignment (`SvekEdge.java:372-381`), note-on-cluster not opalised and `GMN<n>` note names, ortho xlabel
line split, svek link order (`CucaDiagramFileMakerSvek.java:90-114`) and the group auto-link offset,
state label `textLength` and label-box ink fold, state title Y from `clusters[].label` (D3), and nine
deroxu families (hidden links via UHidden, `skinparam <<X>> {`, hide-stereotype styling, single rounding
under dpi/scale, trailing link `#color`, stereotype Shadowing + scaled filter, stereotype font/border/
arrow-font keys, port-cluster title width, earliest-label stereotype ties).

**Counts b0 → final** (conformant/structural/diverged): component 188/13/65 → **214/12/40**, usecase
62/4/27 → **67/7/19**, unknown 486/16/323 → **506/18/301**, state 78/11/184 → **99/14/160**; every other
engine unchanged. 0 conformant losses in all 28 engines at every close. Census Σ component 1927 → 1035,
usecase 715 → 381, unknown 22449 → 19025, state 8201 → 7801, class/object unchanged; 0 rows rose. Pins:
svg-description 367 → **418**, svg-state 60 → **95**, diff-baseline jecici 105 → 2. User rulings
2026-10-18/19: D5 amended twice (src/core style seam, `SvekEdge.ts`) and class edits kept at T6j.

**Open residuals (no owner yet; mechanisms in `plans/graphviz-tracker-consume/decision-journal.md`):**
- state/lurage-50-kobo763: `skinparam maxMessageSize` not threaded into `computeReservedLabelBox`
  (`attachInlineTransitionLabel`); one 495-wide line vs the jar's 8.
- banatu-09/xusuxe-62: root `FontColor` tier missing in `textFontColor` (`usymbol-resolve.ts:140`).
- Description arrow tag cascade has no FontSize/LineStyle; skinparam `line.dashed`/`line.dotted` tokens
  on stereotyped arrows ignored (pemifo, kokodo, koxeca, minulo, vaseda); `link-grammar` keeps only the
  first `<<..>>` of a link; `<style>` and skinparam arrow-tag spellings share one field.
- Single-line-title port cluster sits 3.75 px left of the jar (T6i probe `one`; jar dot warns "table
  size too small").
- Unchromed canvas width ignores a group-autolink label's ink (`computeTotalDimensions`; T5b probe).
- Chrome legend rect writes stroke attributes where the jar writes `style="stroke:…"`.
- `data-qualified-name` of an entity inside a cluster is the leaf name, the jar's is `Cluster.Leaf`.
- With `RectangleBackgroundColor<<X>>` then `PackageBackgroundColor<<X>>` the jar's rectangle cluster
  takes the Package value (unexplained).
- tuliba-37 rect rx/ry 12.5 vs 2.5; usecase zotiru-33 x offset 218.787 (both structural-match, undiagnosed).
- `onlyOneLink` (`GraphvizImageBuilder.java:313`) ignores invisible links; port `touchingLinks` counts all.
- `src/core/assemble-svg.ts` is 538 lines (> 500 cap, pre-existing): split it.

## description-url-wrappers (dur) — DONE 2026-10-16 (merged to local main as a merge commit, not pushed; commits unsigned pending the user's signing rebase)

**What changed:** the description engine now emits the jar's hyperlinks and edge ids. Entity
`[[url]]` (inline, bracket shorthand, `url of|for X is`) is kept as the raw token by the parser
(`DescriptiveNode.url`), resolved at the layout seam with `UrlBuilder(topurl, STRICT)` and drawn as one
`<a>` around the entity (`EntityImageDescription.java:139,304-305,327-328`); group urls open the
`<a>` inside core `Cluster.drawU` (`Cluster.java:339-341,376-379`); creole `[[url label]]` in entity
text, notes and link labels wraps each text run, sprite, img and OpenIconic atom in its own `<a>`
(`AtomText.java:197-198,235-236`, `AtomSprite.java:73-80`, `AtomOpenIconic.java:76-82`), and
OpenIconic glyphs are now measured and drawn in description text; under `set separator` edge
`path/@id` and link comments use leaf names (`Link.java:106-120`, `Quark.java:84-86`).

**Counts b0 → final** (conformant/structural/diverged): component 180/12/74 → **188/13/65**, usecase
58/2/33 → **62/4/27**, unknown 483/16/326 → **486/16/323**; every other engine unchanged. 0 conformant
losses in all 28 engines at b1, b2 and b4 (b3 folded into b4, journal row 32).
- Census component Σ 2201 → **1927**, zero-diff 179 → 187; usecase Σ 688 → 715 (vivido, ridola rise
  with stated mechanisms: structural diffs gone, numeric residuals now charged), zero-diff 58 → 62.
- D1: met, clause by clause (journal row 39).
- Pins: svg-description 352 → **367**, layout-parity 489 → 490 (nixeka), diff-baseline xufexu 2 → 0,
  census pins tightened on 14 fallen rows.

**Open residuals (no owner yet; mechanisms in `plans/description-url-wrappers/decision-journal.md`
and `fixtures.md` ledger):**
- Url label is flattened where the jar builds one `AtomHorizontalTexts` (`AtomTextUtils.java:96-130`,
  `AtomHorizontalTexts.java:63-75`): vivido text y 34 px off on the 48 px sprite row — core
  `StripeSimple`, geometry change.
- `<&glyph>` in stereotype rows and edge labels still resolves to nothing on the TextBlock
  `drawAtoms`/`measureAtomsWidthHeight` path (pacope `<< <&file> >>`); measure and draw move together.
- ridola `(<&arrow-left> test)`: glyph-first line geometry (ellipse rx −0.889, glyph x +2.309, height
  43 vs 44) — NOT isolated; instrument the Sea line w/h for a glyph-first line against the jar.
- Link-label sprite not drawn (bivira `g[4]`): `SvekEdge.ts:305-321` takes the un-tabled `UText.build`
  branch when label w/h are unset.
- CLOSED by gtc T6b (2026-10-18). Hidden-link draw gap (jajeve; `-[hidden]-` draws a visible `<g class="link">`): `link.hidden` not in
  the edge skip (`layout-helpers-types.ts:223-229`, reverted for a canvas regression).
- CLOSED by gtc T4 (2026-10-18). Anonymous note id `__note_N` vs the jar's `getUniqueSequence("GMN")` (tuliba;
  `CommandFactoryNoteOnEntity.java:327`, `parse-state.ts:456`).
- Note urls: `EntityImageNote.java:194-205` calls `startUrl`; the description parser stores no note url.
- ELK path: `description-elk-adapter.ts` builds the geo without `topurl` (relative urls unprefixed).
- jobuje note hyperlink colour `#0FF` vs `#00F` and note text fill; nevuzi width +1 (pre-existing).
- `layout-dot-tree.ts` is 633 lines (> 500 hook cap since before dur): split it.
- Tracked census-component pin is stale upward on 5 rows vs a fresh census (cumofi, dirofi, gevozu,
  ravodu, sunuju; pin measured at `5b4b5c731`): re-pin at the next census refresh.
- state rows dajipi/dapunu/kenuci: block-level state entity/cluster/link/note urls not emitted.

**Flags for review:** mid-mission user request added GitHub ruleset 25246900 (signed commits on main)
and repo `commit.gpgsign=true`; mission commits are unsigned until the user runs the signing rebase
(journal rows 19-20). `node_modules` predates `c93806188` (run `npm ci`). Two orchestrator `cd`s below
the root (rows 2, 14), both read-only and reverted.

---

## component-divergence-drive (codd) — DONE 2026-10-15 (merged to local main as a merge commit, not pushed)

**What changed:** post-layout drawing of the description engine. Containers draw at the engine's
cluster rect (not a padded child union); `skinparam packagestyle`; `set separator` phantom groups and
their uid order; container packing/scoping (`useIntermediatePackages`, scoped reopen); kermor group
notes and the kermor port frontier; notes drawn as the jar's opale entity group; entity/edge colour
precedence (stereotype tier, element buckets, ports, container inline colours, RoundCorner); canvas
(degenerate predicate, background rect order, style document margin, scale/dpi under chrome); text
(edge labels at the table corner, entity/cluster title alignment from the style cascade, stereotype
font size + AtomText 10-px clamp, MinimumWidth, creole cluster titles, `%n()`, embedded-quote
displays); self-loops and port labels reach the DOT; `skinparam arrowThickness`. The census and the
description ratchet now render through `renderSync` like the survey.

**Counts b0 → final** (conformant/structural/diverged): component 69/70/127 → **180/12/74**, usecase
30/17/46 → 58/2/33, unknown 423/48/354 → 483/16/326, network 0 → 1. 0 conformant losses in all 28
engines at b1 and b5 (b2–b4 closes folded into b5, journal row 41).
- Census component Σ (renderSync instrument) 21319 → **2201** (10.3%), zero-diff 68 → 179.
- D1: all five clauses met (journal row 47).
- Pins: svg-description 89 → 352, layout-parity 469 → 489, diff-baseline tightened on 17 rows,
  census pins updated where rows fell.

**Open residuals (owners; mechanisms in `plans/component-divergence-drive/decision-journal.md`):**
- ~~`[[url]]` → `<a>`: entity url never reaches `buildEntityParams` (givape, gacida, jazabe, balopu,
  saroje; `EntityImageDescription.java:139,305,328`) and link-label url/sprite/`<img>` atoms (nevuzi,
  malumi, bivira, ruciga) → next description mission.~~ DONE by dur (T1a `5b9104d1d`, T1b `07eff7ea0`,
  T1c `384d0b9f0`, T2 `1c424dc4e`, T4 `5f54d9748`, T5 `25061136f`; pre-signing shas). balopu, saroje
  and ruciga were mis-listed: their jar SVGs contain no `<a>`. bivira's link-label sprite remains (see dur).
- ~~Edge `path @id` uses the qualified name; the jar uses `Quark.getName` (fidati, kofovu, tojitu: 88
  diffs each). Needs the separator in the edge geo → next description mission.~~ DONE by dur
  (T3 `b3ac1a279`): all three conformant.
- DONE by ddd T3a (`core/svek/extremity/MiddleCircleDecor.ts`): link middle decor `-0)-`/`-(0)-` not drawn; core `SvekEdge` has no middle decor (lakuti, bokumi,
  nofunu, saveje; `CommandLinkElement.java:104,149-157`, `SvekEdge.java:353-356`) → core mission.
- DONE by ddd T3e (`TextBlockArrow2`): description magic-arrow glyph (berelu, funeme; glyph only in `class-magic-arrow.ts`) → core.
- DONE by dss T3a and ddd T4e: note-on-link (`EntityImageNoteLink`) unported: dikexa, povuju, tujica, josoxo, usecase fogiku/jafuke.
- DONE by ddd T3c: quantifier text not drawn (purevo "1", misube "*", fetefi) though it now reaches the DOT.
- DONE by ddd T4a: degenerate-leaf sizing omits element font options (`layout.ts:406` vs `layout-dot-tree.ts:190-206`;
  kuciku, mavicu; patch proven in T4's report) — single-file, cheap.
- DONE by ddd T5e, guard removed: `<latex>` box guard in `leaf-sizing.ts:182` (kezodo, vimulo; gevozu/sunuju 164 → 68) — core, D5.
- cumofi: `skinparam handwritten` jitter and the deprecation-warning block.
- Stereotype-signed styles on description leaves/clusters and `StereotypeFontColor` (golamo, berufi);
  `Shadowing<<stereo>>` (deroxu); `!theme carbon-gray` title-style border (reroca).
- perapa/banatu port-cluster x (5.8/8.75 px) — unexplained after three probes.
- xagonu: `\r` label prefix kept, edge draw order. bagoze: rainbow second path.
- Post-colon `<<st>> text` link label is one line in the jar (`link-grammar.ts`).
- usecase/fepuvo-06-rugi981 still emits a malformed XML comment (pre-existing `error` pin).
- ELK adapter: packagestyle FOLDER and placeholder geo boxes; null-symbol packagestyles log
  `console.error` per render. Class engine keeps a root-only alignment copy.
- TRACKER 36 (dot-engine): flat adjacent unlabelled edge 0.1-0.3 px (zodela 0/1) → dot-engine.
- TRACKER #11 label-box inputs: berelu, vugaso, pumoko.

## description-svek-wrappers (dsw) — DONE 2026-10-14 (merged to local main, not pushed)

**What changed:** the description engine now hands the layout the jar's svek protection wrappers
(`p0`/`p1`, `a`/`i` on linked groups including port groups, kermor `alpha`/`beta`/`gamma` with the
group notes) and the DOT-side `ClusterHeader` title TABLE, including sprite stereotypes, title
sprites and raw `<< >>` creole. Other changes:
- New `layoutParity` gate (in-process dot-engine layout of our builder graph vs the jar's
  svek DOT), plus a 469-pin shrink-only ratchet and a survey/dashboard `layoutEqual` column.
- `dotEqual` now sees wrapper chains and title tables.
- State wrappers at any font size; state composite description widths via the creole sheet.
- deroxu's two input defects fixed (multi-line port width; inverted LEFT/UP links).

**Counts b0 → final** (conformant/structural/diverged): component 69/66/131 → 69/70/127, usecase
29/18/46 → 30/17/46, unknown 423/47/355 → 423/48/354. 0 conformant losses in all 28 engines at
every close.
- layoutEqual (comparable rows): component 244/251, usecase 71/73, unknown-DESCRIPTION 150/175,
  c4 1/5.
- svg-description ratchet 51 → 89. dot-parity component 259/263 → 260/263 (under the tighter
  check).

**Open residuals (owners):**
- ~~Post-layout drawing on layout-equal rows~~ — largely CLOSED 2026-10-15 by codd (component 69 → 180
  conformant); remaining rows are listed in the codd section above.
  T7's Table C (`.agent-notes/dsw-T7.md`) is the cheapest queue: single fill/stroke colour diffs
  and childCount.
- c4: 14 clusterTree rows whose wrappers match but cluster bb differs → unowned; next c4 work.
- ~~xagonu cluster bb~~ — CLOSED 2026-10-15 by codd T9 (867ba1fd7): description dropped every
  self-loop; xagonu now layout-equal and pinned.
- ~~deroxu render: dpi 60 scale under chrome~~ — CLOSED 2026-10-15 by codd T4 (08c9a9e08); 719/1237
  remain (Shadowing<<stereo>>, colours, @id) → codd residuals.
- ~~unknown/gerebe, jafexe container classification~~ — CLOSED 2026-10-15 by codd T8 (ec8f6e127):
  packing + scoped reopen; both conformant.
- ~~unknown dotEqual flips (golamo, juvose, rebena, vuvave, xipane)~~ — CLOSED 2026-10-15 by codd
  T2 (eb87da5ce), T7a (f0251a64d, fcff0651d), T7b (68b1b7ce8, d1b4243f7): all five layout-equal.
- State: the same multi-line port-width defect (`state-leaf-node.ts:61-64`) → unowned, state.
- Core emitter text order: the outer zaent anchor is printed before a nested child cluster in a
  port cluster (ClusterDotString.java:174-190). Layout-neutral → unowned, low.
- ~~Ratchet home for unknown DESCRIPTION / c4; stale legacy eligibility~~ — CLOSED 2026-10-15 by
  codd T1a (0b43dcfca); 115 unknown rows pinned at b5. c4's 2 conformant rows route NONE/CLASS.
- ~~10 skipped rows~~ — CLOSED 2026-10-15 by codd: 9 pinned; dirofi stays out (dotEqual false,
  jar error page).

## Post-layout residuals of the dot-engine 2.4.0 controls

Layout already equals native on all four (dsw layoutParity: equal), so what remains is drawing work:
xenusu (7/8), pavuzo (4/85, tracker 16), rubebe (160/63) and zuduxu (127/52, tracker 31).
**rubebe and zuduxu are `jarErrored` in the routing baseline:** apply the 2026-10-10 error-page
rule (`docs/svg-conformance.md`, "Error pages"; memory error-page-conformance-rule) before any
drawing work. If the stock jar errors and we render our own error page, the row is conformant;
if we draw where the latest release jar errors, it is an accepted divergence.

## dot-engine 2.4.0 bump — DONE 2026-10-14 (`chore/dot-engine-2.4.0`, merged to local main, not pushed)

**What changed:** `@knowvah/dot-engine` 2.3.0 → 2.4.0. That brings in PR #85's tracker
fixes (published in 2.3.1) and PR #86 (the graphviz 16.1.0 sync). Across all 4903 cached
fixtures, 10 render differently and only one changes verdict:
`class/nugecu-04-tona107` went structural-match → conformant (0/23 → 0/0). It is pinned in the
class ratchet (now 1003), and its A3 accepted divergence is retired. The class census was also
refreshed: bixogo, roxosu and lubicu, pinned at sep-b4, still carried stale counts. Tracker 23
and 27 are ticked; every other 28–35 entry carries a dated measurement
(`docs/graphviz-issues/TRACKER.md`). Measurements are in `.agent-notes/dot-engine-2.4.0-bump.md`.

**Follow-ons:**
1. ~~Svek wrapper clusters missing on the description path~~ — CLOSED 2026-10-14 by
   description-svek-wrappers (plain p0/p1 9e6ad6286; port, kermor and core a/i 0a94c7975).
   bamami, bobixe, pugodi, rufopi, zosuje and repoge are now layout-equal; xagonu's nesting matches
   (the residual is its cluster bb).
2. ~~deroxu-29 port-table node sizes~~ — CLOSED 2026-10-14 by dsw T8/T9 (9afa18c55, 9dd626bd5):
   two description input defects, not node sizes alone. deroxu is now layout-equal.
3. ~~`dotEqual` cannot see cluster nesting or label sizes~~ — CLOSED 2026-10-14 by dsw T1a (the
   layoutParity gate and the 469-pin ratchet) and T1b (`clusterNestingOk`).
4. Post-layout residuals: moved to their own entry below ("Post-layout residuals of the dot-engine
   2.4.0 controls").

---

## `utility-factories-port` (ufp) — DONE 2026-10-13 (batches 0–3, exit; merged to local main as a merge commit, not pushed)

**What changed:**
- The `@startuml` single-line utility diagrams are ported 1:1 as plugins, registered at their `PSystemBuilder.java:133-200` slots through a ported `PSystemSingleLineFactory` gate. They are `listopeniconic`, `openiconic`, `colors` (including `automatic`, via `HColorAutomagic`), `listemoji`/`emoji`, `listsprite` (ListArchimateSprites), `version`/`about`/`authors`/`license`, bare `stdlib`, `donors`, `skinparameters`, `charlie`, the public dedications and the eggs (Egg/AppleTwo/RIP). The base classes `UgDiagram`, `UgSimpleDiagram` and `PlainStringsDiagram` are ported too.
- **Rulings:** D13 mirrors upstream's **MIT edition** (sudoku dropped; the README section says the easter egg is intentionally absent). D14: the `version` page prints the port's own values. The about label stays `plantuml-ts version <v>`. D15 approved three core ports: `SpriteImage` (PNG sprites), `<qrcode:>` creole under MIT (a blank image via `FlashCodeUtilsNone`), and `HColorAutomagic`.
- **Utility rows: 0/15 → 15/15 in-scope conformant and pinned** (`oracle/goldens/svg-utility/ratchet.json`, 15 pins). The 2 sudoku rows are OUT under D13.
- **Unknown survey:** 408/47/370 → 423/47/355.
- **Routing:** agree 6142 → 6157, total 6870 → 6885.
- **Refusal:** erroring 238 → 225, rendering 6632 → 6660, known-gap 200 → 187.
- **0 conformant losses** in any of 28 engines against b0 (b0 → b3 had 15 movers, all in-scope, all up).
- **Authored coverage:** `tests/fixtures/utility/`, 49 rows with jar oracles (`authored-baseline.json`, never-rises + 3-render determinism). 19 rows are 0-diff. 22 jar-errors-and-we-error rows sit at 5–7 diffs (error-page residuals 1–3 below). Six are ruled differences: license ×3 145/87 (D13), about/authors 8/8 (D13 + own label), version 134/72 (D14). One is a parity gap (`listsprite` refusal, follow-on 4).
- Bundle: `dist/plantuml-ts.js` +101,705 B over b0 (budget +250 KB).

**Fixed rows with commits:**
- openiconic ×2: T1a `0873e5ad1`.
- colors ×2: T1b `5d010546b`.
- emoji ×7: T1c `e0b98d222`.
- stdlib: T1f `9c70c2680`.
- charlie: T1h `b7e3415b8`.
- dedication `kavama-92`: T1h + T1i `fbe3b697c`.
- All of the above registered by T2a `907f5a5b6`.
- archimate `xucoma-93`: T3a `954b49fe0`, merged `8d904615a`.

**Open follow-ons (mechanism, owner):**
1. **Error-page source label** (`PSystemError.java:239` prints `[From <file>.puml`; `src/core/tim/ReadLineReader.ts:37` prints `[From string`). This costs 3 diffs on every jar-errors-and-we-error page. The other 2 are our own version string, which the ruling keeps.
2. **Sequence refusal index off by one** (`src/diagrams/sequence/parser.ts:266`). It reports line/consumed as an index into `source.lines`, which excludes `@startuml`, so the class engine wins the `PSystemErrorUtils.java:140-147` tie that sequence wins in the jar. The page then names class where the jar names sequence (+2 diffs). Skinparam-stripped sources need the full-source position.
3. **Tab stops in the error listing**: `TileText.java:82-84,94-104` moves a tab to the next 8-space stop, but `src/core/error/error-page-exact.ts:178-198` handles only leading spaces.
4. ~~**`ListSpriteDiagramFactory` unported**~~ — DONE by listsprite-factory-port (#134): registered at `PSystemBuilder.java:170`; `cov-refuse-listsprite` now draws, 0 diffs (was weighted 192).
5. **Asset packaging**: ship `assets/{eggs,dedication}` to library consumers. Today the refusal gate (no asset store) errors on `kavama-92`, and so does a library user by default.
6. **Rendering gaps**:
   - No RGB PNG encoder path (`PixelImage.java:72-73`; `png-encoder.ts` writes RGBA). This affects only the href bytes of qrcode at scale 1.
   - `Parser.getScale` returns NaN where Java throws NumberFormatException (`Parser.ts:69`).
   - `UImage.getHeight` −1 is compensated at call sites.
   - LimitFinder uses raster−1 where Java uses raster−2.
   - `HColorScheme` and `HColorGradient#opposite` are unported.
   - Other sprite draw seams skip `SpriteImage`: stereotype `<<$png>>` and the class/sequence headers.
7. **Records**:
   - About 100 "never added" reasons for NWDIAG/TIMING/BPM/GIT/FLOW rows are misleading.
   - Creole/math/latex/def rows were recorded `ok` while measuring the sentinel, so the `vesuzo-97` pin is stale.
   - The utility diff-baseline's sudoku reason could cite D13.
8. **Dedupe**: `error/graphic-strings.ts` vs the ported GraphicStrings, `equalsIgnoreCase`, `removeInitialNoise`.
9. **Tooling**: `chain.sh` gates only on the 1-minute load average; the first b2 pass timed c4 out under a 30-load 15-minute average.
10. **Oracle stability**: the GPL jar's license page is nondeterministic in multi-file runs (`FlashCodeUtilsZxing.java:60` `tryLock` → `:76` null → blank QR). Re-capture license oracles one file per jar run.
11. **Out of scope by ruling:** `listfonts` (host fonts), `help` (own mission), `@startcreole/math/latex/def/sprites/crash`, `path` (INSECURE only), encrypted dedications, the key tools, `testdot`.
12. ~~**For a maintainer ruling:** ditaa under the MIT edition~~ — RULED 2026-10-14: keep ditaa; D13 covers sudoku only (`PSystemBuilder.java:165-166` disables `PSystemDitaaFactory` for MIT; the port keeps it). Recorded in D13 and the README.

**Flagged for review:**
- T0c contract deviations (journal row 9).
- The T1f about-label ruling (row 24, since confirmed by the user).
- The b2-close ratchet harness fix outside the close's write-set (row 42).
- The `repin-utility-routing.mts` carve-outs (`MIT_EDITION_SLUGS`, `ASSET_SEAM_SLUGS`, row 41).

## `wbs-engine-port` (wep) — DONE 2026-10-13 (batches 0–5, exit; merged to local main as a merge commit, not pushed)

**What changed:**
- `@startwbs` engine ported 1:1 from `net/sourceforge/plantuml/wbs/` (15 files) into `src/diagrams/wbs/` with upstream names: `WElement`, `WBSTextBlock`/`ITF`/`ITFLeaf`/`ITFComposed`/`Fork` (WBS's OWN tree layout — the guide's "shares mind-map layout" was wrong, D2), `WBSLink`, `WBSDiagram`, the seven commands, `WBSDiagramFactory`, `wbsPlugin` on the shared `TitledDiagram` path.
- **wbs survey 0 / 0 / 204 → 204 / 0 / 0** under `DeterministicMeasurer`; **176 rows pinned** byte-identical (`oracle/goldens/svg-wbs/`), the 28 stock-error rows conformant by the 2026-10-10 error-page rule (we render our error page; 2 are jar render CRASHES we now mirror). 49 authored fixtures (`tests/fixtures/wbs/`, `authored-baseline.json`): 38 zero-diff, 9 error-parity, 2 family E.
- Embed: `activity/bozido-07-geze049` wbs slot 163×145 = jar (diff 66 → 61; the rest is the gantt slot).
- Routing: 176 wbs known-misroutes → agree; refusal `tojixi-05`/`zecavo-98` → head-window known-gap; 28 wbs accepted divergences retired (now conformant).
- **Core pieces ported (maintainer-approved stop-10s):** `Style.applyStrokeAndLineColor`; `ColorParser` + `Colors.parse` (the `Colors(String,…)` ctor); creole URLs through the ported `UrlBuilder` (`CommandCreoleUrl.java:56,73-82`); hyperlink colour/underline from style (`Style.java:265-267`, `DriverTextSvg.java:133-134`); `getXlinkTitle` mirrors `Matcher.appendReplacement`'s throw; the legend merges the diagram style name (`EntityImageLegend.java:49-51`). Also `Direction.getWBSDirection` (brief corrected: default from a `-` in TYPE).
- **0 conformant losses** in any of 28 engines at every close; every non-wbs byte change was the bozido embed.

**Open follow-ons (mechanism, owner):**
1. ~~**Family E — painted background + chrome rect order**~~ — closed by dbp T2e (`87d86d5e3`, 2026-11-02; both rows 0/0, shared by mindmap/salt/wbs/gantt). (`SvgGraphics.java:189-191`, `:819-821` vs `TextBlockExporter.ts#finalizeTitledDiagramFragment`): authored `background-pink-title`, `gradient-background-title` only; no corpus row. Same as sep follow-on 2 → one shared chrome follow-on for mindmap/salt/wbs.
2. **`ProtectedCommand` unported** (`command/ProtectedCommand.java:54-78`, `core/AbstractDiagram.java:173-180`): a throwing command becomes the jar's "You should send a mail…" line-N error; ours escapes to `src/index.ts:418-419` (`cov-error-smart-level`, conformant by rule, text differs). Affects every engine → core follow-on.
3. **Creole URL residuals** (T5a): `topurl` (`CommandCreoleUrl.java:79`; port `StripeBuilder` has no skin param), url-label creole scope (`AtomTextUtils.java:79-91` vs `StripeSimple.ts:158`), transparent hyperlink colour typed as string (`UText.ts:195`), string-path `svg.ts:378 linkWrap` lacks `getXlinkTitle` decoding; stale "assumed true" comments (`driver-text-svg-decorations.ts:106-109`, `UText.ts:98-107`).
4. **Legend residuals** (T5b): fill-equals-background (`TextBlockBordered.java:123-124` vs `theme.colors.background`); same-`<style>`-block declaration order (`DarkString.java:50-66`; also title/caption/header/footer).
5. **Mindmap multiline first-line END probe** (`CommandMindMapOrgmodeMultiline.ts:53-58`) is not Java-faithful (`CommandMultilines2.java:98-104` never tests a first line against END) — mindmap follow-on, unprobed.
6. **Private colour-regex copies** (activity `dispatch-support.ts:208-212`, `CommandCreateJson.ts:73`, description `link-grammar-regex.ts`) → dedupe onto `src/core/klimt/color/ColorParser.ts`; duplicated mindmap style/skinparam helpers in `WBSDiagramFactory.ts` (module-private in `MindMapDiagramFactory.ts`); renaming the mindmap-named style modules (D12).
7. **Error oracles move with the clock** (`PSystemError.java:221-229` banner on minutes 1/8/13/15/30/39/48/55): never read a re-captured error oracle's score change as a port change.
8. **Next mission queued:** `@startuml` utility factories (`listopeniconic`, `colors`, `listfonts`, emoji, `openiconic`, `listsprite`, …) — brief via `/plan-mission` (`plans/wbs-engine-port/exit/T-next-utility-factories.md`).

## `salt-engine-port` (sep) — DONE 2026-10-12 (batches 0–5, exit; merged to main as a merge commit, not pushed)

**What changed:**
- **The `@startsalt` engine is ported 1:1** (62 Java files → `src/diagrams/salt/{element,factory}/` + root, upstream names, `@see` on every symbol): `PSystemSalt`/`PSystemSaltFactory`/`CommandAnything`, every `Element*`/`ElementFactory*`, `Positionner2`, `Grid` (JDK `HashMap` bin-order emulation for the jar's draw order), registered as `saltPlugin` in `src/index.ts`.
- Salt bucket **0/0/51 → 51/0/0**; svg-salt ratchet **0 → 50** byte pins (lakari-33 is a stock-jar crash page, conformant under the 2026-10-10 error-page rule, held as the jar-crash numeric baseline). Authored root: **30** fixtures (`tests/fixtures/salt/*.puml` + jar `.svg`, `authored-baseline.json`), 25 at 0 diffs.
- Embeds: class bixogo-47/roxosu-00 and unknown lubicu-73 (`{{salt}}` in legend/label/note) **structural-match → conformant, pinned** (class ratchet 999 → 1002); activity bozido-07's salt slot = jar (row stays blocked on wbs+gantt); gantt duxuce-04 blocked on a gantt engine. **0 conformant losses** in any of 28 engines vs b0.
- klimt pieces ported into their upstream homes (D4): `Splitter.purgeAllTag` + `FontStyle` regex getters, `UFontFactory.byDefault/serif/sansSerif/monospace`, `FontConfiguration.blackBlueTrue`, `UPixel` + `DriverPixelSvg`, `CommandCreoleSpace` + `AtomSpace` (`{kind:'space'}` creole variant), a `ColorMapper` on `UGraphic` mapped in the SVG drivers (`Fore`/`Back` accept HColors; dark/monochrome/reversecolor through klimt), and the `TitledDiagram` export margin on the fragment (`RenderFragment.exportMargin`; `TITLED_DIAGRAM_MARGIN` gone, salt `same(5)`, mindmap `same(10)`, style `Margin` wins).
- Routing/refusal: 50 salt rows `SALT -> NONE` known-misroute → `agree`; 50 svg-salt + 3 svg-class clone rows (agree 5687 → 5790, total 6641 → 6694). Dashboard knows the svg-salt and svg-mindmap ratchet families; `parity-mindmap.json` re-pinned (two stale rows).

**Flags for review:**
- `DriverPixelSvg` relies on `SvgGraphics` carrying its last fill (jar `fill="black"` first shape, `#000` after) — no fill state of its own (`.agent-notes/sep-T2g.md`).
- `UGraphic#getColorMapper?()` is OPTIONAL (missing = IDENTITY, `LimitFinder.java:227-229`) so ~35 recording graphics compile unchanged; text colour rides an optional `FontConfiguration.hColor` rather than widening `color`.
- Brief corrections: `@startuml` + `salt` never reaches the salt factory (`DiagramType.java:198-200`); `CommandAnything.java:70` fires only as `@startsalt` + `salt`. Popup draw order is jar-nondeterministic (identity-hashed `HashMap`, `ElementMenuBar.java:54,123`) — `cov-menu-three-popups` is a `jar-flake` row.
- `src/index.ts` is 521 lines (pre-existing over the 500 cap, +2 for the registration).

**Open (owners — mechanisms in `plans/salt-engine-port/decision-journal.md` rows 38–43):**
1. **`<space:N>` in a class MEMBER row** contributes nothing where the jar advances N — `MemberRenderAtom` has no space variant (`class-member-creole.ts:316-318`; 28 class files reference the type; no cached row) → class residual drive.
2. **Chrome + painted root background**: the jar paints the background rect first at the final size (`SvgGraphics.java:188-191`, `:817-819`); salt and mindmap paint it inside `drawBodyAt` at the raw size, after the title (`salt/index.ts`, `mindmap/index.ts`); no corpus row → mindmap/salt follow-on.
3. **Activity background never colour-mapped** (`activity/renderer.ts:438,441` vs `SvgGraphics.java:176-188`; probes `measurements/T5c/audit/`) → activity residual drive.
4. **`PSystemErrorUtils#checkBasicError` unported** (`src/core/error/PSystemErrorUtils.ts:12-17`): the `@startuml` + `salt` error page says "Syntax Error?" where the jar says "This looks like a salt diagram…" (conformant by rule, text differs) → error-page follow-on.
5. **ColorMapper seam residuals** (`.agent-notes/sep-T5c.md`): `<color:black>` over `blackBlueTrue` under `mode dark` paints the dark partner (upstream `changeColor` drops it; gone once the two `FontConfiguration` types unify); sprite tints / the sprite collector map with IDENTITY (`SpriteMonochrome.java:180-188`); class/activity hex post-process keeps alpha under `reversecolor` (`fragment-color-mapper.ts#mapHexChannels` vs `ColorUtils.java:166`).
6. **wbs / gantt engines** (bozido-07, duxuce-04 blocked) — mission-index D3/D4. **wbs half DONE 2026-10-13** (`wbs-engine-port`, bozido's wbs slot = jar); gantt open.

## `class-divergence-drive-8` (cdd8) — DONE 2026-10-12 (batches 0, 1, 2a–2c, 3, exit)

**What changed:**
- **ELK is ported**, not deferred: upstream's `elk/proxy/` layer as a swappable `ElkBackend` (`src/core/elk/`), elkjs **0.12.0** (the jar's ELK) as the default backend, and 1:1 ports of `CucaDiagramFileMakerElk`, `MyElkDrawing`, `MyElkCluster`, `MyElkEdge` (+ the previously unported `ExtremityExtends`). Class and description engines route `!pragma layout elk` through it.
- Class bucket **713/3/7 → 720/3/0**; unknown CLASS-routed **275/10/2 → 282/3/2** (the 2 diverged are error-page conformant). Class ratchet **983 → 999** pins. **0 conformant losses** in any engine vs b0.
- Fixed and pinned: the 7 class ELK rows (T3a f85c21e4c); vakovo-25, fakone-16, japode-92, tikiti-02 (T0b re-capture without the smetana pragma); xagomi-49 (T1e bf07be2bd, class svek hexagon); sapofa-97 (T1d c719796d4, latex sized by JLaTeXMath's TeXIcon rule); dezobu-62 (T1c f4b59b00e+32dc14038, archimate sprite stereotype); plus semutu-45 and gadufu-56 (conformant since lgm/aepp, never pinned).
- Non-class gains: component dirofi-81 (description ELK), turasu-73 (multi-leaf `stereotypeSprite`), mindmap fovule-12/gukofo-85 and state gupeto-19 (latex sizing), unknown lafeze-33/rumepo-86/viraki-97/xemoba-72.
- Acceptances retired: bixogo-47, roxosu-00 (false mechanism, D8), four smetana rows, the 7 ELK rows. Active entries 75 → 62; none mentions ELK.

**Flags for review:**
- **D12:** a class row is ratchet-eligible with `dotEqual: true` OR `oracleBlind: true` + `!pragma layout elk` in its cached `in.puml` (`class.golden.ratchet.test.ts#isRatchetEligible`).
- **Public API (D2b):** `RenderOptions.elk?: ElkBackend`, exported `loadElk()` and `type ElkBackend`; `renderSync` throws for an ELK diagram without `options.elk`; `render()` lazy-loads.
- **D13 adapter:** `ElkDiagramAdapter` (frozen) is the seam engines implement; `makeElkLayout(adapter, backend, newMyElkDrawing)` takes a drawing factory because `CucaDiagramFileMakerElk.java:495-496` sizes MinMax by drawing.
- `vite.config.ts` now keeps `elkjs` external (journal row 13), per the standing "depend, don't redistribute" rule.
- Two description size-backlog pins RAISED as reveals (gevozu-46, sunuju-01: 1.263889 → 2.319445; journal row 16).

**Open (owners):**
1. ~~**salt-engine-port**~~ — DONE 2026-10-12 (section above): lubicu-73, bixogo-47, roxosu-00 conformant and pinned.
2. **Description stereotype-scoped style + document margin** (T3b ledger): c4/vakasu-51 (stereotype-keyed skinparam/`<style>` for entities, links via AddRelTag and legend; `root { Margin 10 }` → `theme.diagramMargin` read only by activity; legend font under `skinparam dpi`), unknown/foraba-98 (`skinparam rectangle<<osa_server>>`; `theme-element-resolve.ts:21` has no stereotype tier). Neither is ELK.
3. **Class ELK long tail** (T3a refuses with an error where the jar draws; no corpus row): notes, notes on links, stereotyped/legend packages, USymbol packages, `together`, `scale`/`newpage` under ELK. Author fixtures + oracles first.
4. **Description `[<latex>…]` component sizing** — the `[ ]` sizer does not measure `<latex>` (40×44 boxes; gevozu/sunuju). Revealed by T1d.
5. **Mixed text+`<latex>` label estimate** — `TEXT_SPAN_*` in `latex.ts#measureMixedLabel` (renderNodeLabel gets no measurer; needs `src/core/usymbol-shapes.ts`). Re-slotted from T1d.
6. **Description hexagon outline** — description still passes `hexagonPolygon: null` (`renderer-entity.ts:288`); class got it in T1e.
7. **Latex port gaps (not library-forced)** — `\ldots`/`\cdots`/`\ddots`, `\bowtie`/`\models`/`\mapsto`, `\stackrel`/`\overset`/`\underset`, primes, extensible `\left|`; array/accent/underline atoms; `scale N` not applied to latex images (corumi). D11.3 candidates (text kern pairs, collapsed text spaces) unsigned: no rendering fixture.
8. **nugecu-04** stays accepted (D5/D11.1; dot-engine A3).
9. **Harness hygiene:** `TextBlockUtils.EMPTY_TEXT_BLOCK` is `undefined` in the port vs upstream `empty(0,0)`; `loadElk()` throws inside a Web Worker (elkjs claims `self.onmessage`); `render()` creates a fresh ELK worker per ELK diagram.

## `activity-error-page-parity` (aepp) — DONE 2026-10-10 (batches 0–3)

**What changed:**
- The user's error-page rule landed: where the stock jar errors, we are conformant iff we render our own error page (`docs/svg-conformance.md`, "Error pages").
- Stock-jar record: `oracle/goldens/stock-error-pages.json`, 114 rows, built by `scripts/stock-jar-verify.sh`.
- Survey verdict: the survey reads `setErrorPageObserver`.
- Activity went **433/1/17 → 448/1/0** (449 rows). All 14 jar-error rows are now `errorPage`; tidoda is conformant and pinned.
- jetigu and nuzise moved to sequence.
- All-engine survey b0 → final: 62 movers, **0 conformant losses**.

**Error-conformant gains outside activity** (listed by name in `plans/activity-error-page-parity/measurements/final-error-rows.txt`):
- unknown +25 (stop 6; user accepted)
- timing +6, state +4, class +3, mindmap +3, c4 +1, gantt +1

Follow-ons:

1. **bozido-07-geze049 (D4).** It waits on the wbs, salt and gantt engines, each its own engine-port mission. Its mindmap slot is already exact.
2. ~~**Jar errors, we draw (57 rows, `firstDiff: 'error-page'`).**~~ CLOSED by user ruling 2026-10-10: accepted divergences. All 57 also error on the official v1.2026.8 release jar, and each is signed in `oracle/accepted-divergences.json`. See DIVERGENCES.md, "We draw where the jar errors".
   - wbs 28, unknown 13, gantt 10, regex 2, and c4/chronology/ebnf/salt 1 each.
   - A new row of this kind needs the same release check before it is signed.
3. **Oracle-widths crashes.**
   - class/zuduxu and unknown/rubebe crash only under `-DPLANTUML_DETERMINISTIC_TEXT` (graphviz loses the `sametail` edge, then `Neighborhood.java:72-80,151`).
   - They are admitted with `provenance: 'oracle-widths'` by user ruling. Re-run `scripts/stock-jar-verify.sh` on every pin or seam change, because the set can grow or shrink.
4. **RoundCorner ports not done (no consumer or fixture):**
   - `titleBorderRoundCorner` and `legendBorderRoundCorner` (`FromSkinparamToStyle.java:169,175`)
   - `package` rounded-folder RoundCorner (the `USymbolFolder` rounded path plus the canvas-origin shift)
5. **T1g broadened relationship FullIds.** `requalifyFullIds` now applies to every namespaced relationship, not only the two fixtures; the all-engine survey showed 0 losses from it.
   - Watch `class-assoc-subsume` and `dotEdgeReversed` if a namespaced-relationship regression appears.
6. **Harness hygiene:**
   - `measurements/survey-all.sh` hard-codes `cd` to the main checkout, so it is unusable from a worktree as-is. Fix it in the next mission's copy.
   - `scripts/__pycache__/compile-themes.cpython-313.pyc` is tracked in git.

## `instrument-space-width` (isw) — DONE 2026-10-09 (batches 0, 1, 2a–2c, final)

Oracle seam #4 (fork `eb0f3cff7df`) measures U+0020 as U+0021 (44 tenths)
and float-rounds widths like the stock bounder; `DeterministicMeasurer`
mirrors it; whole oracle re-captured one JVM per fixture. Instrument exact
(47,920/47,920), 539 owed rows at b1 → 0, 0 conformant losses, 0 elements
away; crash pages 33 → 6; sequence Σ 304,703 → 150,933. Production output
changed by attributed family fixes (user ruling). Follow-ons — none is
space-revealed or owed; each found during the mission with its mechanism:

1. **Re-capture tool: multi-page fixtures.** `scripts/lib/recapture-manifest.ts`
   lists only `<name>.svg`; `<name>_NNN.svg` pages (tests/fixtures/unwind2-S4)
   were re-captured by hand (isw journal row 22).
2. **Unscaled activity double rounding** hidden by the 0.01 tolerance
   (lidefe-01, zejuso-92: a translate applied to already-rounded strings) —
   format activity once at export, ungated (isw T2c-scale note).
3. **Scaled root width/height** (`SvgGraphics.java:800-813` format(maxX)) in
   mindmap-without-chrome, class, json, sequence, state, description.
4. **Sequence notes:** top/bottom/self/exo tiles, reverse-arrow anchoring
   (TileBuilder swap), note outline vertex order / hnote polygon, `/ note`
   NotesTile stacking (isw T2b-seq note).
5. **json/map `MaximumWidth` wrapping** unported (object/maxosa-84: jar 98
   `<text>`, ours 63).
6. **Class:** collapsed empty package ignores `hide <<q>> stereotype`
   (layout order, EntityImageEmptyPackage.java:126-128); folder-package
   multi-line title centring; 3 stereotyped json leaves +0.167 y.
7. **Description:** stereotype style tags (`.pad {}`) unapplied; link
   label/note positions; a fourth `removeEmptyColumns` copy (dedupe into core).
8. **susipa-95** (mindmap, empty tree): the jar draws its NPE crash report
   (ReportLog.java:105-125); ours a syntax-error page — re-pinned 337 by ruling.
9. **Unknown ACTIVITY-typed fixtures** have no ratchet tree: cezeje-11,
   febuci-08, godixi-01, kakitu-70, nunema-69, nupiko-03 are conformant but
   unpinned.
10. **Sequence draw-side plugin seam:** `render(geo, theme, measurer?)` is
    optional for every other engine; sequence requires it.

## `large-group-mirror` (lgm) — DONE 2026-10-08 (T0a–T1e + T-exit/T-close-out, batches 0–2)

Retired three `DIVERGENCES.md` entries (A1 edge precision, A2 non-class
`mainframe` sizing, A3 composite-anchor clip rect) plus, by user order, the
42x42 `{{ }}` slot via oracle seam #3 (fork `37c07dce45a`). b0→final: 12
fixtures →conformant, 0 losses, 0 element moves away from the jar, 112
sequence rows fell / 0 rose (Σ 306549→304703). Follow-ons, each with its
mechanism:

1. ~~**`instrument-space-width` (user ruling 2026-10-08, option 1)**~~ — DONE 2026-10-09 (see the isw section above).
   The deterministic-text oracle installs upstream's `UnicodeFontWidthSansSerif`,
   which gives U+0020 width 0 (block 0, index 32); every oracle text with a
   space is narrower than the stock jar draws it (538/538 sampled
   `textLength`s), and `WidthTableMeasurer` mirrors it (production
   `jarMeasurer`: 3.797 px @12pt). A lone-space UText crashes the jar
   (`Slot.java:44-45` via `SlotFinder.drawText`) → kovaxi-11, zidebi-71,
   runima-82, pixisi-38 are crash pages with a random `IconLoader` icon.
   Scope: fork seam #4 + the identical `WidthTableMeasurer` change, a space
   width DERIVED from upstream data (first candidate: the table's own U+00A0
   entry, 3.3 px @12pt — verify against real metrics, never fit); full
   corpus re-capture, one JVM per `{{ }}` fixture; every ratchet re-pinned;
   then drop `ORACLE_CRASH_FIXTURES` from `description-parity.ratchet.test.ts`.
   Needs `/plan-mission`.
2. **`rebaseline-svg-goldens.ts` batching is unsafe.** It renders 120
   fixtures per JVM and claims byte-identical output; measured false for
   `@startdot` (5 svg-dot goldens report CHANGED batched, equal solo) and
   `{{ }}` (zidebi 875 px batched vs 895 solo — JVM static state). Make it
   one JVM per fixture for those classes, or per fixture outright.
3. **State DOT member order** (`viroxo-69-fito663`, 90 diffs): the jar emits
   `comp1`'s members (`[*]`, chk, end, zaent) in a different DOT order than
   ours, so graphviz places nodes 2-3 px away before any clip; structural DOT
   parity cannot see order. Owner: `state-composite-cluster.ts` emission.
4. ~~**Description port-cluster DOT wrappers**~~ — DONE (description svek-driver, #335, 2026-12-13): description's
   port-cluster DOT now comes from core `cluster-dot-string.ts`, which sets `borderPointAncestorWrap`
   (`ClusterDotString.java:91-96`), and the `registerPortCluster` WeakMap is gone.
   `tests/unit/description/lgm-T1b-port-cluster-clip.test.ts` is a plain `it`, no longer an `it.fails` pin.
5. **One-call frontier boxes still drawn in class** (`class-geo-builders-port.ts#portFrontierBox`,
   `class-edge-geo.ts`): needs the L+2 replay state that core `ClusterLayout` now keeps for state and
   description (`Cluster.java:344-345,430`). The description half (`computePortClusterBbox`) is DONE
   (#335, 2026-12-13).
6. **Description leaf magnetic border** — not inspected. Class got the leaf
   arm (`SvekNode.java:486-492` → `EntityImageDescription.java:362-366` →
   `USymbolFolder.java:185-209`); check whether description reaches it.
7. **Hexagon/octagon polygon unread** (`DotStringFactory.java:413-418`,
   drawn at `EntityImageDescription.java:336-342`; ours
   `renderer-entity.ts:288` `hexagonPolygon: null`): bisedo-29 (component),
   nejuge-86, vasuka-21, xucura-15, xagomi-49 (unknown). KERMOR cluster notes
   (`DotStringFactory.java:446-461`) unported: fojamu-08, siseda-71,
   zubujo-87.
8. **Class tail port + decorated tail** (`[x]` with `o.d.>`, `<|-u->`,
   `+-l->`): the jar puts the tail polygon 13.69 px (diamond) / 6.78 px
   (plus) left of the path start; ours on it. Mechanism not isolated (lead:
   Kal offset in `SvekEdge#getExtremitySimplier`).
9. **`decace-28-majo724` `note left` is 1 px narrow** (sequence note sizing);
   it makes the mainframe 1 px narrow.
10. **`romuru-66-samu329`** surveys conformant via `renderSync` but is
    `status: error` in `oracle/goldens/svg-activity/diff-baseline.json` —
    check `render-fixture-activity.ts` against `src/index.ts`
    (conformance-harness-mirrors-index-ts) and promote it.
11. **Census pins stale since 2026-09-20**: `census-component.json` /
    `census-usecase.json` are 16 rows lower than b0 (pre-lgm rises, listed in
    `plans/large-group-mirror/measurements/census-premission-rises.txt`); the
    census renders without chrome. Attribute each rise before refreshing.
12. **Two `src` files over 500 lines** after the 2026-10-08 prettier fix:
    `src/diagrams/activity/dispatch-support.ts` (523, pre-existing),
    `src/core/svek/image/EntityImageDescriptionTextBlock.ts` (504).
13. **dot-engine routing differences** filed as `docs/graphviz-issues/28-35`
    (11 of 1698 cached dots): candidates for the engine owner.

## `unwind2` small groups 1–3 — DONE 2026-10-08 (branch `fix/unwind-small`, S1–S11)

Mirror-the-jar unwinds, by user ruling: the packet spanning stub, HCL styles
and parse errors, the json key cells and JsonObject members, tab stops, sequence
delay ink, newpage clip, create/return, the `!theme` residue, the PNG bytes
(pako), sprite tint over the element fill, bundled skins, the error-page logo
and Arecibo image, frame and element shadows, the ref tile, sequence text
`#000`, and creole sprites in every text path. The only remaining divergence
added in these groups is the error page's clock-selected banners, which `src/`
cannot draw because it reads no clock. Sequence Σ weightedScore fell from
1,155,701 to about 308k with 0 rises; 1113 rows were re-pinned.

**Follow-ons, all mirror defects:**
- jucidi residuals (`.agent-notes/jucidi-mirror.md`):
  - an elseif chain after `:receive;` crashes in snake-merge;
  - the while backward box lane;
  - the many-case switch label lane;
  - the fork-merge top bar lane (`ParallelBuilderMerge.java:76`).
- U4:
  - engines that never draw `<$sprite>`;
  - non-ND `<img>` re-encode. The jar decodes, resamples and re-encodes: 1 palette and 3 RGB jar PNGs (ticoxo, gabeme, kavama, kicizi).
  - the top-level `Alice -> Bob : hi` 19-attribute diff.
- U3: class members, description link labels and state transition labels skip `getWithNewlines`.
- S2b — **both CLOSED by data-diagram-conformance (ddc, 2026-10-28)**:
  - ~~json/yaml title chrome offset~~ — PORT-CONTROLLED (`plans/data-diagram-conformance/diagnosis/title-chrome.md`): json baked the document margin into the canvas before chrome; fixed in `src/diagrams/json/renderer.ts` (T2a, babico-87 byte-exact). Re-filed: `scale` × `title` (title unscaled; core `TextBlockExporter` scaler), see the ddc section.
  - ~~highlight paths through duplicated keys~~ — PORT-CONTROLLED (`diagnosis/highlight-dup-keys.md`): `buildHighlightMap` was navigation by node id; `Highlighted`/`isHighlighted` ported (T2b), which also closed `** / a / b` and first-match class selection.
- S3:
  - map cells skip `getWithNewlines`;
  - the object engine's private tab walk;
  - sequence trailing tab;
  - description multi-line labels are centred, where the jar left-aligns them.
- S4:
  - `destroy` does not end the lifeline;
  - `CommandActivate2` (`X ++`/`X --`) is unported;
  - "You cannot deactivate here" is missing;
  - a single-line note after a message gets its own row;
  - activated lifeline x (`LivingSpace#getPosC2`).
- S4/S8: the refusal page names description/class where the jar names sequence. This is a tie-break in `dispatcher.ts`/`parse-refusal.ts`.
- S5:
  - root `Margin` is ignored by class/usecase/mindmap;
  - sequence ignores root LineThickness/RoundCorner/LineColor and `SequenceLifeLineBorderColor`;
  - the usecase actor label ignores root FontColor;
  - the counter rule between two non-root selectors is not modelled.
- S8:
  - `@startfoo`/`@startjcckit` should draw `PSystemUnsupported`: `renderPSystemUnsupported` is ported but unreachable, and 7 goldens show it.
  - sonyxperiadev residuals are engine style gaps: sequence participant/lifeLine/arrow styles, and root FontStyle in all engines.
- S9b:
  - `hnote` should be a hexagon polygon;
  - multi-participant note text centring (`ComponentRoseNote.java:121-131`);
  - participant `rx=2.5`;
  - group frames should widen the canvas;
  - `handwritten`;
  - notes on a `ref`.
- S9b: shadowing and frame styles are resolved once per document; upstream reads the style in force when each element's line runs.
- S10: message label height should be the image height; note x padding is 10, where upstream uses 15.
- S11:
  - state transition labels draw `<$sprite>` literally (needs a core runs helper in `edge-label-box.ts`);
  - `<img:>` atoms in state text are sized but not drawn.

---

## `activity-divergence-drive-4` (add4) — DONE 2026-10-08 (T0a–T3k + T-exit/T-close-out, batches 0–4)

Branch `feat/activity-divergence-drive-4` off main `1651cf200` (merge commit, not pushed).
Brief: `plans/activity-divergence-drive-4/` (ledger `fixtures.md`, journal rows 1-64).

**Counts (b0 -> final):** add3's 48 rows Σ **4413 -> 217**; all baseline rows
100 Σ 12056 (b0′, with the new captures) -> **7 Σ 221**; pinned **301 -> 409**;
0 conformant losses in any of 28 engines (111 movers, all improvements: 99
activity, 12 `unknown`); 0 unexplained rises. The 80 uncaptured corpus fixtures:
79 captured (`tmp1` stays retired) and pinned in routing/refusal. D9 done:
`isActionSheetEligible`, every action/note/label fallback and the whole
`activity-renderer-text.ts` are deleted.

**Fixed mechanisms (Java):** switch case `FtileDecorateIn/OutLabel` wrapping +
hasPointOut merge diamond + switch notes + SIMPLE_LINE case labels + `\n` +
FtileDiamondInside hexagons + one-link edge order; `swimlaneWidth` (floor IS
applied, compression hides it), divider/band anchoring, merge-bar and
reservation lane tagging, `|name|LABEL` displays, SWIMLANE-GATE for vertical
ifs; vertical-if draw order + elseif inlabel; notes: creole sizing, `#color`,
floating, cross-lane, inside groups/whiles, top-aligned switch notes, the
stencil for `----`; partition BACK/STEREO/USymbols/title slot/warnings; core:
warning banner, theme document margin (+ with chrome), activity `scale`,
hyperlink skin, SIMPLE_LINE creole mode, run font family, zero-width stroke,
start/stop circle style priority, monochrome mapper, link-style grammar;
FtileBox Sheet + MyStencil for every action, `<code>` StripeCode, BoxStyle
outlines (box styles had NEVER reached the renderer), edge labels on the raw
worm then compressed, labels measured as drawn, group inner ink, LimitFinder
canvas/lane ink, goto lines, CommandArrow3/ArrowLong3 grammar + arrow style,
removeEmptyColumns, CommandPage/Link3/FootboxIgnored/HideShowByGender.

### Open -> add5 (7 baseline rows Σ 221 + 12 non-scored rows; mechanisms in `fixtures.md`)

- **EMBED (fikuki 14, mufixi 34, gufuma 29, pufuzi 29):** D4 oracle seam — the
  deterministic jar sizes `{{ }}` as 42x42 but draws the real image. Never fit.
- **bozido 80:** `{{ }}` nests wbs/salt/gantt; engines unported.
- **jucidi 31 — needs a user ruling:** the jar never draws `ConnectionLastElseIn`
  across lanes (`ConnectionCross.java:49-64`); ours keeps the connector
  (information-carrying). Mirror, or record in `DIVERGENCES.md`?
- **tidoda 4:** `rectangle` group style not keyed on the USymbol
  (`CommandPartition3.java:89-103,150,161-165`).
- Non-scored: 3 misfiled non-activity captures (jetigu/nuzise SEQUENCE, romuru
  CLASS); tajiri (jar errors, we draw — refusal parity); 8 jar-error pages.
- Smaller follow-ons: rainbow arrows (`Snake#drawRainbow`), fcArrow test-label
  quirks (`FtileIfLongVertical.java:144-146`, INSIDE_DIAMOND repeat), dashed
  emphasize arrowhead, `<style> root` colouring actions/arrows, Stereogroup
  `##`/`name:value`, while label `\n`, unrounded root width under `scale`
  (core `document-shell.ts`, mindmap too), walk-if-down 1-ULP hook patch
  (parked, `.agent-notes/add4-T3j-walk-if-down-local-first.patch`).

### Flags

- The deterministic jar crashes ("IllegalArgumentException start=end") on any
  blank line inside an action/note label, and on some italic/mono branch labels
  under padding — oracle cannot check those.
- Vitest per-test timeouts fire at load avg > ~50 (4 agents surveying); run gate
  sets at `--maxWorkers=4` while agents work. One sequence (nereka) failure was
  probably this, not proven (journal rows 41, 54).
- Orchestrator slips caught: a commit not gated on its test result (row 41), a
  merge gate without typecheck (row 50), a merged branch whose agent ran only
  `tests/unit` (rolled back unpushed, row 58). Gate every merge on the full
  conformance+activity+architecture set AND typecheck.
- Census claims disproved by agents: switch label height 22 (row 9), tobajo fork
  bar width (row 32), T2g's group "+1" (row 43), fukika "note x" (row 40).
- Two orchestrator merge regressions fixed at origin: note `----` without the
  stencil (row 14), zero-ink frame-title slot (row 35).

---

## `activity-divergence-drive-3` (add3) — DONE 2026-10-07 (T0a–T3j + T-exit/T-close-out, batches 0–4)

Branch `feat/activity-divergence-drive-3` off main `6eef9c769` (merge commit, not pushed).
Brief: `plans/activity-divergence-drive-3/` (ledger `fixtures.md`, journal rows 1-50).

**Counts (b0 -> final):** probe Σ 16937 over 126 rows -> **4413 over 48**; pinned
**224 -> 301**; 0 conformant losses in any engine (28 engines; non-activity movers
are 9 `unknown`-engine gains); 0 unexplained rises; gates green, 1055 test files.
`tmp1` retired (duplicate of ruzazu-94-meso880).

**Fixed mechanisms (Java):** `Snake#getTextBlockPosition` + per-site labelAlign,
`-> label;` and branch-exit labels (`ActivityDiagram3.java:437-465`, `Branch.java:222-228`),
label back-colour filter (`SvgGraphics.java:732-735`); cross-lane `LoopTranslate` kinds
(FtileRepeat backward1/2, FtileIfWithLinks x3); action and note text through a real
creole `SheetBlock1` (AtomText floor, heading heights, HORIZONTAL_LINE, embedded
diagrams, CharHidder `~` escape); Opale note sizing, LEFT default, if-own notes on
if-down and with-links, FtileWithNotes (+ its `TextBlockMarged` UEmpty margin box),
backward notes, `%n()`; condition-style EMPTY_DIAMOND for while/repeat/if;
FtileSwitchWithDiamonds/ManyLinks geometry + cross-lane case connector; snake
deferral (`UGraphicForSnake`) for cross-lane decorations; group frame per touched
lane; USymbolFrame compression ignore flags; fork welding; spot glyph outlines
captured from the jar (class-badge precedent); gradient document background,
dark circle ink, harness seed; else regex, defaultFontSize tier, padding.

### Open -> add4 (48 ledger rows; mechanisms in `fixtures.md`)

- **SWITCH (8 rows, largest sojono 276, rujixe 187):** +11 px from the case row —
  literal `getYdelta1a` gives 21, jar 32; author a multi-line case-label fixture.
- **EMBED (5):** the deterministic oracle's 42x42 `{{ }}` placeholder; never fit.
- **NOTE-MULTI giteso 440 + 3:** TextBlockMarged ink in `canvas-origin.ts`;
  missing `ActivityNote.color` in the parser.
- **Lanes:** XLANE-HLINE jucidi/pezubu (10 px divider), SWIMW cemipu / LANE-MINWIDTH
  nikinu (half-margin sum; `swimlaneWidth` is NOT a floor), NOTE-SWIMLANE razuzu,
  XLANE ruzica 105 (while back-edge `xx`).
- **tobajo 380:** fork/branch width with a differently-laned sibling (`gtile-fork.ts`).
- **xefalo 289:** GtileDiamondEmpty label height drift. **PADDING** zivege/fukika:
  activity warning-chrome banner unported. **THEME-MARGIN** labala:
  `ACTIVITY_DOCUMENT_MARGIN` hardcoded in `canvas-origin.ts`.
- UNKNOWN cakeca/zeporo/nojije/gesogi/pekefu; CREOLE-ACT zejuso/letuke; STRIPE bigide
  (+0.5 x); SLURL nesozi; small residuals (KLIMT diamond FontColor fallback, EMPH
  stroke in `renderer.ts`, NOTE-SIZE, NOTE-CREOLE).

### Flags

- D5 kept literal over T2b's proposal to skip the Sheet (journal row 15).
- Legacy label path retired by the orchestrator after a runtime census (row 16).
- GLYPH taken in scope on user direction; captured outlines cover A/B/G only.
- Two regressions were caught by the style/text census (attributes moving AWAY from
  the jar) while the probe score fell: T2a dropped if-own notes, T3b dropped a
  cross-lane connector. Keep the away-from-jar census check in every close.
- Agent rule breaches (Serena x4, `git stash` x3) were all disclosed; main verified
  clean before each merge. Machine sleep stalled three agents once (resumed).

---

## `activity-divergence-drive-2` (add2) — DONE 2026-10-03 (T0a–T3i + T-exit/T-close-out, batches 0, 1p, 1, 2a/2b, 3, 4)

Branch `feat/activity-divergence-drive-2` off main `8532ce8ba` (merge commit, not pushed).
Brief, journal (50 rows) and ledger (243 rows, every `final` set):
`plans/activity-divergence-drive-2/`. Halted once (stop 12: T1a's census found 17
unported Java connections); the maintainer chose option 2, port the missing builders
first, as an inserted batch 1p (D3 amendment, D12).

**Counts.** Activity Σ weightedScore over un-pinned baseline rows **31366 → 16937**
(245 → 126 rows); **224 fixtures byte-frozen** (67 → 224; D10 target 100); parse
`error` rows **38 → 0**; survey **67/56/250 → 225/29/119**. 0 conformant losses in any
engine (b0 → final); `unknown` +2 gains (cagoze, xucero). "extra line+arrow" rows 99 → 27.

**Fixed (mechanism, Java).** Connector merge: `UGraphicForSnake` two-pass pending
snakes, `Snake.merge`, `Worm.merge` per `MergeStrategy`, group scopes (T1b). Missing
builders: `ConditionEndStyle` HLINE (+ swimlane-aware `getMinmax`), `FtileIfLongVertical`
+ activity `!pragma` (`CommandPragma`), `ParallelBuilderMerge` (`end merge`), repeat
break welding (+ `FtileBreak` is 0x0), switch cross-lane connectors + BIG_DIAMOND
per-lane redraw (`FtileSwitchWithDiamonds.java:136-138`). Exact `Direction.fromVector`
kept exact: two arithmetic-grouping drifts fixed at their origin (`tile-coordinates`
sibling edges, `walk-repeat`). 18 activity3 `Command*` regexes (all 38 refusals).
Circle spot / label / goto tiles. Style core: ArrowHeadColor, defaultTextAlignment,
arrowFontSize, ConditionStyle InsideDiamond (`FtileDiamondSquare`), preserveAspectRatio,
hyperlinkUnderline/svgLinkTarget, activity FontName, dark-mode seeds, gradient activity
background (Paint end-to-end). Creole url `{tooltip}` boundary (klimt, D8) and
`AtomTable` grid lines. Batch 3: emphasize arrow at ct(pre-compress midpoint), every
compressed line y1<=y2, lane-divider/split/if-label/chrome canvas ink, while body draw
order, no emphasize on ConnectionBackBackward1, while specialOut, repeat noOut diamond,
fork-only X-compression skip + split builder kind, if-condition newlines + continuation
`\n`, hexagon slant, note Opale wrapper (`FtileWithNoteOpale`), partition title tab
(`USymbolFrame`), elseif incoming label, `end fork {label}`, lane `|#color|`.

### Open -> add3 (86 ledger rows; mechanisms in `fixtures.md`)

- **Cross-lane connectors (XLANE):** if-with-links detour snakes
  (`FtileIfWithLinks.java:149-286`), repeat back edges computed post-translate
  (`FtileRepeat.java:432-535`, a new `LoopTranslate` variant).
- **Snake text position:** `Snake.java:244-267` `getTextBlockPosition` (BOTTOM/CENTER/
  zigzag) — the generic edge-label placement (boxefe backward labels).
- **Notes:** width overscan (`Opale.java:56-59` margins), `FtileNoteAlone`,
  `FtileWithNotes`, notes attached to if/while/repeat/switch/split, cross-lane notes.
- **Partition ink-scan width** (`FtileGroup` getInnerMinMax).
- **Multi-line TextBlock height** under deterministic text (jupoxe north label:
  the jar reserves ~18-19 px for 2 lines, we 22; journal 42).
- **ruzazu/tmp1:** BIG vs SMALL diamond flips on our case widths.
- **reluvi:** `EMPTY_DIAMOND` repeat condition shape (`FtileRepeat.java:156-159`).
- **levuma:** start/stop circle LineColor needs its own core field (dark seed).
- **Document gradient background** (cigagu, gudute); **dakesa** gradient id hash.
- **Embedded `{{ }}`** in actions (mufixi, pufuzi): nested-diagram renderer for
  activity + action label as text/embed sequence.
- **klimt (stop 8):** `UCenteredCharacter` glyph outline (spot letters), numbered-list
  10 px floor (`AtomText.java:179-181`), creole bold in south labels (vimako),
  `%n()` TIM builtin (fabule, core preprocessor).
- Rows marked "residual needs re-census": their b2 family landed; re-measure first.

### Follow-ons filed here

- `resolveInlineLinks` belongs in a core url seam (upstream `url/UrlBuilder` is
  shared); activity imports it from `description/` under a layering allowlist.
- `tmp1` duplicates ruzazu-94-meso880 (pinned since aoh-T2) — retire it.
- Agents: Serena tools write the MAIN checkout from a worktree (5 incidents); keep the
  ban in every prompt and gate every merge on a clean main checkout.

### Flags

- Stop-12 halt (journal 5) → user option 2 → batch 1p, D3 amended + D12 (journal 6).
- Rejected and reworked before merge: T1b's uncited `AXIS_EPSILON` (fixed at the origin,
  journal 22-23), T1p-b's theme cast for `useVerticalIf` (real pragma path, journal 16).
- Interim pin round b3w1 (journal 43) before wave 2; T3c's float-touch allowlist entry
  was retired there.
- Layering allowlist for activity → `description/parse-helpers.ts` (journal 49).

---

## `activity-divergence-drive` (add1) — DONE 2026-10-02 (T0a–T3k + T-exit/T-close-out, batches 0–4)

Branch `feat/activity-divergence-drive` off main `d4e29cc8c` (merge commit, not pushed).
Brief, journal (53 rows) and ledger (134 rows, every `final` set):
`plans/activity-divergence-drive/`. Halted once (stop 3, D3 named the spot tile;
the maintainer approved the stop/end-tile write-set) and otherwise ran on push-forwards.

**Counts.** Activity Σ weightedScore over un-pinned baseline rows **60988 → 31111**
(−49.0%); survey **0/4/369 → 67/56/250**; **67 fixtures byte-frozen** in the new
`activity.golden.ratchet` (D10 target 30); `error` rows 39 → 38 (fukika promoted).
Swimlane divider Σ|ours−jar| 4444 → 1795. 0 conformant losses in any engine at four
closes; 12 non-activity gains (`unknown` activity-syntax fixtures, one class embed).
The shared note background regenerates `svg-sequence/diff-census.json` (196 fall).

**Fixed (mechanism, Java).** Canvas origin: `TitledDiagram` same(10) + `Recentred`
+5/enlarge(15) + per-shape `LimitFinder` corners incl. `HACK_X_FOR_POLYGON` arrowheads,
`LaneDivider` `UEmpty`, swimlane title glyphs, `ensureVisible` +1 — and the margin wraps
the CHROME (`TextBlockExporter.java:159-203`). Text through `DriverTextSvg`; creole
`[[url]]`/tables in action text. `ArrowsTriangle` under strictuml. `FtileCircleStop`/
`FtileCircleEndCross` 1:1. kill/detach mutate the previous instruction. `Worm` edge
order (emphasize before its segment, terminal last). Closed diamonds/hexagons
(`Hexagon.asPolygon`), own label between south and west (`FtileDiamondInside`; the
`Gtile*` path is dead, `USE_GTILE=false`). Raw 35 assembly gap + real ON_Y compression
(the unsourced `NODE_MARGIN_Y=20` is gone). `backward:` box + connectors; keyword `;`
strip narrowed; repeat-while closer `;?`. `hasPointOut` gate on top-down siblings.
Per-lane `LimitFinder` lane extents. Bar stroke+fill. Note Opale body/fold, note
background `#FEFFDD`. `activityDiamond` font handlers. Partition composite frame.

### Open -> add2 (67 rows, by family; mechanisms in `fixtures.md`)

> **add2 (2026-10-03):** Snake.merge, Opale note spike/wrapper, partition title,
> ConditionStyle/ConditionEndStyle, the style-core items, both klimt items, bazuma,
> gevaxi, fivama, table grid lines — DONE; cross-lane elbow disproved (it was a
> canvas-height -1, fixed); vimako, `%n()`, embedded `{{ }}` carried to add3.

- **Snake.merge** (touching edges fuse; needs a per-edge `MergeStrategy` through the
  if/while builders, `FtileIfDown.java:512`): becaje, bocaga, jecoxu; backward-connector
  stroke counts (citire, delide, gokagi).
- **Opale note spike** (`FtileWithNoteOpale.java:177-191`) + compression reservation;
  backward note (`InstructionRepeat.addNote`, gokagi); partition title on the group tile.
- **ConditionStyle InsideDiamond / ConditionEndStyle hline** (`FtileDiamondSquare`,
  `ConditionalBuilder.getShape2`): carapo, novata, perate, saxeku.
- **Style core:** ArrowHeadColor (`skinparam-accumulator.ts` field), gradient activity
  background (`Paint` type), `defaultTextAlignment` (molexa), `ArrowFontSize` inside
  `skinparam activity{}` (kafevi), `hyperlinkUnderline`/`svgLinkTarget`, url tooltip in
  `creole-text-lines.ts`.
- **klimt (stop 8):** `preserveAspectRatio` hardcoded in `document-shell.ts:197` (setecu);
  `CommandCreoleUrl` `{tooltip}` regex lacks a whitespace boundary (laxibe).
- **Geometry residuals:** if-with-links label height (bazuma, vimako), cross-lane elbow
  +5 under compression (7 lane rows), split-bar width (gevaxi), nested assembly order
  (fivama), table grid lines + `%n()` drawing in `renderAction`.
- **Instrument:** embedded `{{ }}` 42x42 oracle slot (gufuma, fikuki).

### Flags

- D3 amended mid-mission (journal 18-19). T3j's three title-width risers were
  conformance-harness drift (`render-fixture-activity.ts` lacked the activity chrome
  branch), retracted at the b3 close (journal 52).
- Five agents broke the no-Serena-edit / no-stash rule; three wrote the main checkout,
  one reported it untouched when it was not. Every instance was a redundant copy of
  committed work or an empty stash, verified before merging (journal 7, 32, 44, 49).
- `src/index.ts` is 531 lines (523 on main before this mission) — over the 500-line hook.

---

## `class-divergence-drive-7` — DONE 2026-09-30 (T0a–T2b + T1e′/T1g′ + T-exit/T-close-out, batches 0–3)

Branch `feat/class-divergence-drive-7` off main `bfa8d8e09` (merge commit, not pushed).
Brief and journal: `plans/class-divergence-drive-7/` (33 journal rows, `fixtures.md` 19
rows, every `final` set). Halted once (stop 14, rojida) and resumed by the maintainer
("your recommendations are fine": fix the harness normaliser, extend T1e's write-set,
confirm the `Theme.colors.arrow: Paint` widening and the T2b re-slot).

**Counts.** CLASS conformant (both trees, CLASS-routed) **974 → 982** (class 708/3/12
unchanged; unknown 266/12/9 → 274/10/3 CLASS-routed; the unknown survey 321/65/439 →
329/63/433); **ratchet 973 → 982**; routing 5090/909/105 → 5099/909/105 = 6113; refusal
5836+268 → 5845+268. D10 target 984 missed by 2 (rojida double-counted in the brief;
dezobu open). 0 conformant losses in any of the 28 engines at every close.

**Fixed (10 rows).** bisefo (gradient `arrowColor` through the klimt `createSvgGradient`
path; `acc.arrow`/`Theme.colors.arrow` are `Paint`), sejube (`arrowLollipopColor`,
`MiddleCircleCircled.java:76,88`), kexaba (`labelImage` was missing from the class
document shift — the "+7" was a frame artefact), fepiko (`DarkString` declaration-order
tie-break), josebu (sequence labels keep sprite atoms, `AtomSprite`), bonaco
(`EntityImagePort` 1:1 + `FrontierCalculator` cluster frontier through the port centres),
tefeco (description notes opale via the shared `Opale.ts`), xuloxo (wrapWidth, creole
shorthand, stereotype font, RoundCorner/`defaultTextAlignment` by stereotype, Fission
edge-label atoms), rojida (`computeDotEqual` matches graphviz-routed nested embeds as
deduplicated structural sets — pinned with no exemption), dezobu's class half (the
`<<$sprite>>` stereotype chain parse → Classifier → sizer → draw, incl. the degenerate
single-leaf path).

### Open -> cdd8

- **dezobu-62-vuzu421** (structural-match 0/6): the nested `{{ }}` description embed
  is 565×69 vs the jar's 367×75 — `CommandArchimate.java:146-152` rewrites
  `archimate … <<icon>>` to a `<<$archimate/icon>>` sprite stereotype; the description
  engine draws the «motivation-principle» label instead (standalone probe: jar
  105.575×54 with the sprite, ours 158.238×48 with the label). Description engine, not
  class.

### Follow-ons filed here (no class row; mechanisms in the journal)

- **Description:** `theme.colors.noteBackground` #FEFECE vs the jar's #FEFFDD for every
  note (T1e′) — **DONE 2026-10-02 by add1-T3d** (`plantuml.skin:3,322-324`); `strictuml` not threaded to the opale gate; a note's text drawn outside its
  `<g class="entity">`; no port of the `(0` middle decor (`CommandLinkElement.java:157`).
- **Component xufexu-38-fola855** diff-baseline 12 → 27 after the opale note: a uniform
  Δ1 in `computeInkShift`'s origin (rect −1 inset → UPath, `LimitFinder.java:164-166`);
  the agent's dot-engine attribution is UNVERIFIED with real dot — measure first.
- **Sequence** (T1f, seven mechanised residuals): queue label x+5
  (`ComponentRoseQueue.java:72-78`, ~14 fixtures); database label y
  (`ComponentRoseDatabase.java:74-90`, ~34); lifeline `<title>` via `Display#toTooltipText`
  (`ComponentRoseLine.java:82`); SVG `<img data:image/svg+xml>` decode in shared creole;
  OpenIconic/SVG sprites in heads need vector `TextRun`s; message/note/frame/divider labels
  pass no atom context; `resolveSpriteAtom` backColor/forcedColor order vs
  `SpriteMonochrome.java:216-217` (PNG bytes only).
- **Class:** port `##linecolor` not extracted (`EntityImagePort.java:123-127`,
  `color-override.ts` BACK only); multi-line port labels unverified; DiagonalCorner ink
  1 px (`class-layout-description-leaf-ink.ts` reserves rect ink); single-line/guide-line
  edge labels not wrapped under `maxMessageSize`; `<style> arrow { MaximumWidth }`
  precedence (no Theme field); `rectangle "a\nb" as P` draws a literal `\n`;
  `ClassifierGeo.entityPortUp` lives in a `declare module` augmentation in
  `class-entity-port.ts` — fold into `class-geo-types.ts` at its next split; three
  pre-existing lizard overages in `sequence-layout-participants.ts`.
- **Harness:** `computeDotEqual` still excludes ALL nested graphs when any json/yaml/hcl
  embed is present (conservative; no mixed-type fixture); `compareStructural` ignores node
  sizes (`svek-dot.ts:434`), so same-topology embeds of different size share a bucket.
- **Security (outside this mission):** code-scanning alert #23 `js/polynomial-redos`,
  `src/core/TextBlockExporter.ts:233` `BODY_ANCHOR_RE` (unanchored `[^,]+`/`[^)]+` over
  library input) — fix candidates: numeric-format captures, or `indexOf` + parse.

### Flags

- `Theme.colors.arrow` widened `string → Paint` (reachable via `RenderOptions.theme`):
  confirmed by the maintainer (journal rows 16, 24); no external consumers.
- Journal row 18/19: a fitted constant (`+8`) was rejected and replaced by the mechanism;
  the rejected commit stays in history (fc557e81d → 8fedc7112).
- The brief's cdd6 row count (14/20) was a miscount (13/19), row 1; `mkwt.sh` must be the
  mission's own copy (the brief cited cdd5's, hard-coded to its branch), row 8.

## `class-divergence-drive-6` — DONE 2026-09-30 (T0a–T3e + T-exit/T-close-out, batches 0–4)

Branch `feat/class-divergence-drive-6` (merge commit, not pushed). Brief and journal:
`plans/class-divergence-drive-6/` (85 journal rows, `fixtures.md` 61 rows, every `final`
set). main (with `mindmap-engine-port`) was merged into the branch before the exit
measurement (journal row 84), so its merge to main is a fast, conflict-free superset.

**Counts.** CLASS conformant (both trees, CLASS-routed) **932 → 974** (class 708/3/12
unchanged since b1 — the drive was the unknown tree: 224 → 266); unknown 279/79/467 (b0,
per mmp's b0-eng) → 321/65/439; **ratchet 930 → 973**; routing 4907+… → agree 5090 /
misroute 909 / jar-error 105 = 6104 rows after the mindmap union. D10 target 990 missed by
16 with every short row mechanised (README `## Status`). Non-class movers vs b0: component
codabo (→ structural-match), gutute (→ conformant), object gapisu (→ conformant), all
journaled rises; 0 losses in any engine at any close.

### ~~Open -> cdd7 (14 rows), by family~~ — RESOLVED by class-divergence-drive-7 (2026-09-30; 13 rows in fact, see that section)

- **desc-embed-ink-missing (5):** gubeca-19-lemu434, jixibu-01-xave465 (nested yaml image
  Δ1, Smetana path); josebu-55-seje426 (a: nested sequence participant sprite runs);
  rojida-14-fuli428 (conformant, unpinned: `dotEqual` false); tefeco-12-rato895 (b:
  description notes not opale).
- **class-portin-unported:** bonaco-71-xefu608 — DOT fixed 1019c3c1b; `EntityImagePort`
  draw + `FrontierCalculator` unwired.
- **class-head-arrow-triangle:** xuloxo-85-vibu502 — parse fixed 022801178; usymbol-leaf
  alignment/RoundCorner/wrapWidth + edge-label creole remain.
- **link-middle-decor-partial:** sejube-03-bote542 — shield fixed 7aae7e829;
  `arrowLollipopColor` unported.
- **edge-label-not-creole:** kexaba-26-kobu577 — main label `lp` Δ(7,7); compare dot-engine
  `lp` with real dot first ([[dot-engine-blame-needs-real-dot]]).
- **embedded-skinparam-hoisted:** dezobu-62-vuzu421 — partial d9f38d3fe; classifier
  stereotype-sprite channel.
- **embedded-engine-unported:** lubicu-73-fule059 (`{{salt}}`).
- **skinparam-gradient-flattened:** bisefo-56-dumu120 — `HColorGradient` is now ported
  (mmp T6a) for the klimt substrate; the class engine's skinparam path still flattens it.
- **cluster-style-signature-unmerged:** fepiko-26-vobi566.

### ~~Accept-candidates (D12, unsigned)~~ — SIGNED by class-divergence-drive-7 D8 (2026-09-30, `oracle/accepted-divergences.json`)

- **smetana-pragma-ignored (4):** fakone, japode, tikiti (structural fixed c5426277d T3c),
  xagomi (structural-match) — numeric residue is the `!pragma layout smetana` geometry
  (D8; the one-layout-engine ruling).
- **json-duplicate-state-fallthrough:** kokofa-47-deni140 — the jar crashes on a duplicate
  state; accept once class refuses the duplicate.
- **embedded-engine-unported → resolved by mindmap-engine-port:** semutu-45-zeno907 renders
  its embedded mindmap; the remaining 16×26 canvas gap is the oracle deterministic-text seam
  reserving 42×42 for `{{ }}` images (mmp journal row 36) — accept until the seam is fixed
  in the fork.

### Flags

- Journal row 84: `preprocessor-collector.ts`'s `{{ }}` nesting was ported twice (cdd6 for
  dezobu/rozugu, mmp T6g for semutu); cdd6's implementation kept, both tests green.
- cdd5's bullets resolved here: struck below in the cdd5 section where they were listed.

## `salt-engine-port` — proposed (cdd7 D9, 2026-09-30) — DONE 2026-10-12, see the `sep` section at the top

Hand-off from `class-divergence-drive-7` (`plans/class-divergence-drive-7/decisions.md#D9`):
the port has no `@startsalt` engine, and the one class-corpus row that needs it is
genuinely large and separable — a tracked mission, not a deferral.

- **Corpus row:** `unknown/lubicu-73-fule059` (`embedded-engine-unported`, cdd6 ledger).
  A description diagram whose rectangle label, note body and body row each embed a
  `{{salt ...}}` block. render-diff 2026-09-30: structural 2 / numeric 0, both diffs
  `childCount` on the two leaf groups — the three embed slots draw nothing.
- **Java measurement (2026-09-30):** 62 files / 5,669 lines under
  `net/sourceforge/plantuml/salt/`, `salt/element/`, `salt/factory/`
  (`find … -name '*.java' | wc -l`; `xargs cat | wc -l`). Entry: `PSystemSaltFactory`
  → `PSystemSalt` → `DataSourceImpl`/`SaltDictionary` → `factory/*` builds
  `element/*` (`ElementPyramid`, `ElementTree`, `ElementButton`, `ElementMenuBar`, …),
  `Positionner2` places them, `TableStrategy` sizes them, and every element draws
  through klimt `UGraphic` — no graphviz, so no DOT-parity gate; the harness is
  SVG-only.
- **Harness shape:** `mindmap-engine-port` T0b — a `render-fixture-salt.ts` helper, a
  golden ratchet (`salt.golden.ratchet.test.ts`, `oracle/goldens/svg-salt/`) and a
  diff-baseline ratchet, pinned from the routed salt bucket of `~/git/pdiff/`
  (`python3 scripts/populate-corpus.py` classifies it) before any drawing lands.
- **Embed seams, measured 2026-09-30 (stderr of the lubicu render):** the description
  *label* embed and the *body-row* embed already reach the registered
  `class-nested-diagram-renderer` and fail only because the nested `@startsalt` renders
  to the "unknown diagram type" SVG (no `viewBox`). The description *note* embed does
  NOT: it hits `note-layout-measure-rows.ts:220-226`'s `UNWIRED_NESTED_RENDERER`
  ("no NestedDiagramRenderer wired for {{...}} embedded-diagram note regions yet").
  Wiring that seam is in this mission's scope; it is the same recursion the label
  path already performs. (The cdd7 T0a spec said both seams were wired; the note one
  is not — cdd7 journal.)
- **Exit bar (draft):** lubicu conformant and pinned; the salt bucket's conformant count
  ≥ the mindmap-engine-port ratio (137/142) or every short row mechanised.

## `mindmap-engine-port` — DONE 2026-09-30 (T0a–T6i + T-exit/T-close-out, batches 0–7)

Branch `feat/mindmap-engine-port` (off main `2f59882a6`, merge commit at close; never
pushed). `@startmindmap` renders: **137 / 1 / 4 of 142** conformant / structural / diverged,
**137 goldens pinned** (`oracle/goldens/svg-mindmap/`), diff-baseline 5 rows (Σ 413). Ported:
the upstream style engine (`src/core/style/`, D1 — mindmap-only consumer, see
`DIVERGENCES.md` "Two style paths"), `FtileBoxOld` at its upstream path, `FingerImpl`/
`Tetris` packing, the five commands, titled chrome with the warnings banner, handwritten
export, gradient fills, klimt-scaled bodies. Routing 139 `MINDMAP -> NONE` rows → agree;
refusal 0 mindmap gaps. Journal: `plans/mindmap-engine-port/decision-journal.md` (45 rows).

### Follow-ons (filed at close-out)

1. **WBS engine** — reuses `FtileBoxOld.createWbs`, `IdeaShape`, `SkinParamColors` and the
   style engine (`WElement.java:110` shares `STEP_BY_PARENT`; `ITFLeaf.java:38`,
   `ITFComposed.java:42` import `FtileBoxOld`). Corpus: `test-results/dot-cache/wbs/` 204
   fixtures, survey 0/0/204. The same harness shape as T0b (golden ratchet + diff-baseline).
2. **Migrate the other engines to the style engine**, one engine per mission, WBS first then
   the cuca family — see `DIVERGENCES.md` "Two style paths" for the migration path.
3. **`susipa-95-tedu015` crash page** — a RENDER-time throw (`Branch.hasChildren` NPE,
   Branch.java:112) reaches `UgDiagram.exportDiagram`'s catch (UgDiagram.java:96) →
   `CrashReportHandler`/`CrashImage` (QR code, JVM fields). Needs a parse/render catch split
   in `src/index.ts#renderPagesSync` and a `CrashImage` port; large and separable (journal
   row 38). Also unported: the parse-time "Fatal crash error, you should send a mail…"
   wrapper (PSystemBuilder.java:274-278), no fixture.
4. **Oracle seam: embedded 42×42** — fix `StringBounderFromWidthTable.matchesProperty("SVG")`
   in the fork and re-render every golden with an embedded `{{ }}` diagram (journal row 36,
   memory `oracle-seam-embedded-42x42`). Maintainer-only (stops 8/9).
5. **Embedded mindmap in engines other than class** (D12 scoped it to `semutu`): the
   description/sequence/activity `{{mindmap}}` paths are unmeasured.
6. **Description labels with `<&glyph>`** draw nothing (`descAtomOps` resolver returns
   undefined for openiconic, `creole-atoms-image-resolver.ts:376`): unknown/cakutu, nixeka,
   pacope, gukibi, usecase/ridola. T6e left it to avoid non-mindmap movers (row 34).
7. **Smaller gaps, no fixture** (rows 22, 31, 33, 37, 39): late `skin` line ordering and a
   skinparam set twice with a `<style>` between (collector keeps last value/position);
   `skin sonyxperiadev` (extend `SKIN_EXPORTS` in `scripts/extract-jar-skin.ts`); block-form
   `skinparam { handwritten }` also warns; `!option handwritten true` not honoured (empty
   `PreprocessingArtifact`); monochrome maps the background only (the SVG layer dropped
   `ColorMapper`, `u-graphic-svg.ts:72`); titled+handwritten chrome not jiggled; scale-1
   `<defs>` on the chrome path; board/chart parsers trim although upstream is doTrim=false (board DONE by board-engine-port, #118);
   multiline-orgmode body lines keep their trailing space upstream; a per-command `myTrim2`
   in `MindMapDiagramFactory.ts` (Root trims via `trin` today); `parity-dashboard.ts` does
   not read the svg-mindmap ratchet/diff-baseline ("no ratchet yet" on the mindmap row).
8. **Comparator blind spots** (not port defects): root `width="1299px"` vs the jar's
   `1299.111px` on every scaled fixture (`svg-graphics-core.ts#finalizeRootAttributes`);
   `compareSvg` exempts image href bytes, so an embedded render's content is invisible.

## `class-divergence-drive-5` — DONE 2026-09-28 (T0a–T5e, batches 0–5)

Branch `feat/class-divergence-drive-5` (merge commit, not pushed). Brief and
journal: `plans/class-divergence-drive-5/` (88 journal rows, `fixtures.md` row
ledger, README Status table).

- **Oracle re-pinned 1.2026.7beta11 -> 1.2026.8beta1** (`97a5992`): fork cleaned
  (backup ref `dot-output-pre-cdd5`), rebuilt jar class-identical, every cache
  recaptured. Only one verdict moved across 28 engines: besepi -> conformant.
- **Class bucket** 707/3/13 -> 708/3/12; all 15 non-conformant rows are in-force
  acceptances. **Unknown-bucket CLASS rows** (288, `ourType` CLASS): 122/50/116
  at b1 -> **225/26/37**. CLASS conformant, both trees: 830 -> **933**
  (D6 target 972 not met; 39 short rows each journaled with the mechanism that
  stopped them). 0 conformant losses in any engine.
- **Ratchet** 706 -> **930** (2 class + 222 unknown-tree pins under
  `oracle/goldens/svg-class/unknown/`, ratchet entries carry `tree`).
- **Census** now renders through `renderSync` (D3): survey and census agree on
  all 1011 CLASS rows.
- **Findings worth keeping:** jar error pages depend on the capture minute
  (`PSystemError.java:218-228`; `.agent-notes/cdd5-T0e-*`); the survey worker's
  stdout frames were corrupted by `!log` (fixed); default-worker `npm test`
  drops files at load 80+ (`--maxWorkers=6` is clean).

### Open -> cdd6 (62 rows), by family — ~~resolved by cdd6~~ (2026-09-30: 41 fixed, 6 accept-candidate, 14 `open -> cdd7`; see the `class-divergence-drive-6` section for the survivors, everything else below is struck)

- **Style values never reach the class Theme (10):** cluster-style-signature-
  unmerged 8 (catana, cevoti, fepiko, gigoru, guxico, juzica, noxebo, tobevo),
  group-linestyle-dropped 2 (palida, zivilu). One src/core item:
  `style-map-element.ts#collectElementStyleBuckets` (LineStyle, `.label`
  FontColor, `<sname>.stereotype` beyond fontsize, `<sname>.title`),
  `skinparam-stereo-keys.ts:179`, a BorderStyle handler, `ElementColors` fields.
- **Canvas ink (12):** desc-embed-ink-missing 5 (gubeca, jixibu, josebu, rojida,
  tefeco: the ink walk's rebuilt EntityImageDescription disagrees with the real
  draw, `leaf-sizing-entity.ts`), empty-usymbol-container-ink 3 (beboke, febuli,
  fezaro), folder-tab-ink 2 (cepedu, fipezo), circle-interface-ink-y 2 (rupigu,
  vabobu: degenerate canvas needs `SvgGraphics` ensureVisible on the text
  baseline, a separate channel in `class-geo-builders.ts`).
- **Smetana/geometry:** smetana-pragma-ignored 4 (fakone, japode, tikiti,
  xagomi), json-canvas-width-1px 3 (bizasu, meramo, momada: dot-engine
  attribution UNVERIFIED, run real dot first), mainframe-svek-unnormalized 3
  (L), cluster-node-order 1 (zasuxe: feed our DOT to real dot before blaming
  dot-engine).
- **Embedded diagrams:** embedded-engine-unported 2 (mindmap/salt), embedded-
  skinparam-hoisted 1 (dezobu, shared primitive), embedded-block-skinparam-leak 1
  (rozugu).
- **Creole/text:** creole-url-hyperlink-color-hardcoded 2 (jixipo, zivenu: needs a
  hyperlinkColor on UText's FontConfiguration + ISkinSimple), edge-label-not-
  creole 2 (kexaba, rimeca).
- **Singles:** skinparam-gradient-flattened 2, class-note-text-alignment-
  unported 2, sprite-ambient-stroke 2 (jefidu + combinatory: diagnosis disproved,
  lead = `creole-atoms-image-resolver.ts:181` synthetic stroke), empty-package-
  leaf-legend, class-portin-unported (L), class-note-table-bespoke, descriptive-
  leaf-with-members (felixe), package-borderstyle-unported, package-visibility-
  icon (topave: DOT title table dims), empty-graph-svek-dimension (jititi, core
  `graph-layout.ts:318-320` vs `SvekResult.java:130-135`), json-duplicate-state-
  fallthrough (kokofa, state engine), json-leaf-maximumwidth-ignored, desc-
  separator-thickness-cleararea, link-middle-decor-partial, reversecolor-mapper-
  unported, class-head-arrow-triangle (xuloxo; also reveals c4/gikaju: `>>` head
  missing from `class-relationship-parser.ts:116`, plus C4 `$bl()` lines
  collected unsplit, `preprocessor.ts:306-308` vs `BlockUml.java:153`).
- **Harness:** pragma-regex-matches-comment (xicili), newpage-dot-page-count
  (racujo), dotequal-counts-nested-embeds (gubeca, jixibu: the survey's layout
  observer counts nested-embed graphs), and a capture rule for error pages in
  undecorated minutes (`rebaseline-svg-goldens.ts`, `capture-oracle-cache.ts`).
- **Non-class (D2, no src fix here):** state/sequence/activity/json plugins ignore
  `ParseOptions.assetStore` (jar: sprites resolve); state-json duplicate id never
  refused; nested sequence queue `<$sprite>` drawn as text; nested description
  note not opale.

### Non-class re-pin movers (D2)

Re-pin alone: 0 verdict/dotEqual movers in any non-class engine
(`b0-8beta1/NONCLASS.md`). Baselines: sequence dipazo 54->55 and susati
147->171 are jar-side teoz changes (3f6c93c5, 98059a25); 6 routing/refusal pins
became jar-error (old goldens captured in a decoration minute). Over the
mission: 12 non-class movers, all gains or reveals (sequence 6 `!log`
survey fix, object 4, c4 xetego, c4 gikaju reveal).

### Accept-candidates (D7, not signed) and flags

- accept-candidates: vakovo (smetana geometry), rubebe (upstream crash), sapofa
  (latex image size, `DIVERGENCES.md:317-339`), petiku (error-page identity
  strings, same class as luzive/sadamo).
- The 17 in-force acceptances were re-verified on 8beta1: premises unchanged
  (each reason gained one dated sentence).
- **Flags for review:** agents twice used a Serena edit tool that wrote to the
  MAIN checkout (T4e, T5e; both reverted, verified before merge); T3b used
  `git stash` (shared across worktrees; stash verified empty); T5d's
  `"0"` head -> `CIRCLE` in `renderer-arrowhead.ts` is a behaviour-bearing
  write-set extension; the unknown-tree `zolaza` now routes STATE (left the
  CLASS set by design); the T10 target counted zolaza/xuloxo although their
  fixes move them across the CLASS boundary.

## `class-divergence-drive-4` — DONE 2026-09-27 (T0a–T13, batches 0–3)

Branch `feat/class-divergence-drive-4` (merge commit). Class survey
689 / 16 / 18 → **707 / 3 / 13**. Ratchet 686 → 706. Accepted
divergences 13 → 17. Every other engine: +254 verdict improvements, 0
regressions, 0 `dotEqual` flips (journal rows 1–24). The only unaccepted
non-conformant class row is besepi. Follow-ons, by owner:

- ~~**Oracle re-pin (besepi).**~~ DONE by class-divergence-drive-5 (2026-09-28). `oracle/dist/plantuml-oracle.jar` → 8beta1,
  `pin.json` = 7beta11.
  - The pinned 7beta11 reproduces besepi's cache byte-for-byte, and our
    render equals 8beta1 byte-for-byte.
  - The port follows the Java source, which is past the pin.
  - Fix: repoint the symlink and `pin.json` to one jar, then recapture
    every engine's cache and re-measure.
  - Maintainer ruling: not piecemeal (cdd4 journal 6–7; cdd1 D12).
- ~~**Stale acceptances.**~~ WITHDRAWN 2026-09-27: moxobo-16 and zikabo-17
  are NOT stale. `compare.ts:374` exempts `<image>` href bytes, so the
  accepted PNG-vs-SVG payload divergence is invisible to the survey by
  design. Both entries now carry `surveyBlind`. The new ledger gate
  (`emitter.golden.test.ts`) fails on any other in-force entry the survey
  records as conformant.
- **Description protection wrappers.** `description/layout-dot-tree.ts#buildDotClusters`
  never sets `innerMarginLevels`, so there are no a/i/p0/p1 wrapper
  clusters (`ClusterDotString.java:91-116,148-155`). Real dot sizes the
  clusters wrong: repite-70 is 367×169 vs the jar's 383×177. This is
  likely a wide description residual (cdd4 journal 17).
- **Node declaration order.** `svek-dot-order.ts#firstEncounterOrder`
  declares `sh0172`/`sh0170` after the lines0 edges; the jar declares
  them first. Proven by a controlled experiment on the jar DOT: deroxu
  width 53.1in vs 70.3in. The upstream walk is not yet identified
  (journal 15).
- ~~**Census dispatch.**~~ DONE by cdd5 T1 (census renders via `renderSync`); the `assetStore` half is a src/ gap, filed under cdd5. The class-only census cannot auto-dispatch. As a
  result:
  - sokevu is survey-conformant but unpinnable;
  - luzive/sadamo differ from `renderSync` (entity-collision guard,
    forced parser).
  - Also, `render-fixture-{state,sequence,activity,json}.ts` do not
    forward `assetStore` (cdd4 T4, T13).
- **Theme summary fields kept.** `colors.text`, `colors.arrow`/`border`,
  `colors.graph.json` and the reddress MANUAL `fontFamily` have no
  root-cascade route to their consumers (`theme.ts`, `DIVERGENCES.md`;
  cdd4 T7b). Separately, `%get_all_theme()` returns `[]` although the
  sources are embedded.
- **TRACKER 18.** Reclassified as plantuml-ts work. Its class fixtures
  are conformant, but the other engines are not checked.
- ~~**Mission tooling.**~~ DONE by cdd5 T2/T4 (run-time and synthetic examples). The `plans/class-divergence-drive/tools` tests
  pin stale examples: canuti-20 is now conformant and gatula is already
  pinned. Pick new still-diverged examples.
- **Flagged for review.**
  - T7b exceeded its write-set without stopping (preprocessor, 7 engine
    parsers for `!assume`, 3 harnesses; journal 18).
  - T10's constraint-label ink duplicates `renderEdgeConstraint`
    placement.
  - The Kal-after-magnetic ordering is argued in a comment but untested.
  - `mapEdges` matches on (tail, head) only, which is latent-unsafe
    (8 invisible collisions today).
  - Stale docs: `renderer-edge-extras.ts:151`,
    `class-geo-types.ts:333-334`.
  - `with-stdlib-build-lock` has a cross-process timing test that is
    flaky under load.

## `class-divergence-drive-3` — DONE 2026-09-26 (T0–T35, T-D3, batches 0–5)

Branch `feat/class-divergence-drive-3` (merge commit). Class survey
607 / 55 / 61 → **689 / 16 / 18** over 723 fixtures; ratchet 607 → 686;
DOT parity held; zero conformant losses and zero unexplained rises at every
close (`plans/class-divergence-drive-3/decision-journal.md`, rows 1–57).
D1 floor (670) met; target 712 not. T-D3 adopted the jar-faithful 2-dp
layout read (maintainer ruling), +19 class and 6 other-engine falls, and
`absorbLayoutEpsilon` was deleted as dead code. Every open row is owned by
`plans/class-divergence-drive-4/` (briefed 2026-09-26), by id:

- **dot-engine rows (14)**: TRACKER 19/22/24/25/26 fixed in dot-engine
  1.6.1 (PR #60), consumed by cdd4 T0d; 25's consumer half is cdd4 T11;
  23 (nugecu) accepted as dot-engine known-divergence A3 → cdd4 T1.
- **Port rows**: gujigi, jakapi, lecelo → cdd4 T5 (diagnosis-first);
  sokevu (E3-9 description measurer + E3-10b `ClusterDotString#hasPort`)
  → cdd4 T6; mizupo (E3-20 `!theme` execution) → cdd4 T7a/T7b.
- **Oracle**: besepi's committed dot-cache disagrees with a fresh jar →
  cdd4 T2 (maintainer ruling: re-render).
- **Acceptances signed 2026-09-26**: luzive, sadamo (C-18), zuduxu (E3-A)
  → cdd4 T1.
- **Harness**: census renders without the sprite store (bidusa, ruliki)
  and differs from `renderSync` on popesa → cdd4 T4.
- **TRACKER 18** reclassified as plantuml-ts work (dot-engine and native
  graphviz agree on the cached DOT); its class fixtures bejusa, pecabi are
  already conformant, so it is open only for other engines.

## `class-divergence-drive-2` — DONE 2026-09-24 (T0–T20, batches 0–5)

Branch `feat/class-divergence-drive-2` (not merged; the maintainer merges
with a merge commit). Class survey 560 / 86 / 77 → **607 / 55 / 61** over
723 fixtures; ratchet 560 → 607; DOT parity held; zero conformant losses
and zero unexplained rises at every close
(`plans/class-divergence-drive-2/decision-journal.md`, rows 1–48). Exit
bar D8 met in full (conformant ≥ 600, diverged ≤ 61, every ledger row has
a `final`). Open items, by owner (`fixtures.md` `final` column points
here by these ids):

- ~~**cdd2 R-VP — vertical 1 px, probe-verified, READY (6 fixtures + lecelo).**~~ — CLOSED by class-divergence-drive-3 T7 (`38a96bcc6`); lecelo residual is cdd4 T5.
  jubobo, bejeli, gabejo, julixi, rulite, xosiza (+ lecelo 7→5). All
  members hidden → body is `TextBlockUtils.empty(0,0)`
  (`BodierLikeClassOrObject.java:249-250`) and reserves nothing; header
  blocks stop short (`HeaderLayout.java:98-109`), so the jar's lowest ink
  is the rect's `y+h-1`; ours is `y+h` (`class-ink-shapes.ts#addRectInk`).
  T17's temporary probe closed all six with no rise. Fix: a
  `bodyInkHeight` on `MeasuredClassifier` (`class-layout-helpers.ts`),
  copied in `class-geo-builders.ts#inkBodyFields`, scaled in
  `class-scale-geo.ts`, consumed by `addRectInk` as
  `max(y+h-1, y+bodyInkHeight)`; `headerInkReservation`
  (`class-classifier-ink-reservation.ts`) already computes the value.
  Disproves the earlier R-4 (`absorbLayoutEpsilon`) and R-5 (dot-engine
  drift) attributions — both were a tiny excess on top of this term.
- ~~**cdd2 R-LEAF — description leaf ink, probe-verified (2).**~~ — CLOSED by class-divergence-drive-3 T8 (`0588418c3`). cacoma,
  daxeno. `tryMeasureDescriptionLeaf`
  (`class-layout-generic-classifier.ts:73-105`) sets no `symbolInk`, so a
  `component`/`<<Database>>` leaf gets the class-box ink rule; upstream
  `USymbolComponent2` walks one `URectangle`. Needs an exported
  `measureEntityLeafInk` in `core/svek/image/leaf-sizing-entity.ts` using
  the element's own options (the probe without them moved gujigi +2).
  daxeno's last diff (styled namespace title `text/@y` Δ0.889) is
  undiagnosed.
- ~~**cdd2 S-1** sugifi, sumule~~ — CLOSED by class-divergence-drive-3 T9 (`6b0046916`). — upstream `AbstractEntityDiagram#packSomePackage`
  (`:85-106`, gated `ClassDiagram.java:84-85`) marks a single-child group
  `packed` AFTER uids are minted (`Entity.java:717-741`,
  `ClusterDotString.java:76-82`); we collapse at resolve time
  (`class-namespace-resolve.ts:418`). Needs `class-dot-clusters.ts` +
  `ast.ts` `Namespace.packed`.
- ~~**cdd2 S-1b** xumofu~~ — CLOSED by class-divergence-drive-3 T9 (`6b0046916`). — `CommandLinkClass.java:320-333` resolves both
  endpoints' quark chains before creating either leaf; we resolve+create
  per endpoint. Restructure `class-ensure-classifier.ts` +
  `class-command-relationships.ts`.
- ~~**cdd2 S-11** rakuci~~ — CLOSED by class-divergence-drive-3 T10 (`ad2c69e7d`). — descriptive-container `[[url]]` never calls
  `setNamespaceUrl` (`class-command-containers.ts`).
- ~~**cdd2 S-12** rojoxi~~ — CLOSED by class-divergence-drive-3 T9 (`6b0046916`). — `collapseEmptyNamespace` drops `ns.color`;
  `renderEmptyPackageLeaf` has no colour (`class-namespace.ts`,
  `renderer.ts`).
- ~~**cdd2 S-4t** xoxuni, nuvake~~ — CLOSED by class-divergence-drive-3 T10 (`ad2c69e7d`). — the `;text:COLOR` half of a link's
  trailing colour needs a `Relationship` field
  (`class-relationship-ast.ts`, `class-relationship-parser.ts:241-247`).
- ~~**cdd2 S-6** guxode~~ — CLOSED by class-divergence-drive-3 T10 (`ad2c69e7d`); the Δ0.014 closed by T-D3 (`9a4503a2a`). — `class-namespace-folder-outline.ts#renderFolderPolygon`
  (strictuml sharp-corner folder) emits `stroke` via `shortenColor` with
  no colour resolution (the handler-arg swap S.md proposed is a no-op);
  plus an undiagnosed Δ0.014 on g[14].
- ~~**cdd2 Q-4 / Q-5** camuna, nafiki~~ — CLOSED by class-divergence-drive-3 T11 (`d83b2fb7d`); the issue-19 edges are cdd4 T0d (dot-engine 1.6.1). — generic-tag `<style>` colours need a
  `Theme.colors.graph` field (`theme-graph-colors-a.ts`; jar verified with
  four authored probes, `plantuml.skin:211-213`); cardinality font size is
  the hard-coded `CARDINALITY_FONT_SIZE` (`renderer-edge-extras.ts:222`)
  and FontStyle has no field (`theme.ts`). Both rows also carry
  dot-engine issue 19 edges.
- ~~**cdd2 T19c residual** lipazi, nuvake, lozego~~ — CLOSED by class-divergence-drive-3 T10 (`ad2c69e7d`), T13r (`c6681aa67`), T26 (`ff41da9c4`). — `class-ink-box.ts#buildInkBox`
  never walks `EdgeGeo.noteBox` (canvas shortfall); lozego's gradient stop
  is not shortened to 3 hex digits (`SvgGraphics.java:545-554`,
  `core/paint.ts`).
- ~~**cdd2 sijisi**~~ — CLOSED by class-divergence-drive-3 T12 (`e5690a4c5`). — `rectangle` leaf has no USymbol icon
  (`core/usymbol-shapes.ts:219-231`); title-centring half closed by T19b.
- ~~**Layout-precision policy** (gatula, ririlu)~~ — CLOSED by class-divergence-drive-3 T-D3 (`9a4503a2a`, maintainer ruling to adopt the 2-dp read); ririlu's issue-19 edges are cdd4 T0d.: the jar reads node
  positions from graphviz's 2-dp `-Tsvg` text (`DotStringFactory.java:388-396`;
  gatula 155.42 vs our exact 155.425), and `LineOfSegments.java:89-111`
  runs out of passes on ~1e-14 float dust from full-precision coords
  (ririlu). Only fix is 2-dp quantisation, which `layout-epsilon.ts` and
  D6 reject; needs a maintainer ruling, not a fix task.
- ~~**dot-engine issue 19**~~ — fixed in dot-engine 1.6.1 (PR #60); consumed by cdd4 T0d. (flat `minlen=0` edge ignores the HTML-table
  port, `docs/graphviz-issues/19-...`): coxose, ririlu, camuna, nafiki,
  rifuzu, mucoti, sefazi.
- ~~**Stretch pairs not attempted**~~ — all attempted in class-divergence-drive-3: ponono/sumocu T26 (`ff41da9c4`), pejone/xonamo, vudepo/lejoga, puvono/sekame T14 (`5f4f67906`) + T-D3, givofi/popesa T27 (`bad4ba5db`) + T31 (`d84e8cead`), bidusa/ruliki T23 (`28b560c59`); givoli/tekena/nadepi fixed in dot-engine 1.6.1 (cdd4 T0d); census pins for bidusa/ruliki/popesa are cdd4 T4. (batch-5 read-only pass, journal row
  40): ponono/sumocu (text wrap), pejone/xonamo (title vs entity, 220 S),
  puvono/sekame (edge routing, width +161), vudepo/lejoga (entity order),
  givofi/popesa (gradient order + def-id seed — popesa is the existing
  "Seed input for def ids" item), givoli/tekena/nadepi (one edge Δ10),
  bidusa/ruliki (member-row sprite sizing, core sprite code).
- **Stale engine pins.** Every committed `parity-<engine>.json` except
  class was stale at this mission's start: re-surveying at `18a8e0c5`
  already moved activity 1, c4 2, component 3, object 9, sequence 1, state
  3, unknown 97 (incl. conformant losses gemepu, kupofu, ridofi and a
  jititi dotEqual flip), usecase 5 (journal row 25). A refresh mission
  should re-pin them and diagnose the unknown-bucket losses.
- **Flagged for review** (accepted, journaled): T12's 14-line edit to
  `renderer-arrowhead-ink.ts` outside its write-set (row 30); T19a's
  `clusterEndId` reconstructs the note connector's cluster end from
  geometry rather than giving it a structural per-end identity (row 43);
  T19b splices the pre-built cluster header via a comment-marker swap
  (row 44); T15's non-C size-12 glyphs are keyed by size only, not the
  bold/family variant (row 36); T19c's additive edits to
  `class-geo-edge-extras.ts`/`class-scale-geo-edge.ts` (row 46).

## `class-divergence-drive` — DONE 2026-09-23 (T0–T38, batches 0–10)

Branch `feat/class-divergence-drive` (not merged; T38 reports, the
maintainer merges). Class survey 412 / 50 / 261 → 560 / 86 / 77 over 723
fixtures (`docs/parity-report.md`), ratchet 314 → 560, DOT parity
711/712 held at every close, zero conformant losses and zero unexplained
rises at every re-pin (`plans/class-divergence-drive/decision-journal.md`,
rows 1–240). Exit bar clause 1 (diverged = 0 minus the 7 ELK
slugs) NOT met — closed as met-with-named-exceptions: every remaining
`diverged` and `structural-match` row names its mechanism in
`plans/class-divergence-drive/fixtures.md`. Open items, by owner:

- **Oracle pin (D12).** `oracle/dist/plantuml-oracle.jar` symlinks to
  `~/git/plantuml/build/libs/plantuml-1.2026.8beta1.jar` while
  `oracle/pin.json` still names 1.2026.7beta11 / seam `de1f986f`; the fork
  is at `7726a27b`. T35 rebuilt that jar (stop 9, journal row 232) from the
  pristine `dot-output` tree; no cached oracle changed. Repoint the symlink
  and re-pin `pin.json` in one maintainer step, then re-run
  `scripts/oracle-render.sh` on one fixture per type to confirm byte parity
  with the cache.
- **dot-engine** — issue 20 (`taillabel`/`headlabel` reserve no canvas:
  focaci 0+95), issue 21 (same-rank node order mirrored on byte-identical
  DOT: boseba 1+681, majuva 1+114), plus kupetu Δ0.011 / konomi Δ0.315
  (solver precision, N25/N62). `docs/graphviz-issues/TRACKER.md`.
- **Seed input for def ids** — `UmlSource#seed()` hashes the PREPROCESSED
  lines (`UmlSource.java:222-234`, `PSystemBuilder.java:232-240`); the port
  hashes the raw ones, so a source with `!define` mints a different uid
  (popesa 7+2). Needs a post-substitution, pre-extraction line list kept by
  `core/BlockUmlBuilder.ts`; `description/index.ts:38-47` has the same gap.
- **`scale max N width|height` / `scale N width`** — cagace 3+37, nadaba
  12+178, kujiji 49+824: `k = target / unscaledDimension` and our unscaled
  canvas is ~1 px off the jar's (nadaba 70 vs ~69.0). Not the T35 margin
  term (refuted, row 232); a class-layout diagnosis item.
- **Nested `{{ }}`** — bixogo/roxosu 1+4 embed `{{salt}}` and this port has
  no salt engine (the nested render is an error page); gadufu 0+4 is the
  nested ACTIVITY diagram's own Cyrillic text sizing (121×96 vs 133×107).
- **Class renderer residuals** — medosa (crow's-foot `side` is always null:
  the `SvekEdge.ts` adapter never receives node geometry; every
  `ExtremityFactory` call site), ~~dorafa 0+36~~ — CLOSED by class-divergence-drive-2 T11 (`9763b042a`); (was: `sameClassWidth` is a global max unknown at measure time; the header badge/name `indent` from `computeHeaderSlack` is cached in `preMeasureClassifiers` before `applySameClassWidthFloor` — the jar lays the header out at draw time from the FINAL width, `EntityImageClass.java:182,238`; fix shapes in the B10FU filing), pijiju 0+19 (the `Neighborhood` triangle/stub contact points, sub-1.5 px — the protected inset itself is exact now), pixexi 0+58 (a +5.389 canvas shift with zero edges — NOT the label-margin term, disproved by measurement), lozego/mizupo (no
  `<linearGradient>` emitted at all — lozego's gradient is now emitted, cdd2 T19c `bc7f7e55c`; residual under cdd2), sijisi (`allow_mixing` nested
  `rectangle` clusters, ENT3/GEO1), cukaze 0+109 (whole-document 0.87 px
  shift, untraced), luzive 11+21 and sadamo 11+19 (error-page `textLength`,
  `[From string…]`, version identity — DIVERGENCES.md), filoxo 16 / rakopi
  10 / givofi 10+2 (T19's `<style> visibilityIcon {}` cascade + shadow
  filter shape), xadado 1+344 (note-region residual; its structural childCount closed by cdd2 T7b `ccbbaca05`), ~~gatula/jixamu/xosiza
  (~0.005 px position rounding tipping `ensureVisible`)~~ — REFUTED by cdd2: jixamu CLOSED (T17 `99fa55ff8`), xosiza is cdd2 R-VP, gatula is the layout-precision policy item; ~~jubobo (a third,
  unexamined ink term)~~ — cdd2 R-VP, `RemoveRestoreDirective` lacks `scopeNsId`
  (upstream's `removeOrRestore` calls `fixWhat`; no corpus fixture).
- **Shared seams left for other engines** — `sequence-creole.ts`'s own
  text emitter bypasses the klimt decorations (migodo, ravire); `<back:a|b>`
  gradient backgrounds skipped in the klimt text driver (no corpus reach);
  the multi-block Welcome/error page's background rect lacks
  `stroke-width:1`; non-class `mainframe` fixtures lack the pre-chrome ink
  correction (DIVERGENCES.md); activity's own `mode dark` defaults
  (diamond fill/border, text tier — T33 filing above); json/yaml/hcl
  correctly ignore `skinparam dpi` (jar-verified, row 182), not a gap.
- **Tooling** — the survey now supplies the fixture include store
  (32a284d2): every other type's next survey will move its
  `!include <bundle/…>` fixtures toward the jar — expect and journal them.
- **Diagnosis coverage** — every A2b code (E1–E14) has batch coverage;
  E11 (`groupInheritance`) is tracked under `fixtures.md`'s `LNK7` token
  (batches 3/5), not `ENT11`. A5's port-row premise (T36) and M7's canvas
  rule (T35), and A6 §5a's dispatch bug (T32), were disproved by
  measurement and are recorded as negative results.

## `class-divergence-drive` T37 follow-ons — filed 2026-09-23, item 3 DONE (B10FU, same day)

Three items from T37 (batch 10, M8 marker offset + eight singletons)
named a mechanism but the fix needs a file outside T37's write-set:

1. **`dorafa-63-soba922`** (`skinparam sameClassWidth true`, A5
   Unclassified) — STILL OPEN, mechanism refined by B10FU (see below,
   supersedes this item's own original wording). The WIDTH floor itself
   is already correctly ported and wired (`class-dot-width-floors.ts
   #applySameClassWidthFloor`, called from `class-dot-graph.ts:402`;
   `theme.sameClassWidth` is fully plumbed end to end,
   `skinparam-key-handlers-table-a.ts:236-243` ->
   `skinparam-theme-builder.ts:54`) — both rects render at the SAME
   floored width (116.875, byte-identical to the jar). The remaining
   0+36 diff is the header BADGE (kind-icon ellipse + glyph path) +
   name-row `indent`, both derived from `h1`/`h2`
   (`class-badge.ts#computeHeaderSlack`), computed in
   `class-layout-generic-classifier.ts#computeClassifierGeoPipeline:
   227-239` DURING `preMeasureClassifiers` — BEFORE
   `applySameClassWidthFloor` ever runs (a CROSS-classifier pass that
   can only run after every classifier's own measurement completes, so
   it structurally CANNOT be folded in at the SAME point
   `minClassWidth` is, `computeClassifierGeoPipeline`'s own line 234 —
   `minClassWidth` is a static per-classifier constant, `sameClassWidth`
   a global max over every classifier). Jar computes header layout
   FRESH at draw time from the FINAL (floored) width
   (`EntityImageClass.java:182,238`), never cached from measure time.
   A correct fix needs EITHER restructuring the pipeline so
   `computeHeaderRowsGeo` (`class-layout-header-geo.ts`, already
   exported/reusable) runs AFTER the floor for every classifier, OR
   storing `headerNameGeo`/`stereoGeo`/`fonts`/`guillemet`/`badgeRadius`/
   `stereoFont` on `MeasuredClassifier` (`class-layout-helpers.ts`,
   currently stores none of it) so the floored classifiers' header rows
   can be re-derived after the fact. Touches `class-layout-generic-
   classifier.ts`, `class-layout-header-geo.ts`, `class-dot-graph.ts`
   and `class-layout-helpers.ts` — not narrow (B10FU's own diagnosis
   pass, `decision-journal.md` row 236).
2. **`medosa-71-ligu412`** (two crow's-foot `<line>`s at different
   `y2` when jar equalises them) — `ExtremityCrowfoot.ts`'s own doc
   comment already names this: `side` (`WEST`/`EAST`/`NORTH`/`SOUTH`,
   which axis-clamps the wing endpoints) is ALWAYS `null` in this port
   because "`SvekEdge.ts`'s adapter interface does not receive node
   rectangle geometry at draw time." Two crow-feet converging on the
   SAME node (`foo1 --{ foo2`, `foo0 --{ foo2`) get axis-clamped to the
   SAME Y in jar (both resolve `side=NORTH` against `foo2`'s box) but
   free-rotated (and therefore different) in this port. Fix needs
   threading node-rectangle geometry through the `SvekEdge.ts` adapter
   to every `ExtremityFactory.createUDrawable` call site — a
   multi-file, architecture-level plumbing change, not a narrow fix.
3. **`pijiju-95-xexi872`** — **DONE by B10FU** (`decision-journal.md`
   row 235, `.agent-notes/cdd-B10FU.md`): `ClassifierGeo.protectedBorder`
   (new field) + `protectedInnerBox()` (moved to `class-dot-graph.ts`),
   consumed by `renderer-classifier-box.ts#renderClassifierBox` and
   `class-ink-box.ts#addClassifierInk`. 0+183 -> 0+19; the box/header/
   rows/dividers are byte-exact. The REMAINING 19-diff residual is a
   DIFFERENT, smaller, still-open mechanism: the `Neighborhood`
   triangle/stub decoration's own contact-point precision
   (`renderer-group.ts#renderGroupInheritanceNeighborhood`, sub-0.02px
   to 1.5px) — not chased, likely an edge-spline/contact-point
   precision gap similar in class to `kupetu-36-kive480` below but not
   independently confirmed as the same family.

Two items are RULED OUT as defects, not filed (same class as the
retired `bipudo-23` precedent — `oracle/accepted-divergences.json`):

- **`kupetu-36-kive480`** (Δ0.011 on one bezier `@d` point) —
  `dot-sync-report.ts --slug kupetu-36-kive480 class` confirms
  `structurallyEqual: true`; the SAME tiny (<0.02px) drift recurs
  across the WHOLE spline for BOTH extension edges in the fixture, the
  jar-vs-ours signature of dot-engine-vs-real-graphviz spline solver
  precision (bipudo-23's own retired finding), not a formula bug in
  this port.
- **`konomi-00-gico141`** (Δ0.315 on one edge-cardinality `text/@y`,
  `AfSession "1" --> "0..*" MediaComponent` in a 20-node diagram) —
  MEDIUM confidence: not exhaustively proven, but the magnitude and
  the fact it is the ONLY residual among many structurally-identical
  cardinality labels in the same large diagram is most consistent with
  the already-documented "gvts-genuine" N25/N62 dot-engine label-
  placement residual (`class-edge-label-anchor.ts`'s own repeated
  citation) rather than a `manageCollision`/`portLabelAnchor` formula
  defect — not independently re-derived from the Java in this pass.

**`pixexi-81-sete111`** (`skinparam package { BorderThickness 4;
FontSize 40 }`) — PARTIALLY fixed by T37 (see the decision journal):
`class-namespace-shape.ts#getTitleBaselineOffset` used the diagram-wide
`theme.fontSize` instead of `titleFont(theme).size` for its own
ascent term, while measuring descent at the correct (package-override)
font — a 31.389px local text-position bug, now fixed. The REMAINING
residual (a uniform +5.389 Y-shift of the ENTIRE cluster + a 5px
taller canvas — box/header geometry is otherwise byte-identical) is
STILL UNDIAGNOSED. The spec's original "BorderThickness stroke-inset"
framing is NOT confirmed by measurement (the DOT emission carries no
`penwidth`/thickness attribute at all, and box/header sizing already
matches byte-for-byte). B10FU (2026-09-23, `decision-journal.md` row
237) tested and DISPROVED a second hypothesis — that this is the SAME
missing multi-line edge-label margin ink `addMultiLineLabelMarginInk`
now models (`dofima`/`jireze`/`sicile`/`lapoma`, all fixed by that
change): `pixexi`'s own render-diff is BYTE-IDENTICAL before and after
that fix (0+58 both times) because it carries zero edges/relationships
at all. The next task should re-diagnose from scratch: two hypotheses
are now ruled out (BorderThickness stroke-inset, edge-label margin
ink); the mechanism is almost certainly in the NAMESPACE/cluster ink
walk (`class-ink-box.ts#addNamespaceInk`) or the package folder-tab's
own canvas-margin contribution, neither yet instrumented for this
fixture specifically.

---

## `class-divergence-drive` T31 follow-ons — filed 2026-09-23, DONE round 2 (same day)

Both narrowly-scoped gaps surfaced by T31 round 1 (`hide`/`show` by
name, A2b E5) were closed in T31 round 2, once the coordinator extended
the write-set (T34, which would otherwise own these files, had not yet
started). Full mechanism and before/after numbers: `.agent-notes/
cdd-T31.md`'s "Round 2" section, decision-journal rows 210-211.

1. **Namespace-cluster hidden suppression** — DONE. `NamespaceGeo.hidden`
   (`class-geo-builders.ts#buildNamespaceGeos`, threaded from the same
   `computeHiddenIds` set) + a `renderer.ts` skip, porting `Cluster
   #drawU`'s early return (svek/Cluster.java:298-300). A SECOND
   mechanism was also needed to reach exact parity: `LimitFinder#apply`
   (klimt/drawing/LimitFinder.java:78-83) does not special-case
   `UHidden` — a hidden CLASSIFIER's ink still accumulates, only a
   hidden NAMESPACE's cluster-decoration ink is truly zero (`Cluster
   #drawU`'s early return skips its `draw()` calls entirely). Filtering
   both classifiers AND namespaces out of the ink walk overshot; only
   namespaces was correct. senece-96-fomu913: 1+45 -> 0+0 exact.

2. **`Namespace.tags` population** — DONE. `class-command-containers.ts`'s
   `package` regex's TAGS1/TAGS2 runs made capturing (renumbering every
   subsequent match index in the rule), joined and passed through a new
   `setNamespaceTags` (`class-container.ts`) reusing the existing
   `parseTagTokens` a classifier's own `$tag` already uses (cites
   `CommandPackage.java:198` -> `Entity#addStereotag`,
   `CommandCreateClassMultilines.java:321-329`). Round 1's fold+cascade
   logic needed no changes. verufu-58-jile750: 1+86 -> 0+0 exact.

---

## `class-divergence-drive` T34 follow-ons — filed 2026-09-23

Two named, out-of-scope residuals surfaced by T34 (E14: `newpage`,
`mainframe`, `topurl`, `<>` diamond). Full mechanism and before/after
numbers: `.agent-notes/cdd-T34.md`, decision-journal rows 202-206.

1. **`DIVERGENCES.md`'s "mainframe — parsed, not yet rendered" entry
   (lines 169-294) is now stale for class.** T34 ported `BigFrame`
   (`core/klimt/shape/big-frame.ts`) and wired it into `chrome.ts
   #addMainframe`, closing G0b's T9 escape hatch for the class engine
   specifically — `jakaja-15-faze022` is now exact (0+0). The entry's
   OWN "for every OTHER (non-description) engine, T9's original blocker
   still holds unchanged" paragraph is only PARTLY true post-T34: class
   is exact because it already carries an ink-corrected `preChromeWidth`/
   `preChromeHeight` (G2 N46) `BigFrame`'s `ww`/`hh` formula consumes;
   sequence/unknown-bucket fixtures moved toward the jar (childCount now
   matches, residual numeric deltas shrank from 35-52px stray offsets to
   1-8px) but are NOT byte-exact, for the exact reason the entry already
   predicts (no ink-extent field, only a declared width/height). Needs a
   rewrite distinguishing class (closed) from every other flat-fragment
   engine (still open, now partially closed) — a documentation task, not
   a code one; left unedited by T34 (a full rewrite, outside its
   write-set).
2. **cukaze-78-zija070's residual 109 numeric diffs** (a uniform
   ~0.87px offset on every coordinate in the WHOLE document, height off
   by 11px) — confirmed PRE-EXISTING via stash/pop against T34's own
   diamond-render fix (byte-identical before and after), so it is not a
   diamond-specific defect. The offset's uniformity (every element, not
   just the diamond) points at a whole-document ink-shift/margin
   constant (`layout-ink-extent.ts#computeClassInkShift`-family), not a
   render-shape bug — unNAMED beyond that; no Java citation traced yet.
   Candidate for a `class-render-scale-literals`-adjacent mission (cites
   `cdd-T29`'s own filed remainder, journal row 175) once someone reads
   `computeClassInkShift`'s exact minX/minY derivation against a second
   `<>`-diamond fixture to isolate which element's ink the shift is
   keying off.

---

## `unknown-bucket-routing-repair` — DONE 2026-09-21 (T0-T14, batches 0-2)

Branch `feat/unknown-bucket-routing-repair`, T14 landed at `4b6949ee`
(`plans/unknown-bucket-routing-repair/decision-journal.md`). Pinned all
825 `unknown`-bucket fixtures from the parked jar capture, retiring the
accounting bucket's not-yet-pinned state: routing 3468/943/73 ->
4157/1053/99 over 5309 (unknown: 689 agree, 110 known-misroute, 26 jar
error); refusal 198 -> 269 erroring, 137 -> 198 gaps (unknown: 61
known-gap, 26 jar errors, 738 render). Survey for `unknown`: 59
conformant / 61 structural / 702 diverged (`docs/parity-report.md`
Matrix).

Of the 157 diagnosed disagreements batch 0's gate first counted, batch
2 fixed 115 (class 66, activity 34, sequence 9, description 6) and
pinned 42 named cohorts (no nwdiag/bpm/git/flow/timing/help engine, the
files' root attribute, 12 jar error pages past the gates' 4096-byte
head window, 22 unported utility/easter-egg factories, timing/help
`@startuml` sources, description archimate/map/embedded gaps, the one
true legacy `(*) -->` fixture, a class link fallback, a Tim function
gap, a preprocessor-only source, and `kubuju`). The same batch retired
43 activity and 1 sequence pins on the EXISTING tree ([FIXED]).

**Premise disproved (T2):** none of the 25 `activity-legacy1-example-*`
fixtures use the legacy `(*) -->` syntax — they are activity3
constructs with port gaps; the one true legacy-arrow fixture is
`bitabu-34-lota947`. **Follow-ons filed for T15**, added to §5 below:
`activity-emphasize-arrow-atomic-anchor`, the four sequence/timing gaps
T9 unmasked, widening the gates' 4096-byte head window, and T10's
documented activity rendering divergences.

---

## `parity-dashboard-refresh` — DONE 2026-09-20, 8 of 8

Branch `feat/parity-dashboard-refresh`, regenerated at `9f095acc`.
Replaced the July-stale, five-row per-type status tables with one
generated dashboard, `docs/parity-report.md`
(`scripts/parity-dashboard.ts`, `npm run parity:dashboard`), composed
from committed JSON only — no renderer, no jar invoked, sub-second
regeneration — plus a drift test
(`tests/unit/scripts/parity-dashboard.test.ts`) that fails whenever
the committed report no longer matches the JSON on disk. **D9
(locked): every re-pin commit must regenerate the report; the drift
test turns "stale dashboard" into a CI failure instead of a silent
fact** (`plans/parity-dashboard-refresh/decisions.md`).

**Five families that had never been jar-captured now have an oracle**
(oracle-cache counts, `docs/parity-report.md` Matrix): board 4, chart
29, chronology 1, files 1, packet 6. Routing and refusal baselines
were re-pinned additively for all five — none is a svek/DOT type, so
none gets a DOT-parity row (`n/a (no DOT stage (non-svek))`). Their
engines stamp no root `data-diagram-type`, so routing agrees 0/4,
0/29, 0/1, 0/6 (40 `known-misroute` pins on one cited mechanism).
**Chronology's only oracle is the pinned jar's own "Diagram not
supported by this release" page** — `PSystemBuilder.java:184` has the
chronology factory commented out — so its routing/refusal 1/1 is
NONE == NONE against a placeholder and its survey verdict (`diverged`)
is not a fidelity number.

**Headline per-type numbers** (corpus / oracle / ratchet pins /
routing agree / refusal ok — `docs/parity-report.md` Matrix, measured
2026-09-20T18:50:23.645Z): class 768/723/314/720:723/723:723 ·
component 384/266/32/266:266/266:266 · object 84/80/34/80:80/80:80 ·
state 278/273/60/269:273/273:273 · usecase 351/94/19/94:94/94:94 ·
sequence 1271/1141/0/1124:1141/1132:1141 · activity
771/373/0/268:373/373:373 · dot 62/5/5/5:5/5:5 · hcl 12/3/1/3:3/3:3 ·
json 49/50/10/50:50/50:50 · yaml 40/39/6/39:39/39:39 · board
4/4/—/0:4/4:4 · chart 29/29/—/0:29/29:29 · chronology 1/1/—/1:1/1:1 ·
files 1/1/—/0:1/1:1 · packet 6/6/—/0:6/6:6. Description-engine ratchet
total (component + usecase): **51** (32 + 19) — corrects
`docs/svg-conformance.md`'s stale "5 fixtures ratcheted".

README's five-row "Supported Diagram Types" table (a second,
independently-stale status surface) is retired in favour of a pointer
to `docs/parity-report.md`; the docs site mirrors the same file at
plantuml.knowvah.com/parity.

---
## `activity-oracle-harness` — DONE 2026-09-02, 8 of 8 (T0b added mid-mission)

Branch `feat/activity-oracle-harness`, 14 commits, all four gates green at
head. Activity was the **last engine still on the bare-`svgRoot` fallback**;
it now routes through `core/klimt/document-shell.ts` like class, state,
description, json and sequence. Full scored bar, retired premises and the
three flagged decisions in
`plans/activity-oracle-harness/README.md#close-out--2026-09-02`.

**Headline: Σ`weightedScore` over the 268 numerically-comparable fixtures
154722 → 108447, −29.9%. 268 fell, 0 rose, 0 held.** `diffCount` rose on 57
and fell on 211 — the D2 short-circuit artefact, predicted in advance.
Population 373 dispatcher-typed activity fixtures = **268 `baseline` + 82
`error` + 23 `jar-error`**. Routing re-pinned 3133/367/31 → **3401/99/31**
with non-activity **exactly** unchanged at 3133/17/8. Suite 682 files /
18198 tests, 70 s (load-confounded, see the brief).

**Three of the brief's own premises were measured false and retired** — the
uniform 12-diff floor (T2), "+2 extra `g` children on every fixture" (T4),
and the `g[1][childCount]` exit clause (D13). **T6 refused an orchestrator
instruction to re-pin all 350 misroutes and was right**: only 268 flip, the
other 82 misroute for a different mechanism. Read those rows before sizing
any of the follow-ons below; they are why the numbers here are the measured
ones and not the planned ones.

**Follow-ons, ordered by measured weight** (all from
`oracle/goldens/svg-activity/diff-census.json`, measured at `0cf15e23`):

1. **`activity-child-count-deficit` — 91.6% of ALL remaining weight.**
   `svg/g[][childCount]` carries **99321 of 108447** across **209 fixtures**.
   Direction post-T5: **190 fewer / 59 equal / 19 more**. This is **missing
   ink, not chrome** — our root group draws fewer children than the jar's,
   i.e. unported activity content. The delta histogram has a long negative
   tail (`-200`×1, `-81`×1, `-59`×1, … `-2`×20). A childCount mismatch
   short-circuits the whole subtree (`compare.ts:398-404` charges
   `sumUnits(actual) + sumUnits(expected)`), so closing this is worth more
   than **every other path family combined** — the next four together are
   under 4.2%. Highest-leverage activity work available; size it against
   `src/diagrams/activity/renderer.ts` and the ftile/gtile system before
   starting.

2. **`activity-parser-gaps` — the 82 `status:"error"` fixtures (D8).** Our
   parser emits a Syntax Error SVG where the jar renders; verified on a
   10-fixture sample, the jar rendered 9. **They are set-identical to the 82
   activity `known-misroute` entries in
   `oracle/goldens/svg-conformance/routing-baseline.json`** (proved by set
   equality at close-out, not by matching counts) — so fixing them closes
   the routing gate and the diff-baseline gate at once, and each fixture
   that stops erroring converts from `error` to a real number. They still
   route `ACTIVITY → NONE` after T5 for a *different* mechanism than the 268
   that T5 fixed: our parser refuses the source, so `renderSync` returns a
   `PSystemError` page carrying no root attribute at all, and the document
   shell cannot reach a document the activity renderer never draws. **The
   largest tracked queue in the activity engine by fixture count.**

3. **`activity-geometry-residual` — real layout divergence, both ways.**
   `svg/@width` 268 records, `svg/@height` 259, `svg/@viewBox[]` 527 (the
   same measurement reported twice — viewBox[2]/[3] are byte-identical to
   width/height on our side across all 268, verified). Direction: **width
   195 wider / 73 narrower**; **height 105 taller / 154 shorter / 9 equal**.
   **No constant margin explains it** — `numalo-91-pole243` is 52 wide
   against the jar's 64, `darote-51-kuta407` is 144 against 129. Only ~1%
   of residual weight, so it ranks *below* the child-count deficit despite
   touching every fixture; much of it is likely downstream of (1). Do not
   start here.

4. **Three single-fixture families, each with the mechanism already stated:**
   - **`levuma-67-cego489` — theme resolution.** `skinparam mode dark`
     resolves `theme.colors.background` to `#FFFFFF` here where the jar
     resolves `#1B1B1B`, so the root `style` carries the wrong colour and
     the background rect the jar paints under its own guard
     (`SvgGraphics.java:186-192`) is correctly declined on our resolved
     white. **The guard is faithful; its INPUT is wrong.** Exactly ONE
     fixture corpus-wide carries `skinparam mode dark`. *Correction worth
     not re-deriving:* `velodu-59-sada437` was named as a second instance
     and is **not** one — its golden is the jar's own `PSystemError` page,
     pinned `jar-error`, contributing no number; its black ground is the
     error page's, not a theme.
   - **`setecu-78-cuko533` — unported `skinparam preserveAspectRatio`.** The
     source sets `xMinYMid slice`; the jar emits it verbatim on the root, we
     emit the hardcoded default `none`. Not a missing attribute — the shell
     emits all 7 root attributes on all 268 fixtures — an unported skinparam
     surfacing as a root-attribute *value* diff.
   - **`dakesa-98-mano758` — gradient fill in `defs`.** The inverse of the
     pre-mission `defs` diff: **ours is empty (0), the jar's holds 1**. The
     jar expands `skinparam activity { BackgroundColor red-green }` into a
     `<linearGradient>` child of `defs`; we resolve no gradient.

**No `docs/graphviz-issues/` filing is owed, and no DOT-parity row exists.**
Verified 0 `svek-*.dot` across all 373 cached activity fixtures; upstream
`activitydiagram3` never uses dot (D9). `docs/parity-report.md` is
byte-identical to `main` and activity's row stays `not yet measured` —
`EXPECTED_TAG` (`scripts/dot-sync-report.ts:68-74`) has no `activity` key,
so `markdownRowForType` cannot produce a count for it whatever the cache
holds. **Do not add an activity DOT gate.**

---

## `activity-style-defaults` — **EXECUTED and CLOSED 2026-09-08**

Close-out in `plans/activity-style-defaults/README.md`. All 8 tasks landed
on `feat/activity-style-defaults`. **Aggregate `weightedScore` 61677 →
52565 (−14.77%)** over the 268 comparable fixtures;
`svg/g[]/text[]/@font-size` 1316 → 291 (−77.9%) and
`svg/g[]/line[]/@stroke-width` 2319 → 143 (−93.8%). The font-size histogram
went from a flat `{14: 1577}` to `{12: 1008, 11: 258, 13: 146, 18: 140,
14: 15}` against the jar's `{12: 996, 11: 614, 18: 135, 13: 102, 14: 16}`.
Fourteen fixtures ROSE, each adopted with a stated mechanism (a corrected
box height exposing `LAYOUT_MARGIN`, and positional element pairing on
fixtures whose draw order already diverges) — none is a wrong value.

**Two premises the execution measured FALSE**, both worth carrying forward:
T3's write-set (`activity-layout-helpers.ts` and the ~2049-LOC
`layout.old.ts` cluster) is **not on the render path** — applying the brief
verbatim moved the score 61677 → 61677, 0 of 268 fixtures; the live sizer
is `src/diagrams/activity/tiles/`. And the brief's SName for the
repeat/while condition was `activity` where upstream says `diamond`.

`svg/g[][childCount]` is now **47.4%** of the residual (24911 of 52565) —
up as a SHARE because everything else fell. Structural, not stylistic.

Original briefing entry follows, unedited per this file's
amend-don't-rewrite convention:

## `activity-style-defaults` — BRIEFED 2026-09-08, **NOT executed**

Brief at `plans/activity-style-defaults/README.md`, 8 tasks over 5 batches,
branch `feat/activity-style-defaults` (brief commit `8d7ccdfc`; no source
changed). Baseline `5bd96186`, all four gates green: 687 test files / 18277
tests, coverage 95.78/91.12/96.96/96.79.

**It supersedes the framing of the two activity follow-ons above.** The
`activity-oracle-harness` list was written before `activity-element-
granularity` landed, and two of its lines are now stale: item 1's
`svg/g[][childCount]` is **39.87% of a 61677 residual**, not 91.6% of
108447, and `activity-element-granularity`'s own [D5] handed font size
forward as a separate mission rather than folding it in. Per this file's
amend-don't-rewrite convention those lines are left as written.

**The defect, measured 2026-09-08 on a clean tree.** The activity engine
resolves every font size, stroke width and corner radius from the
diagram-wide root default. Nothing under `src/diagrams/activity/` calls
`resolveElementFontSize`/`resolveElementLineThickness`
(`src/core/theme-element-resolve.ts`) — the seam
`src/diagrams/description/layout.ts:21,362` already consumes. Font-size
census over a 200-fixture window: jar goldens 1195x`12` · 461x`11` ·
80x`18` · 62x`13` · 45x`14`; ours **952x`14`** and essentially nothing
else. Upstream's per-element values are `plantuml.skin:358-385`'s
`activityDiagram` block, which is present verbatim in our own ported skin
text (`skins-builtin-rose-2.ts:104-120`) and **inert** — that text applies
only under an explicit `skin rose`, while `plantuml.skin` itself is baked
into `defaultTheme` as constants (`skins-builtin.ts:16-18`) and the
activity block was never baked in.

**A second defect, same files, also in scope:** the sizer advances
multi-line text at `fontSize * 1.4` (`activity-layout-helpers.ts:44,62`,
unsourced) while the renderer advances at `1.0x` with a citation
(`activity-renderer-shapes.ts:33-42`, `StringBounderFromWidthTable.java:71`).
The sizer over-reserves 40% of the height of every multi-line action and
note. This is the class `planning/mission-guide.md` names and
`planning/sizer-renderer-parity.md` audits.

**The design constraint that shaped the brief** ([D2]): `theme.colors
.elements` is a **flat** map — `style-map-element.ts:76-85` accepts a
`<diagramType>.<sname>` selector spelling but returns the bare `sname`. So
`activityDiagram { arrow { FontSize 11 } }` cannot be seeded into
`elements.arrow` without moving description, class and state arrows.
Defaults go in an activity-local module with `plantuml.skin:NNN` citations;
the bucket carries user overrides only, which is the tier
`resolveElementFontSize`'s own "caller applies its own default" contract
reserves.

It closes or re-scopes two filed follow-ons: `activity-diamond-font-
skinparams` and `activity-edge-stroke-width`. Out of scope and unchanged:
`activity-swimlane-rendering` (font wired, visual model untouched — [D7]),
`activity-note-after-terminal`, `activity-note-width-overscan`,
`activity-nested-split-geometry`, `activity-embedded-diagram-labels`,
`activity-parser-gaps`.

---

## 1. `edge-label-box-followups` — DONE 2026-08-16 (mission-index SI24), 5 of 5

Executed the same day it was planned. Branch `feat/edge-label-box-followups`,
all four gates green at head; **merge with a merge commit** (per-task ids are
cited in its journal). Backlogs 22 → **11**, DOT EQUAL class 699 → **705**,
component 257 → **259**, usecase 89 → **92**, state/object held; zero fixtures
regressed, six improved. Full scored bar, residue table and corrections in
`plans/edge-label-box-followups/README.md#close-out-2026-08-16`.

**The brief was wrong once and under-read once, and both were caught by
reading the Java:** the quantifier strip is `CharHidder`'s creole escape
(`utils/CharHidder.java:59-90`), not `Display`'s visibility strip — same
number for `focaci`, wrong for `+`/`-`/`#` prefixes; and `hasSeveralGuideLines`
has four conditions, not two. Both recorded in the brief's `decisions.md`.

**Follow-ons it names:**

1. ~~**T4 step 3 — per-line magic-arrow SVG glyphs in class**~~ — **DONE
   2026-08-17 as `class-guide-line-glyphs` (mission-index SI25, 4 of 4).**
   Branch `feat/class-guide-line-glyphs`, merge with a merge commit.
   `gobuco`/`lapoma` draw four glyphs each (`EdgeGeo.labelLines[i].glyph`,
   D1); class main-label ink now follows `resolveArrowLabelFont(theme)` (D2),
   landing `ticuxa`'s `toto` and `camuna`'s `foo1`/`foo2` on jar's numbers.
   Full scored bar and follow-ons in
   `plans/class-guide-line-glyphs/README.md#close-out-2026-08-17`. It names
   in turn: description/state per-line glyphs; tail/head cardinality ink font
   vs the `theme.cardinalityFont*` DOT box; `class-ink-box.ts#addEdgeTextInk`'s
   constant-13 ascent; `lapoma` doc 70 vs 72; and it fixed a latent defect
   on the way (`magicArrowGlyphPoints` ink radius now `(int)(size*.80)` of the
   resolved font, `TextBlockArrow2.java:64-65` — `fix(T1)` `722c2bee`, flagged
   for review in its journal).
2. ~~**Arrow-label font COLOUR**~~ — **DONE 2026-08-17 as
   `arrow-label-font-colour` (mission-index SI26, 3 of 4 as written; clause 2
   not met literally and left so).** Branch `feat/arrow-label-font-colour`,
   merge with a merge commit. `resolveArrowLabelFont(theme).color` +
   `resolveCardinalityFontColor(theme)` (D2/D3/D5) drive class label/glyph/
   cardinality, description label and state transition ink; skinparam
   (`arrowFontColor`, `defaultFontColor`) and `<style>` (`arrow { FontColor }`,
   `arrow { cardinality { FontColor } }`) paths land in
   `colors.graph.arrowFontColor`/`theme.cardinalityFontColor`. **97 fixtures
   moved, all `<text fill>` only** — the 12 named plus `lurevi`/`banatu`/
   `golati`/`kokodo`/`koxeca` (in scope, uncensused) and **80 state fixtures
   whose transition labels went `#181818 → #000` = jar** (state was never
   byte-identical; the brief's premise was wrong). Full scored bar, moved
   table and named gaps in
   `plans/arrow-label-font-colour/README.md#close-out-2026-08-17`. It names in
   turn: per-tag arrow FontColor in three unported forms (skinparam
   `Color<<tag>> text:Red`; description `<style> arrow { .tag { FontColor } }`
   — description reads no `arrowTagCascade` at all; positional `<style>`
   blocks in description); `skin-loader.ts` expanding no `!define`
   (`reddress`); description quantifier labels never drawn; 236/266 component
   oracle SVGs of an older jar generation; `!theme` arrow FontColor
   unverified; and `fix(T1)` `756ae57c` (unresolvable colour tokens → unset,
   where the jar draws white — flagged for review).
3. **Note-on-link SVG note shape** (`svek/image/EntityImageNoteLink` draw) for
   class, state and description — D2's other mission. Description now draws
   the note *text* inside the merged box; class/state still drop it.
4. **`shared-seam-extraction`** (section 2 below) now has **four** Rose-note
   copies to collapse: `src/core/rose-note-dim.ts` (SI24 T3) +
   `state-dot-graph.ts:178`, `state-composite-edge-label.ts:49`,
   `class-note-link-box.ts:70`.
5. **Description `computeLinkDzeta`** flat-measures the main label where
   upstream eats the merged note+label block (`SvekEdge.java:1169-1171,
   1193-1194`) — inert on the corpus today (all four fixtures sit at the
   nodesep/ranksep floors); a real gap the moment one does not.
6. **`component/ruciga-77-ruja233`** fails `labelSizeOk`, is in no backlog and
   has no arrow-font override — pre-existing (verified at the pre-mission
   baseline). Shrink-only forbids adding it; diagnose it in the next
   edge-label mission.

**Still out of scope, each owned elsewhere (unchanged from SI23):** `xamule` and
`lurage` (creole `TextBlock`, Phase 4h); `xetase` (`EmbeddedDiagram`);
`nagega` (`!define`); `nuvake` (`NOTE_COLOR` regex); `tunelu`/`vonago`
(`AssociationClass` label route); `gevozu`/`sunuju` (`<latex>`); `kafexo`
(`maxMessageSize`); `berelu` (`**x**` creole, deltas do not fit the literal-`**`
story).

## ~~Unowned, and it is a live trap: `.claude/catalog.md` does not exist~~ — FIXED 2026-08-19

**Closed.** The rule now points at **`docs/catalog.md`**, which exists, is
committed, and is generated from `src/` by `scripts/generate-catalog.ts`
(`npm run catalog`). `tests/architecture/catalog.test.ts` fails if it drifts,
so it cannot quietly become the same stale premise a hand-written file would
have. 1009 modules, one row each: exported surface plus the first sentence of
the module's own header docblock (731 of 1009 have one; the rest show blank
rather than borrowing an unrelated symbol's comment, since a catalog that
misdescribes a module is worse than one that says nothing).

Scope, deliberately: it answers *does a module for X already exist?* — the
question SI31's T5 had to answer to obey "move the `simulateCompound` port,
never copy it". For *where is symbol Y defined*, Serena's `find_symbol` and
`ast-grep` are better and the rule now says so.

The pre-existing surface lists below were the stopgap while no catalog
existed; they are now redundant with the generated file but left as a record.
SI23's: `computeQuantifierBox`, `computeMergedLabelBox`, `applyVisibilityIcon`,
`applyGuillemet`, `parseMagicArrowLabel` (all `src/core/edge-label-box.ts`),
`computeCardinalityFontOverride` (`src/core/style-cascade-class.ts`),
`class-edge-label-lines.ts`, `scripts/label-box-triage.ts`. SI24's:
`roseNoteDim`, `resolveArrowLabelFont`, `computeArrowFontOverride`,
`hasSeveralGuideLines`, `measureLinkNoteDim`, `DescriptiveLink.linkNote`.

Note for anyone reading an older mission's task file: several closed briefs
still name `.claude/catalog.md` in their read-sets. Those are historical
records, deliberately not rewritten — the live pointer is `CLAUDE.md`'s.

## Done since the 2026-08-15 refresh

Verified against the tree 2026-08-16, not against these READMEs.

- **`edge-label-box-and-class-ports` (SI22) — CLOSED and merged.** Branch
  `feat/edge-label-box-closeout` is an ancestor of `main`; T8 pinned `sokevu`
  (`225107c0`), D7 landed (`d3ff29be`), T10 closed it (`77056cdf`). Scored
  honestly: clauses 3/4/5 met, 1/2 unmet and named. The `mission-index.md` row
  exists (SI22). Every "remaining work, all small" item the previous version of
  this file listed is done.
- **`leaf-draw-order` — MERGED** via PR #27 (`50c5f313`), not merely "ready to
  merge". Final `note-order-report --vs-jar`: same 719, order-only 6, other 77,
  err 0. The six order-only remainders are EDGE order, below.
- **`fix/description-size-gate-backlog` — MERGED** via PR #28 (`09c461e9`):
  size-delta gates now honour the label-size and direction backlogs.

Follow-on candidates surfaced by `leaf-draw-order` (not started):

- **Edge draw order** — the 6 fixtures above (bicabi-42, cobumi-83, gujigi-63,
  kevoda-64, momoba-92, tedeba-19) have byte-identical classifier/note order to
  jar but wrong `<g class="link">` order. Mechanism traced: jar's
  `CucaDiagramFileMakerSvek#getOrderedLinks` groups relationships sharing an
  entity pair adjacent (`Link#sameConnections`) BEFORE DOT emission, so a fix
  may touch `class-dot-graph.ts`'s emission order, not just `class-edge-geo.ts`'s
  draw order, and needs its own shape-match/dot-sync gate run.
  **`edge-label-box-backlog`'s M3 may hand its mechanism to this mission** — see
  that brief's D5.
- **OTHER=77 uid-set divergences** — a 5-fixture sample (begico-70, famizo-04,
  mocoda-55, sabaku-38, xakatu-11) all classify as uid-NUMBERING/phantom-slot
  -burn divergences (extra or missing `creationIndex` ticks), not sequence
  order. A separate mission from leaf order; needs a fuller survey before
  scoping.

## `note-leaf-model` — batches 1–2 DONE (merged to main), batch 3 retired into `leaf-draw-order`

2026-08-15: T1–T3 landed byte-identically (draw-time TIPS resolution;
`mapNoteGeos` reads no classifier) and merged to main via a merge commit
(`82bbdda3`). Batch 3 stopped before T4: the faithful fold (state's shape,
one creation-ordered collection) cannot be byte-identical because jar's leaf
document order is `bibliotekon` insertion order (packaged first, then
unpackaged, creation order within) and this port's declaration order +
host-interleave differed on 19 note fixtures (ORDER-ONLY) and on any
package/unpackaged mix. The fold was completed instead as `leaf-draw-order` (merged, above) —
this brief's own Batch 3 is retired, not pending. Details:
`plans/note-leaf-model/decision-journal.md` (Batch 3 rows) and the README's
session summary.

### Original entry

Brief: `plans/note-leaf-model/` (3 batches, 0 started; branch
`feat/note-leaf-model`). The class engine carries `NoteGeo[]` *parallel to*
`ClassifierGeo[]`; upstream has one entity collection and dispatches
`LeafType.NOTE` / `LeafType.TIPS` alongside every other leaf. State already has
the target shape and is the reference implementation. 96 references, 14 files,
all in `src/diagrams/class/`. **Moves no fixture by design** — every batch's
bar is byte-identical output (`shape-match-report` exactly unchanged, DOT
parity unmoved, all pins hold). Batch 2 (Opale resolution at draw time) is the
load-bearing one; if it cannot be done byte-identically, stop there with the
mechanism recorded rather than force batch 3.

## 2. `shared-seam-extraction` — DONE 2026-08-17 (mission-index SI27), 11 of 11

Planned and executed the same day. Branch `refactor/shared-seam-extraction`,
commits `28d18ee8` (T0) … `87bc23e6` (last debt retirement) + T10 close-out;
all four gates green at head; **merge with a merge commit** (per-task ids are
cited in `plans/shared-seam-extraction/decision-journal.md`). Scored bar,
numbers and flags in `plans/shared-seam-extraction/README.md#close-out-2026-08-17`.
Result: `src/core/**` imports nothing from `src/diagrams/**`; no engine imports
another except hcl/yaml → json; `tests/architecture/layering.test.ts` pins it
with an empty `KNOWN_DEBT`; ONE port each of `Display.getWithNewlines`,
`FrontierCalculator`, `measureLinkNoteDim`, `Command<S>` (state keeps its own
3-arg `execute`, upstream-faithful — flagged), `CommandCreateJson`/`JsonNode`,
the leaf-sizing family (`LeafSizingSubject`), `resolveBareOrBackColor`, the
USymbol/atom helpers. Output byte-identical on 2010 of 2014 corpus fixtures;
the 4 movers are T1's `\t` fix, jar-ward (`DIVERGENCES.md` "`\t` in labels").

**Follow-on queue it names (deferred families, verbatim from the brief — NOT
done here):** notes command family (`command/note/CommandFactoryNote*`),
remove/restore + hide/show (`classdiagram/command/CommandRemoveRestore`,
`CommandHideShow2`), DOT graph builders (`svek/DotStringFactory`),
`renderer-group` `<g>` wrappers, cluster header/levels (`svek/ClusterHeader`),
description JSON wiring (`CommandCreateJson` sink for description),
`LeafSizingSubject` → `abel/Entity` convergence (SI-1). Also surfaced:
`skinparam tabSize` tab-stop indentation; state-parser trailing-backslash line
continuation; `tests/architecture/sizer-renderer-parity.test.ts` glob scans
zero files after the leaf-sizing move.

<details><summary>Original brief-request text (2026-08-16), kept for the record</summary>


**Pull code that upstream puts in a shared package, and this port put in a
diagram engine, back into the shared area.** Queued by the maintainer during
`edge-label-box-backlog` execution, after T5 had to import *upward* from
`src/core/` into `src/diagrams/class/` to reuse a line splitter.

### The finding that named it

`Display.getWithNewlines` — one upstream method,
`klimt/creole/Display.java:410-420` — has **three independent ports here**:

| # | where | what it is |
|---|---|---|
| 1 | `src/core/klimt/creole/DisplayNewlines.ts:281` (`parseWithNewlines`) + `Display.ts:193-213` | the faithful port, in the faithful location, mirroring upstream's package |
| 2 | `src/diagrams/class/class-layout-edge-labels.ts:110` (`splitEdgeLabelLines` + `resolveLabelEscape:101`) | an independent re-derivation of the same escape scan, in a diagram engine |
| 3 | `src/core/edge-label-box.ts:35` (`splitCreoleLines`) | a third, simpler one — `split(/\\n|\n/)` |

T5 (`ca60cd0f`) then imported **#2** from `src/core/edge-label-box.ts`, because
#2 was the one the class engine already used. So `src/core/` now depends on
`src/diagrams/class/` to do something `src/core/klimt/creole/` already does
faithfully. That is the divergence, not the import.

### Why this is in scope, given "do not refactor while porting"

`CLAUDE.md` forbids refactoring *while porting* — that rule protects upstream's
design from being tidied away by a porter who thinks a branch looks redundant.
This mission is its complement, and the same paragraph authorises it:
**"Upstream architecture is authoritative — engine boundaries, dispatch, parser
seams. A structural divergence IS the bug: re-mirror rather than patch with
special cases."** Moving `Display`-derived code out of `diagrams/class/` and
into `core/klimt/creole/` *restores* upstream's package layout; it does not
impose a new one. Any move that cannot be justified by pointing at the upstream
package the code belongs in is out of scope for this mission.

### Measured starting state (2026-08-16, verify before trusting)

`src/core/` importing from `src/diagrams/` — 5 lines, 2 files:

- `src/core/edge-label-box.ts:23` → `../diagrams/class/class-layout-edge-labels.js`
  (the one above; the clear defect)
- `src/core/assemble-svg.ts:10-13` → `description/renderer`, `class/renderer-shell`,
  `state/renderer-shell`, `json/renderer-shell`
  (**probably legitimate** — a dispatcher naming its engines mirrors upstream's
  own `*DiagramFactory` dispatch. Confirm against upstream before touching it;
  it may be the one that should stay.)

Cross-engine `diagrams/X` → `diagrams/Y`:

- `class` → `description` ×7 — `leaf-sizing.js` (×4), `ast.js`,
  `renderer-symbol.js`, `render-atoms.js`. **The largest real candidate**:
  leaf sizing is `svek/image/EntityImage*` territory upstream, i.e. shared, not
  description-owned.
- `state` → `class` ×1 — `class-color-override.js`
- `hcl` → `json` ×5, `yaml` → `json` ×5 — **not violations.** `CLAUDE.md`'s
  layout-engine ruling records that `@starthcl`/`@startyaml` render *via*
  `JsonDiagram`; this mirrors upstream and stays.
- `activity` → `routing`, `tiles` — shared activity infrastructure, already
  siblings rather than an engine reaching into another engine. Check, don't
  assume.

### The template already exists

`src/core/edge-label-box.ts`'s own doc comment records the pattern: it was
relocated out of `diagrams/state/` in `edge-label-box-and-class-ports` T1, and
the move was proved safe by the state engine's DOT output staying
**byte-identical** across it. That is the exit bar for every move in this
mission — a pure move, evidenced, not a rewrite with a move inside it.

### Sketch of an exit bar (for `/plan-mission` to sharpen)

1. Every retained `src/core/` → `src/diagrams/` import is justified in writing
   against the upstream package that sanctions it, or removed.
2. `Display.getWithNewlines` has **one** port. Ports #2 and #3 above are
   retired into `core/klimt/creole/`, with their callers rewired.
3. DOT output byte-identical for every engine touched — that is what makes a
   move provably a move.
4. `shape-match-report`: no fixture rises. All four quality gates green.
5. A fitness function (`rules/architecture.md`) so the layering cannot silently
   re-invert: a test asserting no `src/core/**` file imports `src/diagrams/**`,
   with an explicit allowlist for whatever step 1 justified.

### Sizing caveat, honestly

The import counts are small (5 + 8 lines), but the *work* is not the imports —
it is proving each move is behaviour-preserving across engines whose DOT feeds
`@knowvah/dot-engine`. Item 2 alone means reconciling three escape scanners
that may not agree on edge cases (#3 handles a literal newline; #2 handles
alignment escapes; #1 handles tabs, guide lines and Jaws sentinels). **Their
disagreements are the mission's real content** — and any one of them may be a
latent bug in a caller today. Do not scope this by the import count.

</details>

## 3. `sequence-oracle-harness` — DONE 2026-08-20 (mission-index SI33), G-1 prerequisite

**The sequence-harness item is done.** `planning/sequence-deepdive.md`'s
Prerequisites section named the blocker for G-1 (Sequence Diagram Greenfield
Rebuild) precisely: sequence emits no DOT, so none of the state/class family's
`svek-N.dot` / `render-manifest` / `harness-diff` / `manifest-diff` gates
transfer, and a rebuild with no oracle is unscoreable. `plans/sequence-oracle-
harness/` (branch `feat/sequence-oracle-harness`, merge commit) built the
missing surface by **extending**, not replacing, the existing DOT-less
`svg-conformance` family that `json`/`yaml`/`hcl` already prove out (D1) —
`compare.ts`/`normalize.ts` consumed unchanged, no second comparator written.

**What it built, and what the rebuild now inherits:**
- **The gate**: `test-results/dot-cache/sequence/` — a committed, 1141-fixture
  jar-SVG oracle corpus, admitted by the jar's own `data-diagram-type=
  "SEQUENCE"` stamp (not the corpus classifier, which over-selects 3× —
  `populate-corpus.py:20`'s `sequence` pattern is a first-match `A -> B` rule
  that also claims usecase/class/state/timing fixtures containing a plain
  arrow; D3 was amended mid-mission to make the jar's own stamp the admission
  rule instead). One structurally unrepresentable fixture excluded
  (`xobebi-29-jilu859`, multi-page `newpage` — the single-`in.svg` cache slot
  cannot hold two pages; multi-page sequence has no oracle entry, a gap the
  rebuild inherits, not a defect this mission could close).
- **The baseline**: `oracle/goldens/svg-sequence/diff-baseline.json` — a
  monotone-improvement diff-count ratchet, pinned per fixture (1140
  measurable, 1 error), that FAILS on any rise. Its failure message names the
  mechanism behind the corpus's headline finding rather than just asserting a
  number: **1012 of 1140 fixtures (88.8%) sit at exactly 12 diffs because
  `compare.ts:353` stops recursing at the first structural mismatch
  (`svg/g[1][childCount]`), so the diagram BODY is never compared for 88.8%
  of the corpus.**

  **CORRECTION 2026-08-23** (re-measured on a clean tree at `fc499de2`; the
  original sentence is preserved below this file's amend-don't-rewrite
  convention). This bullet used to continue: "Closing that root-chrome gap
  will raise those 1012 counts together — the ratchet distinguishes that
  mass-rise signature (progress, re-pin deliberately) from an isolated rise
  (the regression it exists to catch)." **The premise is false.** The 12
  diffs, identical across three plateau fixtures spot-checked, are six absent
  root attributes + four root geometry values + `svg/defs[1][childCount]`
  (12 vs 0) + `svg/g[1][childCount]`. Closing the chrome half removes seven
  and drops the plateau to **~5**; it does not raise anything, because
  `svg/g[1][childCount]` (94 vs 630 on `SequenceArrows_0001_Test`) still
  short-circuits at the same `compare.ts:353`. Bodies become reachable when
  child counts MATCH — rebuild-scale work. The mass-rise signature the
  ratchet describes is real, but it belongs to whichever mission first makes
  bodies structurally correct, NOT to the chrome fix. Expect a mass FALL from
  the first sequence mission and re-pin for that.
- **The census**: `oracle/goldens/svg-sequence/diff-census.json` — every diff
  classified into six fixed, mechanically-derived buckets (`missing-element`
  873, `extra-element` 1317, `geometry` 5124, `text-metrics` 536,
  `format-units` 0, `other` 8636), computed by committed, unit-tested code —
  a ranked work queue, not 1140 opaque numbers.
- **The ranked bucket queue** the rebuild should work in order: (1) the
  `compare.ts:353` root-chrome short-circuit — six absent root SVG
  attributes, four root geometry values, two child counts. **Amended
  2026-08-23:** only the attributes and `defs[1][childCount]` are chrome and
  closable here; the four geometry values and `g[1][childCount]` are
  body-driven, so this item does NOT unblock body comparison (see the
  correction above). (2) `geometry` (5124, once bodies are
  reachable); (3) `other`'s two named components (6824 absent-attribute
  records, 1420 tag substitutions) rather than the bucket as a whole, which is
  honest-large by design (D5) and not a single fix target.
- **The golden ratchet** (`oracle/goldens/svg-sequence/ratchet.json`) ships
  empty — `{"fixtures": []}` — built and tested, admitting nothing; promotion
  is the rebuild's to earn, not this mission's to grant.

**Explicitly did not happen**: no rendering defect fixed, no fixture promoted,
zero `src/` lines touched — the port's measured divergences (including the
unitless-fractional-`width` normalization D1 names) are recorded, not
repaired. Full scoring, all numbers re-measured at close-out:
`plans/sequence-oracle-harness/README.md` "Close-out (2026-08-20)".

**Follow-ons.** ~~export `render-fixture.ts#fixtureIncludeStore` once~~ —
**DONE 2026-08-21, `62e6c1f7`.** Extracted to
`tests/oracle/svg-conformance/fixture-include-store.ts`; all four surfaces
(render-fixture, the cross-type census script, the diff-baseline ratchet, the
cause census) now import it. The copies had already drifted two ways — the
ratchet had no store at all, and the census's had gone eager while the rest
deferred the ~888 ms `assets/stdlib/` walk. Both properties are now pinned by
tests. No artifact moved: `diff-baseline.json` untouched, `diff-census.json`
regenerates to the same sha256 `9950e499`.

Then folded in too (`126d8bc8`): `render-manifest.ts`,
`shape-match-report.ts` and `note-order-report.ts` built the same shape
eagerly under the same local name. **Seven consumers now share one seam and
no local copy remains anywhere.** Verified rather than assumed, since two of
those scripts have no gate that would catch a silent change: `render-manifest`
regenerates all 3158 entries byte-identically (`manifest-diff.py`: 0
unexpected), and the other two produce identical report data (815 / 1089
lines). Their stack traces print 20 frames instead of 38 — jiti resolves the
upper frames differently once the import graph changes — but the underlying
warning fires 4 times in both.

**CLOSED 2026-08-21** (`stdlib-build-race` mission,
`plans/stdlib-build-race/README.md#close-out-2026-08-21`): the
`stdlib-remote-e2e.test.ts` 1-in-7 intermittent was diagnosed and fixed.
Mechanism: `freshGeneratedDir` (`scripts/build-stdlib-packages.ts:42-47`)
unconditionally `rmSync`s a fixed, repo-absolute, gitignored path with no
cross-process coordination; a second concurrently-running `vitest`
process's `globalSetup` could `rmSync`+rewrite that same path while the
first process's worker was mid-`import()` of it. Fixed by a content-hashed
up-to-date skip (never a count or mtime, D4) plus a cross-process lock
with dead-PID and corrupt-lock stale recovery, re-checked *inside* the
lock so the second holder skips instead of deleting (D3). Guarded repro
5/5 green this session (Durations 127.49/123.38/124.61/124.64/126.41s);
concurrent-builder and stale-recovery evidence in the mission close-out.
**Known remaining limit at the time — now CLOSED, see below:** if a second
run's source genuinely changes mid-run, it still rebuilds (and `rmSync`s)
once it holds the lock, while the first run's workers may still be
importing — the per-run isolated output directory that would close this
fully was explicitly declined by the user, citing two fixed-path imports
and packaging blast radius on `generated/` across every stdlib package's
`prepack`/imports. Should now be far rarer than the original 1-in-7 (needs
concurrency AND a straddling source change) but is not structurally
impossible; symptom would be the same `Cannot find module` signature or a
mismatched mid-rewrite import.

**CLOSED 2026-08-21** (`stdlib-run-isolation` mission,
`plans/stdlib-run-isolation/README.md#close-out-2026-08-21`): the "two
import sites" figure above was an under-count — an independent census
found **21 total consumers / 8 concurrent readers** of
`packages/<pkg>/generated/`, and `npm pack --dry-run`'s real-directory
resolution means the tree could only ever be *supplemented*, never
relocated, regardless of the count. Re-opened with that measurement, the
user chose **option D** — extend the existing build lock to cover all 8
in-worker readers (including the 2 `npm pack` tests A/B could not reach) —
over the ADR's own recommendation of a lock-scoped snapshot copy. Verified
end to end: T0's synthetic harness re-run showed `FAIL at attempt 2897`
unlocked vs. 500/500 clean with the lock held (17 measured lock waits);
two real concurrent full `npm test` runs straddling one genuine
`stdlib-tupadr3` rebuild produced zero `generated/`-tree failures in
either. Cost: suite ~7% slower, ~37 per-test timeouts raised to 120s (no
assertion weakened). No `src/` touched, no package publish surface
changed (`git diff --stat main..HEAD -- packages/` empty).

**Separate concurrency defect found while verifying the above — ROOT-CAUSED
AND FIXED 2026-08-21.** Closing the `generated/` residual did not make two
concurrent `npm test` runs safe. Two distinct blockers were found; one is
fixed, one is open.

**(a) `coverage/.tmp` shard race — FIXED.** Vitest derives its raw-coverage
scratch dir from `reportsDirectory`
(`coverage.DM_a_rWm.js:654-655`), `rm -rf`s it at run start (`:719-724`), and
names shards `coverage-${uniqueId++}.json` from a per-process counter
(`:740`). Two runs sharing `reportsDirectory` therefore both delete each
other's shards *and* collide on filenames. Vitest ships a dedicated error for
this exact case (`:729`) — it is a **documented usage constraint, not an
upstream defect**, so there is nothing to report upstream. Two failure modes,
not the one originally hypothesised: the reported `ENOENT`, and the worse
`SyntaxError: Unexpected non-whitespace character after JSON` from
interleaved writes to the same filename. Fixed by resolving
`coverage.reportsDirectory` through `tests/helpers/coverage-reports-directory.ts`:
off by default (ordinary runs and CI write to `coverage/` exactly as before,
thresholds unchanged), with `COVERAGE_ISOLATE=1` opting a run into
`<os-tmpdir>/plantuml-ts-coverage-<pid>`. Measured: 2 of 6 shared runs hit the
race, 0 of 6 isolated runs did. Full diagnosis in
`.agent-notes/coverage-tmp-race.md`.

**(b) stdlib build-lock timeout under two concurrent suites — CLOSED
2026-08-22** (`stdlib-lock-sharing` mission,
`plans/stdlib-lock-sharing/README.md#close-out-2026-08-22`, branch
`fix/stdlib-lock-sharing`). The target signature —

```
Error: Timed out after 30000ms waiting for the stdlib build lock at
  /var/folders/.../plantuml-ts-stdlib-build-<hash>.lock
```

thrown from `acquireBuildLock` (`scripts/build-stdlib-packages/build-lock.ts`)
— occurred **zero times across 16 post-fix process runs** (10 from the
mission's own trials, 6 from an independent controlled-load re-check), against
a pre-mission reference of 2 of 6 shared-coverage and 1 of 6 isolated runs
failing with that exact signature.

**What shipped, exactly as recommended below.** `acquireBuildLock` gained
`mode: 'shared' | 'exclusive'` (default `exclusive`, unchanged for the
builder); the 8 in-worker readers now acquire in `shared` mode and hold
concurrently; the builder still acquires `exclusive`, draining readers and
blocking new ones behind a writer-intent marker before it `rmSync`s the
tree — the exact safety property SI35's option D bought, preserved. Total
**waiting** collapsed from 319,190 ms to a re-measured range of
**3,737–49,804 ms across 5 concurrent-pair trials** (a ~13x spread; even the
worst trial is 84.4% below baseline, the median 92.8% below); max single-wait
fell from grazing the 30 s budget (29,500 ms) to a 785–12,818 ms range.
Full before/after table, all 5 trials, and the reader/exclusive design (D1–D4)
in the close-out linked above.

**What is NOT closed, named honestly rather than folded into "done".** A
second, unrelated failure mode was surfaced while re-measuring: vitest's
**default 5,000 ms per-test timeout** (no `testTimeout` override in
`vitest.config.ts`) on two pre-existing, CPU-bound tests
(`tests/architecture/catalog.test.ts:20`, `tests/unit/stdlib-packages.test.ts:
429`) fired in 4 of 5 trials. A controlled experiment separated cause from
load: at starting 1-minute load 4.37 and 28.15, 0 timeouts (4/4 processes
clean); at load 57.07, 2 of 2 processes hit the 5,000 ms default. **This
tracks machine load, not the lock redesign** — no lock-timeout signature
appeared in any of the failing runs — but the redesign's own mechanism
(removing `Atomics.wait` queueing so two suites' CPU-bound work now competes
instead of one sleeping behind the other's mutex) is a plausible contributor
under load, not disproven.

**Follow-on — CLOSED 2026-08-22** (`test-budget-invariant` mission,
`plans/test-budget-invariant/README.md#close-out-2026-08-22`, branch
`fix/test-budget-invariant`). The "either/or" framed above is resolved as
**both, differently, per test** — not a single choice:

- `tests/unit/stdlib-packages.test.ts:429` — **given an explicit, larger
  budget** (T1): `LOCK_PRESSURE_BUDGET_MS` (120,000 ms), the same named
  constant now shared by all 41 genuine lock-pressure call sites. This was
  the mission's root defect — an *omitted* per-test budget on a
  lock-holding test, not a load phenomenon — and closing it means the
  `:429` failure signature can no longer arise from that omission.
- `tests/architecture/catalog.test.ts:20` — **declined, deliberately, with
  a diagnosed operating limit** (T2/T4, `no-change`). `catalog.test.ts`
  holds no lock (0 references); its ~400–600 ms CPU-bound tree-walk-and-
  parse only trips the unconfigured 5,000 ms default under a narrow,
  timing-dependent collision between two `npm test` processes' own
  startup-fork CPU bursts — not a smooth function of aggregate load
  (sampled to load1 71.09, above this mission's own 57.07 failure point,
  without exceeding 1,544 ms). No number was set because no measured
  worst-case exists for the colliding case; setting one anyway would have
  been "raise it until green." Documented in place as a comment, not
  fixed — see `.agent-notes/tbi-T2.md` for the full diagnosis.

**The other half of this item — lowering SI35's ~37 per-test 120 s lock
timeouts — is corrected, not merely closed: do not do this.** The
"provably over-provisioned" framing above double-counted nothing and
omitted hold time. A lock-using test's budget must cover **wait + hold**:
`maxWaitMs` (30,000 ms) plus the max measured **hold** of 20,029 ms
(`.agent-notes/lsh-T4.md`) ≈ 50,000 ms legitimate worst case, so 120,000 ms
is ~2.4x margin, not the ~9x this entry claimed from wait alone. See the
correction inline in `plans/stdlib-lock-sharing/README.md`'s close-out and
`plans/test-budget-invariant/decisions.md` D3.

**(c) NEW, opened 2026-08-22 by `test-budget-invariant` T5 — a third test
racing the unconfigured 5,000 ms default.**
`tests/oracle/svg-conformance/sequence.diff-baseline.ratchet.test.ts:226`
(fixture `sequence/zudize-61-vomi445`) failed in **3 of 8** processes across
that mission's concurrency trials, always the same fixture:
```
sequence/zudize-61-vomi445: diff count never rises above its baseline (12)
Error: Test timed out in 5000ms.
```
It holds no lock and declares no per-test timeout, so it inherits vitest's
unconfigured default across 1,141 per-fixture `it()` blocks — structurally
the same class D5 named for `catalog.test.ts`, but at a file that mission
never scoped. **DIAGNOSED AND FIXED 2026-08-23** (`.agent-notes/ratchet-zudize-timeout.md`;
fix keyed on golden size, `LARGE_GOLDEN_BYTES`/`LARGE_GOLDEN_BUDGET_MS`).
Closed — kept here for the reasoning. T5's guess that this is "the same class as `catalog.test.ts`"
is **wrong**, and the difference decides the fix. `zudize-61-vomi445` is the
only fixture in the 1,141-case corpus with a large *stable* cost — ~650 ms
every call (`read~8 render~232 cmp~407`), against a next-slowest real
fixture of ~16 ms. `nereka-67-deco609`, which *reports* slower in vitest
(1,178 ms), measures 2-4 ms steady state; its number is one-time warmup
landing on whichever fixture renders first. That is why the failure always
names this one fixture.

It degrades **super-linearly with concurrent worker count**, and that IS
reproducible: 682 ms at 1 copy → 1,374 ms at 12 → **3,711 ms at 22**, where
CPU share alone predicts 1.83x. Two full suites put exactly 22 forks on 12
cores. Aggregate load is ruled out (a single copy at load1 32.7 measured
1.0x). Unlike `catalog.test.ts` — which ended `no-change` because no
measured worst case existed — **this one has one**, so a budget derived from
3,711 ms is derived, not fitted. Apply it to this fixture's case only, never
to all 1,141 (D4's argument, at file scope).

The cheaper lead was priced and **does not exist**: the 8.26 MB golden is not
bloat but a genuinely enormous diagram (57,729 `<text>`, 1,741 `<title>`)
faithfully captured from a 1.19 MB `in.puml`. Nothing to shrink. The budget is
keyed on golden size rather than slug — the largest fixture is 47x the second
and 2,600x the median, so the threshold is unambiguous and a future giant
capture gets headroom automatically.

## 4. `sequence-command-coverage` — DONE 2026-08-26, 20 of 20 tasks

Branch `feat/sequence-command-coverage`, 45 commits, merge commit to `main`.
Full report: **`plans/sequence-command-coverage/findings/CLOSE-OUT.md`**.

**Scoreboard.** `svg-sequence/diff-baseline` `status:"error"` **195 → 17**;
`routing-baseline` `known-misroute` **196 → 17** (the 196th was
`kokebo-27-vafi688`, a non-sequence row, now `agree`); `refusal-baseline`
`known-gap` **163 → 9**. Reconciled exactly: 178 closures + `nuvoja-46-dezu541`
+ 16 still-refusing = 195. **178/195 = 91.3 %.** Whole-corpus adjudication over
1141 fixtures: **0 regressions**, 7 artefact, 7 improved, 932 unchanged, 195
inconclusive (all `baseScore: null` closures, all carrying a mechanism).

**READ THIS BEFORE QUOTING ANY SEQUENCE SCORE.** The sequence comparator
reaches **zero** of the golden's arrowhead polygons on **984 of 1141 fixtures
(86.2 %)**; median fraction of the golden's elements reached is **16 %**; on
**557** the comparison never enters the diagram body at all. Of the mission's
178 closures, exactly **one** is arrow-measurable. Those scores are real
measurements of the instrument and are **largely insensitive to arrow
correctness** — they are not fidelity evidence, and a zero-movement score on a
blocked fixture is not evidence in either direction. `sequence-participant-g-wrapper`
below is the repair.

**Every per-bucket estimate in the brief was wrong while the total held**
(measured, by bisecting the mission's own 15 refs): T7 **40** (est. ~12), T8
**26** (~24), T9 **19** (~20), T10 **8** (~9), T11 **3** (~6), T12 **0**
(~45), T13 **82** (~77). One cause for the two big ones — D1's composed named
groups arrived *with* T7's `CommandArrow` rebuild, so T7 absorbed T12's entire
bucket. T12's work is what makes those forms *correct*, not what makes them
*parse*. **Do not size a follow-on from the brief's bucket estimates.**

**Sizing facts, so a follow-on need not re-measure.** Remaining
`weightedScore` over the 178 closures: min 101, p25 223, median 384, p75 668.
28 score ≥1000, 115 <500, 67 <300. **One fixture is 86 % of the total** —
`zudize-61-vomi445` at 799 811; the other 177 sum to 127 043. Any "total
score" over this population is a statement about `zudize` unless stated
excluding it. Per-family distributions and the measurability cross-tab are in
the close-out §4.

**Two census counting traps this mission hit, both worth inheriting.** (a)
**Any corpus census over sequence events must recurse into `frame.branches`** —
two bucket counts were wrong because a top-level-only walk over `events`
missed nested ones. (b) **Pinned `reason` strings drift**; four separate
confirmations. Re-probe at HEAD, never repeat a pin.

**Tooling defect found and fixed.** `scripts/repin-sequence-baselines.ts:112`
derived `weErrored` from `renderFixtureSequence` (which forces the sequence
engine) rather than the dispatched `renderSync` the refusal gate actually
defines it as, mis-pinning 7 fixtures `ok → known-gap`. Corrected; the script
now reads the dispatched render, and re-running reports `REPINNED 0`. It also
never cleared `reason` on a routing flip (`:93-99`) — 222 stale fields cleared.

## 5. Named, briefed or diagnosed — pick from here after 1

Ordered by how ready they are, not by size.

- **`skinparam mode dark` — activity-side defaults + a stale re-pin**
  (NEW, unbriefed) — FILED 2026-09-23 from `class-divergence-drive` T33
  (decision-journal row 201). T33 ported `skinparam mode dark`'s five
  class-scoped defaults (`theme-dark.ts`); the key handler is SHARED
  infra (`skinparam-key-handlers-table-b.ts`), so `activity/
  levuma-67-cego489` (a real corpus fixture with `skinparam mode dark`)
  picked up the shared `theme.colors.background`/`.text` seam for free
  and moved 219→216 `compareSvg` diffs (root canvas background now
  exact). Two follow-ons, both outside T33's `class-divergence-drive`
  authority: (a) `tests/oracle/svg-conformance/activity.style-baseline
  .test.ts > levuma-67-cego489` is now RED (`rx { (absent): pinned 0 ->
  now 1 }`, the newly-drawn rx-less background `<rect>`) — re-pin
  `oracle/goldens/svg-activity/style-baseline.json` for `levuma` ONLY via
  `scripts/repin-activity-baselines.ts --slugs-file`, under mission
  `activity-lane-capture`'s own orchestrator-only process (its tool's own
  header forbids a per-task run). (b) Activity's diamond fill/border and
  its OWN text-color tertiary-fallback tier (`activity-style-defaults
  .ts`, a hardcoded default ABOVE `theme.colors.text`'s fallback — the
  SAME shape as class's `renderer-classifier-rows.ts` terminal
  `'#000000'`) remain unfixed; a small activity-specific dark-defaults
  task, mirroring T33's `theme-dark.ts` table, would close both.

- **`isField` classification is duplicated, and the duplicate is stale**
  (NEW, unbriefed) — FILED 2026-09-22 from `class-divergence-drive` T19
  (decision-journal rows; `fijali-69-pina030` 11/11 structural,
  `tuguku-78-zega630`/`filoxo-23-fafi328` partial). **Mechanism**:
  `class-member-rows.ts#isMethodMember` correctly checks
  `m.forcedBucket`/`m.rawDisplay` before falling back to `m.params !==
  undefined` (added later, A2s R2f, `pasova-33-toze386`), but
  `class-body-enhanced-layout.ts:199` (the ".. label .." / enhanced-body
  layout path fijali's `.. interface Servlet ..` separators route
  through) computes `visibilityIsField` INLINE as bare `m.params ===
  undefined`, never calling `isMethodMember` and never consulting
  `forcedBucket`/`rawDisplay`. **Origin**: `class-body-enhanced-
  layout.ts:199`. **Causal chain**: `+void destroy()` (Java-style
  return-type-before-name) fails BOTH `tryParseMethod` (expects
  `name(params)` at the string start) and `tryParseAttribute` (expects
  the whole string to be one identifier), so `class-member-parser.ts`
  falls to `rawDisplayFallback`, leaving `params` `undefined` and setting
  `rawDisplay`. `isMethodMember` would return `true` (rawDisplay contains
  `(`) but `class-body-enhanced-layout.ts`'s inline check sees only
  `params === undefined` → `true` → `visibilityIsField: true` →
  `renderVisibilityIcon`'s `isFilled` draws the PUBLIC ellipse unfilled
  (`fill="none"`) where the jar fills it `#84BE84` (method rule). The
  SAME bug affects `{method}`-tagged rows with no parens (tuguku/filoxo's
  `{method} + execute`): `forcedBucket` is ignored too. **Ruled out**:
  a `.. label ..`-specific state-tracking bug (the diagnosis's original
  LOW-confidence hypothesis) — disproven by tracing `parseMemberLine`/
  `isMethodMember` directly (both correct in isolation, verified via a
  probe script); the actual divergence is the SECOND, unsynced call site.
  **Fix shape**: replace `class-body-enhanced-layout.ts:199`'s
  `m.params === undefined` with `isMethodMember(m) === false` (import
  from `class-member-rows.ts`) — a one-line fix once a task owns that
  file. Write-set: `class-body-enhanced-layout.ts` — not claimed by any
  `class-divergence-drive` batch-6 task (T19 read-only: `class-member-
  rows.ts`/`renderer-classifier-box.ts` are T20's, off limits per T19's
  own boundary).

- **CLOSED (fixed; member icons read their own merged style,
  `class-visibility-icon.ts`): `<style> visibilityIcon { protected { ... } } }`
  selector has no theme cascade** (NEW, unbriefed) — FILED 2026-09-22 from
  `class-divergence-drive` T19 (decision-journal rows; `tuguku-78-
  zega630` 7/7, `filoxo-23-fafi328` partial of 20/20). **Mechanism**:
  `class-visibility-icon.ts#colorsFor` reads ONLY
  `theme.colors.graph.icon<Kind>Color`/`icon<Kind>BackgroundColor`
  (T18/G2 N54's `skinparam icon*Color` bridge) with the hardcoded
  `VISIBILITY_COLORS` table as the sole fallback — `colorsFor`'s own doc
  comment already says "no `<style>`-cascade tier exists for this
  StyleSignature in the reachable corpus," which this pair of fixtures
  disproves. **Origin**: `class-visibility-icon.ts:133-146` (`colorsFor`,
  no cascade read); absence confirmed in `style-cascade-class-snames.ts`
  (no `visibilityIcon`/`visibilityicon` SNAMES constant exists) and
  `style-cascade-class.ts` (no `visibilityIcon` selector branch in
  `computeClassStyleCascadeOverrides`). **Causal chain**: `<style>
  visibilityIcon { protected { LineColor DarkGoldenRod; BackgroundColor
  DarkGoldenRod } } }` parses into the generic StyleMap but nothing reads
  a `visibilityIcon`/`protected` selector out of it, so `colorsFor('#')`
  falls straight to `VISIBILITY_COLORS['#']`'s hardcoded `{ line:
  '#B38D22', background: '#FFFF44' }` — coincidentally close to
  DarkGoldenRod's real hex (`#B8860B`) in the LINE channel only, which is
  why the diagnosis first read this as a colour-table rounding drift
  rather than a missing cascade (disproven: the rendered stroke is the
  literal unthemed DEFAULT, not a resolved-but-imprecise DarkGoldenRod).
  **Ruled out**: a `resolveColorToSvgHex` precision issue on
  "DarkGoldenRod" — probed directly (`resolveColorToSvgHex('DarkGoldenRod')`
  is exact `#B8860B`; the value never reaches that function). **Fix
  shape**: a new `VISIBILITY_ICON_SNAMES`-style selector (`{root,element,
  visibilityIcon,<public|private|protected|package>}`, upstream's own
  `skin/VisibilityModifier`-adjacent `SName` — needs a Java read before
  porting) in `style-cascade-class.ts`/`style-cascade-class-snames.ts`,
  new `ThemeGraphColors` fields (`theme-graph-colors-a.ts`/`-b.ts`), read
  in `class-visibility-icon.ts#colorsFor` ABOVE the skinparam-bridge tier.
  Write-set: `style-cascade-class.ts`, `style-cascade-class-snames.ts`,
  `theme-graph-colors-a.ts`/`-b.ts` — none claimed this batch; `class-
  visibility-icon.ts` alone (T19's) cannot land this without those.

- **CLOSED (fixed; a tagged skinparam is a style declaration the class's own
  merged style holds, `FromSkinparamToStyle.java:292-302`):
  `skinparam classBackgroundColor<<stereo>>`/`classBorderColor<<stereo>>`/
  `classFontColor<<stereo>>` are direct stereotype-qualified value lookups,
  unmodelled** (NEW, unbriefed) — FILED 2026-09-22 from
  `class-divergence-drive` T19 (decision-journal rows; `tabaxa-70-
  pomu341` 1/1, `nagega-30-poso418`'s stereotype-scoped diff among its
  114 numeric/14 structural). **Mechanism**: BOTH of T19's two named
  grammars — the nested-block form (`skinparam class { <<Foo1>> {
  BackgroundColor LightBlue } } }`, tabaxa) and the suffix form
  (`skinparam class { BackgroundColor<<alias>> #PowderBlue }`, nagega) —
  normalize to the IDENTICAL final key `classbackgroundcolor<<foo1>>`
  after `preprocessor.ts#cleanSkinKey` (which strips every `<<x>>` and
  re-appends it at the end, `SkinParam#cleanForKeySlow`'s own algorithm)
  — so there is only ONE grammar to route, not two, and no parser change
  is needed. But `skinparam-stereo-keys.ts` (this port's whitelist of
  `<<stereo>>`-suffixed keys it actually consumes) has no
  `classbackgroundcolor<<X>>`/`classbordercolor<<X>>`/`classfontcolor<<X>>`
  entry, so the parsed value lands in `acc.unknown` and is dropped.
  **Origin**: absence in `skinparam-stereo-keys.ts` (compare its existing
  `CLASS_BORDER_THICKNESS_STEREO_RE` precedent). **Java confirmation**:
  `SkinParam.java:371-381 getHtmlColor(ColorParam, Stereotype, boolean)`
  — for EVERY `ColorParam` (not colour-specific to background), a
  stereotype match does a DIRECT key lookup `param.name() + "color" +
  "<<" + label + ">>"`, exactly the same "direct value lookup, not the
  `<style>`/StyleSignature cascade" shape `theme-graph-colors-
  a.ts#classBorderThicknessByStereo`'s own doc comment already documents
  for `classBorderThickness<<X>>` — i.e. this is a `ByStereo`-Record
  mechanism (like `classBorderThicknessByStereo`/`stateBorderColor
  ByStereo`), NOT `style-cascade-class.ts#resolveClassTagCascadeEntry`
  as T19's own brief assumed (that cascade is fed exclusively by `<style>`
  blocks, a structurally different upstream mechanism that only shares
  the `<<stereotype>>` suffix syntax by coincidence). **Ruled out**:
  routing through `resolveClassTagCascadeEntry` as briefed — rejected
  before implementation once `classBorderThicknessByStereo`'s own
  precedent and the Java citation surfaced; would have required a
  same-file collision with T20 besides (see below). **Fix shape**: a new
  `classBackgroundByStereo`/`classBorderByStereo`/`classFontColorByStereo`
  `Readonly<Record<string,Paint|string>>` accumulator+theme field per key
  (mirrors `classBorderThicknessByStereo` exactly), a
  `CLASS_BACKGROUND_COLOR_STEREO_RE`-style handler in `skinparam-stereo-
  keys.ts`, consumed as a precedence tier in `classifierFill()`/
  `classBorder()`. Write-set collision: those two functions live in
  `renderer-classifier-colors.ts`, ACTIVELY owned by T20 this batch (its
  border/dasharray half) — cannot land without T20, even though T18's
  fill half is already merged.

- **Creole `<back:color>text</back>` has no SVG filter emission (extended
  colour deferred at the `FontConfiguration` type)** (NEW, unbriefed) —
  FILED 2026-09-22 from `class-divergence-drive` T19 (decision-journal
  rows; `beruje-75-jimu270` 2/2 structural). T19's own brief named this
  gap M7/`<w>` wave — INSTRUMENTATION DISPROVED THAT PREMISE: `<w>` (wavy
  underline) and `<s>` (strike) both ALREADY render byte-identical to the
  jar (`text-decoration="wavy underline"`/`"line-through"`, confirmed
  present in both `ours.svg` and the oracle) via `memberAtomDecoration`
  (`renderer-classifier-rows.ts:209-215`) — no filter/turbulence
  primitive is involved in wave at all, upstream or in this port.
  **Mechanism**: the jar's ONE `<filter>` in beruje's `<defs>`
  (`id="b144o7cb4selba0"`, `feFlood`+`feComposite`) belongs to
  `<back:#FFF000>string nouvelAttributi</back>` — creole's EXTENDED-COLOR
  BACKCOLOR command — referenced via `filter="url(#...)"` on that ONE
  `<text>` element (`SvgGraphics.java:761-786`'s `filterBackColor`/
  `manageColor` flood-filter cache). **Origin**:
  `src/core/klimt/creole/command/CommandCreoleStyle.ts`'s own doc comment
  (already self-documented, cdd predates T19): "The captured color VALUE
  is consumed but not yet applied: upstream's `AddStyle(style,
  extendedColor)` also calls `FontConfiguration#changeExtendedColor`, but
  this port's `FontConfiguration` (`shape/UText.ts`) has no
  `extendedColor` field yet — a driver-side rendering concern
  (`DriverTextSvg`), deliberately deferred." **Causal chain**:
  `<back:#FFF000>` is parsed and its color captured
  (`CommandCreoleStyle.ts`'s BACKCOLOR arm) but dropped on the floor
  before it reaches `FontConfiguration`, so the atom draws with no
  `filter` attribute and the document gets no flood-filter `<defs>`
  entry. **Ruled out**: a class-diagram-local rendering gap — the type
  carrying the field (`shape/UText.ts#FontConfiguration`) and the command
  parsing it (`core/klimt/creole/command/`) are BOTH shared across every
  diagram engine, not class-specific; class is merely the first fixture
  to reach it. **Fix shape**: add `extendedColor?: string` to
  `FontConfiguration` (`shape/UText.ts`), thread it through `AddStyle.ts`/
  `CommandCreoleStyle.ts`, emit the `feFlood`+`feComposite` filter (mirror
  `SvgGraphics.java:761-786`'s content-keyed filter-id cache, matching
  this port's own `paintToSvg` FNV-hash-id precedent rather than the
  jar's seeded scheme, per T18's gradient-def-id note) in `core/svg.ts`,
  and wire `filter=` onto the `<text>` in every atom-drawing call site
  (class member rows AND note bodies AND any other creole consumer).
  Write-set: core (`src/core/klimt/shape/UText.ts`, `src/core/klimt/
  creole/command/`, `src/core/svg.ts`) — outside class-diagram scope
  entirely, none claimed this batch.

- **A classifier NAME's own creole formatting (monospace/bold/italic) is
  discarded at layout time** (NEW, unbriefed) — FILED 2026-09-22 from
  `class-divergence-drive` T19 (decision-journal rows; `curupe-50-
  kibu120` 3/3 structural, A3 M8b). T19's own brief guessed the title/
  name creole call site was `class-declaration-extractors.ts` —
  INSTRUMENTATION DISPROVED THAT: the classifier NAME already routes
  through the SAME creole atom engine member rows use
  (`class-layout-header-creole.ts#buildHeaderLine` calls
  `resolveMemberAtoms`, identical to `class-member-creole.ts`'s member-
  row path) and the per-atom `font.family`/monospace info IS correctly
  built. **Mechanism**: the sibling function
  `class-layout-header-creole.ts#buildHeaderLineMetrics` (`:105-121`)
  DISCARDS `buildHeaderLine`'s `atoms` field, returning only
  `headerLineWidths`/`headerDisplayLines` (flattened PLAIN TEXT via
  `atomsToPlainText`)/`nameBlockHeight`. **Origin**: `class-layout-
  header-creole.ts:105-121` (`buildHeaderLineMetrics`); consumed at
  `class-layout-header-geo.ts:119`, which never receives or forwards an
  `atoms` array for the header row. **Causal chain**: with no `row.atoms`
  on the header's `ClassifierGeo['rows']` entry, `renderer-classifier-
  rows.ts#renderRowText` takes its PLAIN-TEXT branch (`row.atoms ===
  undefined`), which draws ONE `<text>` with a single `fontFamily: row
  .fontFamily ?? theme.fontFamily` for the WHOLE line — any per-run
  creole formatting inside a `""..."" `/`**...**`/`//...//` classifier
  display name (not just monospace) is silently flattened to plain,
  uniformly-styled text. `class ""Test"" as foo4` loses its
  `font-family="monospace"` entirely (jar: `monospace`; ours: absent).
  **Ruled out**: `class-declaration-extractors.ts` (T20's file, the
  brief's own guess) — that file only extracts the RAW display-name
  STRING at parse time; it never touches font/creole atoms at all, so it
  cannot be the mechanism. **Fix shape**: thread `atoms` through
  `buildHeaderLineMetrics`'s return (a 4th field alongside `width`/
  `displayText`/`height`) into whatever builds the header's `rows[]`
  entry in `class-layout-header-geo.ts`, setting `row.atoms` there the
  same way `class-member-rows.ts` already does for member rows. Low
  risk, additive — a header line with no creole markup already reduces
  to one atom byte-identical to today's plain-text path (per
  `buildHeaderLine`'s own doc comment). Write-set: `class-layout-header-
  creole.ts`, `class-layout-header-geo.ts` — not claimed by any
  `class-divergence-drive` batch-6 task.

- **`#`-prefixed numbered lists in notes render as literal `#`** (NEW,
  unbriefed) — FILED 2026-09-22 from `class-divergence-drive` T10
  (decision-journal rows, `ponono-25-fevo574`/`sumocu-27-vubo674`).
  **Mechanism**: a `#`-prefixed note line (`HASH_HEADING_PATTERN =
  "^(#+)(.+)$"`, `CreoleStripeSimpleParser.java:71,138-145`) classifies
  upstream as `StripeStyleType.LIST_WITH_NUMBER` and draws an
  auto-incrementing ordinal marker ("1.", "2.", ... per nesting `order`)
  via `context.getLocalNumber(order)` + `AtomTextUtils.createListNumber`
  (`StripeStyle.java:57-66`) — the numbered-list sibling of the ALREADY-
  ported `*`-bullet mechanism. **Origin**:
  `src/diagrams/class/note-layout-measure.ts` (`matchBulletLine`, its
  `ASTERISK_PREFIXED_LINE_PATTERN`/`ASTERISK_HEADER_LINE_PATTERN` pair) —
  no `#`/`HASH_HEADING_PATTERN` counterpart exists anywhere in this port.
  **Causal chain**: a `#`-line fails `matchBulletLine` → falls through to
  `buildPlainRows` as ordinary creole text → the literal `#` character has
  no creole meaning and draws as its own `<text>#</text>` run, with the
  following space becoming a SECOND `<text>` run (the pre-existing NBSP-
  substitution-per-whitespace-atom rule, `class-member-creole.ts` G2 N57
  item 38) → ONE EXTRA `<text>` element per numbered line vs. jar's single
  "1."/"2." atom → `ponono-25-fevo574`/`sumocu-27-vubo674` (2 numbered
  lines each) end up with 107 `<text>` elements vs. the jar's 105, and
  every element AFTER the first numbered line reads as off-by-one in
  `compareSvg`'s positional LCS alignment (the "alternating childCount
  0/1" symptom). **Ruled out**: a word-wrap/Fission off-by-one in the
  fixture's long bulleted sentence (the initial hypothesis) — DISPROVEN by
  an ordered `<text>`-content sequence diff (Python `difflib
  .SequenceMatcher` over both sides' full text-run arrays): every wrapped
  word matches jar's content in EXACT order from element 0 through the
  end; the ONLY two diff hunks are precisely the two `#`-lines
  (`jar[75:76]=['1.']` vs `ours[75:77]=['#','\xa0']`, and the identical
  shape at index 85/86). **Fix shape**: port `HASH_HEADING_PATTERN`
  alongside the existing asterisk patterns in `matchBulletLine` (or its
  successor), plus a stateful per-`order` auto-increment counter
  (`CreoleContext.getLocalNumber`'s equivalent — resets per note, unlike
  the asterisk path's stateless per-line order) and a `createListNumber`-
  equivalent atom. Medium risk: shares `buildBulletRows`'s row-building
  path with the `*` mechanism, and needs a stateful pass across the note's
  lines (not today's independent per-line classify calls) to get the
  numbering sequence right across wrapped/interspersed content.

- **Class SVG comments diverge from the jar (gate-invisible)** (NEW,
  unbriefed) — FILED 2026-09-21 from `class-divergence-drive` T4
  (decision-journal row 20; diagnosis `A1-order.md` "Invisible-to-the-gate
  findings"). `normalize.ts` drops XML comments, so none of these moves the
  survey, but a long-time user diffing SVGs sees them: (1) the link comment's
  endpoint name and order differ from `abel/Link.java:115-120 commentForSvg()`
  (~44 fixtures) and carry the fully-qualified dotted id where the jar writes
  the bare leaf (T2's `.agent-notes/cdd-T2.md`); (2) the classifier comment
  always says `class` regardless of leaf type (~28); (3) couple points are
  named `__assoc0` in comments where the jar writes `apoint<N>`. One
  comment-building site each; small, but touch only after the class buckets
  are closed so the survey stays the score.

- **Parity dashboards cannot show an accepted divergence** (NEW,
  unbriefed) — FILED 2026-09-21 from `class-divergence-drive` T0
  (decision-journal row 4). `oracle/accepted-divergences.json` ids are
  `svg-<type>/<slug>` (the retired `bipudo` entry, D10 of the mission,
  and `tests/unit/scripts/svg-parity.test.ts:314`'s own sample), but
  `scripts/svg-parity-dashboard.ts:161-171` (`ledgerRows`) joins on the
  bare survey slug, so the class dashboard renders the 7 ELK entries as
  `_(none matched)_`; and `scripts/parity-dashboard.ts` (the
  `docs/parity-report.md` generator) has no ledger join at all. Fix:
  match `svg-${f.type}/${f.slug}` (and keep the bare form) in
  `ledgerRows`, then add a "declared" column or ledger section to
  `parity-dashboard.ts` so the exit bar's "0 minus 7" is readable from
  the report. Two scripts + their unit tests; small.

- **`lint-staged` glob cannot stage a `.test.ts` under `plans/`** (NEW,
  unbriefed) — FILED 2026-09-21 from `class-divergence-drive` T0b
  (decision-journal row 2). `.husky/pre-commit` runs typed `eslint --fix`
  on `*.{ts,tsx,mjs,js}`; no tsconfig `include` reaches `plans/`, so a
  `plans/**/*.test.ts` throws the typed-rule `parserOptions` error
  `eslint.config.ts` already documents for `docs-site/**`. Mission tools
  work around it by using `.test.mts`. Fix: either extend the
  `docs-site` carve-out in `eslint.config.ts` to `plans/**`, or narrow
  the `lint-staged` glob to the paths `npm run lint` actually covers.
  One config file; trivial.

- **`activity-emphasize-arrow-atomic-anchor`** (NEW, unbriefed) — FILED
  2026-09-21 from `unknown-bucket-routing-repair` T15
  (decision-journal rows 19-20). The activity emphasize arrowhead's
  anchor is `mid(ct(p1), ct(p2))` over two INDEPENDENTLY Y-compressed
  endpoints (`shapes-of.ts:255-256`, twin in `renderer.ts:172`), where
  upstream evaluates `ct(mid_raw)` once (`Worm.java:174-184` on
  `UGraphicCompressOnXorY.java:55-63,87-120`). `nerete-42-save418
  [22,25]` is the diagnosed 3.5 px collision, recorded in
  `ALLOWED_HARD_OVERLAPS` as a defect, not an exemption. Corpus-wide:
  ~7 files across `layout/**` + `renderer.ts`.

- **Four sequence/timing gaps T9 unmasked** (NEW, unbriefed) — FILED
  2026-09-21 from `unknown-bucket-routing-repair` T15
  (decision-journal row 12). State's honest `Command.confirm`
  narrowing unmasked five fixtures STATE had been drawing empty:
  `CommandStyleImport` (`bomino-39-tipo216`), the note-on-arrow URL
  group (`dolice-60-copi767`), `CommandLinkAnchor` ×2
  (`fojomu-60-cuda302`, `zoturo-25-jima978`), and no timing engine
  (`zeboxu-77-xola056`). Three are sequence ports; the fourth needs a
  timing engine (Phase D1, still todo).

- **Widen the routing/refusal gates' 4096-byte head window** (NEW,
  unbriefed) — FILED 2026-09-21 from `unknown-bucket-routing-repair`
  T15 (decision-journal row 8). 12 `unknown` jar goldens are genuine
  `PSystemError` pages whose signature sits past byte 4096
  (`PSystemError.java:213-231` prepends the Welcome tutorial), so both
  gates and `scripts/pin-corpus-tree-measure.ts` — which all read only
  `HEAD_BYTES` = 4096 — read `jarErrored=false`. Widen `readHead` in
  the gates AND the measure script TOGETHER, never one without the
  other, then re-derive the 12 `jar-error-beyond-head-window` pins.

- **T10's documented activity rendering divergences** (NEW, unbriefed)
  — FILED 2026-09-21 from `unknown-bucket-routing-repair` T15
  (decision-journal row 18). `switch`/`case` reuses `GtileSwitch`, not
  `GtileIfHexagon`; `backward:` is parsed but draws no return-edge
  geometry; a bracket-less partition's "You should use a bracket"
  warning banner is not drawn; `package`/`rectangle`/`card` all share
  `GtilePartition`.

- **`svg-attribute-escaping-audit`** — **EXECUTED + CLOSED 2026-09-19** (10/10 tasks, branch `feat/svg-attribute-escaping-audit` head aa7772e8, UNMERGED; sinks 39→0, two live defects closed with jar bytes; see `plans/svg-attribute-escaping-audit/README.md` "Execution summary") — FILED 2026-09-19 by
  the CodeQL pass (branch `fix/codeql-alerts`). Alert 13 was REAL: an
  unparseable `skinparam backgroundColor` token reached every `fill` raw
  (canvas rect, shell `style`, arrowhead markers, participant boxes). Fixed
  at the skinparam boundary the way upstream does it —
  `resolveColor` now applies `HColorSet#parseColor`'s acceptance set
  (HColorSet.java:78-119) and hands back `getColorOrWhite`'s WHITE
  (`:58-63`) otherwise; oracle-verified against the jar. **What is NOT
  fixed:** the emitter itself never escapes. `grep -rn '[a-z-]="\${' src`
  finds **39 template-literal attribute sinks across 14 files** (15 color),
  and `formatAttrValue` — the declared single point where an attribute
  value becomes text — passes strings through raw; `linkWrap` pre-escapes
  before `attrs` (svg.ts:401-402), so escaping in `formatAttrValue` would
  double-escape until that is removed. The jar escapes once, at DOM
  serialization (`SvgGraphics.java:598/882` + the XML transformer). The
  mission: (1) audit every user-text→attribute path that is not
  regex-restricted to `\w` — `<img:…>` paths, sprite names, `[[url]]`
  targets, creole `<color:…>` — with a probe per path; (2) decide the single
  escape seam (`formatAttrValue` + strip `linkWrap`'s pre-escape, or a
  serializer step) and move the 39 template sinks onto it; (3) a fitness
  test that greps for the template-sink shape and fails on any new one.
  Evidence: `.agent-notes/codeql-2026-09-19.md`.

- **`sequence-self-message-width`** (NEW, unbriefed) — FILED 2026-09-19 from
  a maintainer sample: `Alice -> Bob : hello` then `Alice -> Alice: this is
  snappy isn't it now!`. The self-arrow's own three `<line>`s and polygon
  match the jar to the pixel (32.225/74.225 x, 93/106 y). Two things do not:
  (1) **the next participant's x** — jar `Bob` head at x=174.519, ours
  83.933, because `CommunicationTileSelf#addConstraints`
  (`teoz/CommunicationTileSelf.java:166-180`) does
  `next.getPosC().ensureBiggerThan(getMaxX())` at `:180` — the NEXT
  participant's lifeline is pushed past the self tile's own right extent
  (`getMaxX`, `:272`), which includes the label; the `posA`/`posE`
  self-overflow margin at `:195-225` is the sibling lever already on
  `planning/sequence-next-missions.md`'s carried-forward list; the port's participant sweep ignores self-message
  width entirely. (2) **the label's own width** — jar `textLength=128.294`,
  ours `146.358` for the same 28-char 13px string, while `hello` agrees to
  0.08 px, so one glyph (candidates: `'` or `!`) is mis-measured in the
  width table; `WidthTableMeasurer` before the sequence code. Both are
  single-mechanism; (2) is a measurer fix and may move other suites.
  Evidence: this session's scratchpad `self/s.puml`, jar vs ours.

- **`sequence-participant-background-cascade`** — **EXECUTED 2026-09-19** on
  `fix/sequence-participant-background` (`1452ec2d` fix, re-pin after it):
  default fill, the `skinparam backgroundColor` cascade, the `!theme`/`<style>`
  root override and `participantBackgroundColor<<X>>` all closed with jar
  bytes; ratchet 1072 falls / 0 rises, sum 1163681 -> 1158537. **Still open:**
  the document shell's raw colour name (`background:red` vs the jar's
  `background:#FF0000`), and `transparent` -> `#00000000` vs `fill="none"`
  (`.agent-notes/sequence-participant-background.md`). Original filing: FILED
  2026-09-19, oracle-measured while verifying the above; **RE-DIAGNOSED
  2026-09-19 (same day) after a maintainer screenshot: the DEFAULT is wrong,
  not only the cascade.** Bare `Alice -> Bob : hello` with no skinparam: the
  jar draws every participant head `fill="#E2E2F0"`; this port draws
  `fill="#FFF"`. Measured on all eight kinds (`participant actor boundary
  control entity queue database collections`): jar **18 × `#E2E2F0`**, ours
  **18 × `#FFF`** — the same 18 shapes, so this is fill only, not geometry.
  **Mechanism.** Upstream: each kind's style signature is `root, element,
  sequenceDiagram, <kind>` (`sequencediagram/ParticipantType.java:55-80`);
  `resources/skin/plantuml.skin:197-201` sets
  `participant,actor,boundary,control,entity,queue,database,collections {
  BackgroundColor: var(--grey-blue) }` with `--grey-blue: #e2e2f0` (`:4`);
  `skin/rose/Rose.java:138-150` builds `ComponentRoseParticipant` from those
  styles and `ComponentRoseParticipant.java:82` takes `biColor.getBackColor()`.
  Ours: `sequence-layout-participants.ts#resolveParticipantBackground`
  (`:402-408`) reads `theme.colors.elements[p.type].background`, and the root
  theme (`src/core/theme.ts:334ff`) seeds NO bucket for any of the eight
  kinds, so the fallback `theme.colors.background` — the CANVAS `#FFFFFF` —
  is returned. That single fallback is both defects: white by default, and
  `skinparam backgroundColor red` drags the heads to `#F00` because the canvas
  moved. `resolveParticipantBorder` (`:412-416`) has the same shape and falls
  to `theme.colors.border`; check it against the jar's `#181818` stroke in the
  same pass (it currently matches, so no change expected). The fix belongs at
  the root theme — seed the eight kinds' `background` with the skin's
  `#E2E2F0`, the way `nodeBackground`/`noteBackground` already bake
  `plantuml.skin` values — not at the resolver. Second, smaller gap unchanged:
  the document shell emits the raw color name (`background:red`) where the
  jar emits `HColor#toSvg`'s canonical hex (`background:#FF0000`).
  **Blast radius:** the fill sits on every sequence fixture's heads, so the
  sequence diff-baseline ratchet moves corpus-wide (all falls if correct);
  re-pin ONCE after adjudication per D5, and diff the baseline JSON for any
  rise. Small enough to be a warm-up before `activity-loop-lane-translate`.
  Evidence: `.agent-notes/codeql-2026-09-19.md`; probe renders in this
  session's scratchpad (`bg/k.puml`, eight kinds).

- **`linetype-ortho-routing`** (NEW, unbriefed) — FILED 2026-09-03 while
  reviewing `docs/reclassify-graphviz-issue-17`. **`skinparam linetype
  ortho|polyline` is HALF PORTED**: the per-edge label→xlabel switch is wired
  (`state-dot-graph.ts:238`, `state-composite-edge-label.ts:98`,
  `link-edge-attrs.ts:361`), but the graph-level `splines=ortho;
  forcelabels=true;` is **never emitted at all** — not by
  `svek-dot-emit.ts#graphAttrLines` (`:66-77`), not by
  `graph-layout-build.ts#applyGraphAttrs` (`:34-43`), and `DotInputGraph` has
  no field to carry it. Every ortho/polyline layout therefore runs on
  graphviz's DEFAULT CURVED routing where the jar runs ortho. Upstream:
  `DotStringFactory.java:161-169`, between `searchsize=500;` (`:154`) and
  `rankdir=LR;` (`:171`) — precisely the gap in `graphAttrLines`.
  **Proven by one toggle** on `pavuzo-79-zodu430`'s real captured
  `DotInputGraph`: without it bb=106.581238 / centre=60.7500 / edge2
  xlabel.x=40.5000; with it 108.164568 / 62.3333 / 43.6667 (native:
  108.16 / 62.333 / 43.667). Closes `docs/graphviz-issues` 17 (its downstream
  symptom, ~0.002px expected residual) and 03 (the un-consumed fix, now
  un-checked in `TRACKER.md`), and unblocks 16's `pavuzo-79-zodu430` row.
  **Blast radius, measured:** 8 cached oracle fixtures carry `splines=` in
  their jar DOT — class `bujedi-30-cize673`, `dimisi-54-dula946`,
  `gamevo-26-runo973`, `jakapi-64-tine258`, `kuxato-79-muno809`; component
  `zosaxo-93-nici652`; state `kejabo-83-vinu490`, `pavuzo-79-zodu430` — plus
  21 unclassified corpus fixtures (class 18, sequence 3). Mechanism verified
  end-to-end on `pavuzo` only; the other 7 share the identical missing code
  path but their numeric effect is UNMEASURED, and ortho routing moves every
  edge on a fixture, so pin before/after. Also add a `splines`/`linetype`
  assertion to `tests/oracle/svek-dot.ts` — it has zero such tokens today and
  is structurally blind to this gap, which is how the state suite reads
  "DOT EQUAL 266/268" with materially different routing. Full artifact:
  `.agent-notes/gvi17-splines-never-emitted.md`.

- **`activity-nested-split-geometry`** (NEW, unbriefed) — FILED 2026-09-03
  by `activity-element-granularity` T1, measured. `nexitu-74-luga914`
  (nested `split`/`split again`) renders **504×380** here against **169×193**
  in the jar — ~3x too wide, 2x too tall. No skinparam, note or swimlane
  involved; pure nested-split sizing. Upstream `Ftile` not yet located
  (likely `activitydiagram3/ftile/vertical/` or a `FtileSplit`-family
  class). Most severe of the four filed alongside it by ratio — probably
  the first to pick up. Full evidence: `.agent-notes/aeg-T1-8-exceptions.md`.

- **`activity-swimlane-rendering`** — **EXECUTED + CLOSED 2026-09-09**
  (8/8 tasks, branch `feat/activity-swimlane-rendering`, baseline
  `ac03ad31`). Aggregate `weightedScore` 52563 -> **48291 (−8.13%)**;
  `svg/g[][childCount]` 24911 -> 19771 (47.4% -> 40.9%); the 60 swimlane
  fixtures 18419 -> 14147 (−23.2%); 57 fell, 2 rose with a named mechanism
  (`decudi-92-bisu741`, `maketa-43-juja264` — the `ACTION_MIN_WIDTH = 120`
  floor below), 208 no-lane fixtures byte-identical. Ours now draws
  `n + 1` dividers (195, equal to the jar's 195), a transparent band of the
  MEASURED title height, titles centred over the lane content with no
  `text-anchor`, drawn last, in the jar's document order — and nothing at
  all for a single lane (`Swimlanes.java:253,275`). Nodes are placed in
  their lanes (`Swimlanes.java:396-434` ported over our own geometry, D1).
  Full scoring in `plans/activity-swimlane-rendering/README.md` (Close-out).
  **Premise corrected during execution:** the band-fill key is
  `SwimlaneTitleBackgroundColor` (`FromSkinparamToStyle.java:160`);
  `SwimlaneHeaderBackgroundColor` does not exist upstream (D4 amended; the
  local spelling is kept as an alias). Follow-ons it filed, each measured,
  are the `activity-swimlane-*` bullets below `activity-swimlane-line-
  thickness`. The brief's pre-execution amendment follows, unedited.

  Brief at `plans/activity-swimlane-rendering/README.md`: 8 tasks over 8
  batches, branch `feat/activity-swimlane-rendering`, baseline `ac03ad31`.

  **The filing below understates it in two measured ways.** (1) "All four
  swimlane skinparams unwired (grepped, zero matches)" is wrong:
  `SwimlaneBorderColor` IS parsed, aliased to
  `swimlaneheaderbackgroundcolor` (`skinparam-key-handlers-table-b.ts
  :259-261`) and read by nobody — the parsed-but-dead variant
  `sizer-renderer-parity.md` names. The other three are genuinely absent.
  (2) It is not only a visual model: **nodes are never placed into lanes at
  all.** `ast.ts` carries `swimlane?: string` on every node kind and no live
  tile reads it; `walkTile` lays one column and lane geometry is a
  decorative overlay. On `pakema-21-xema183` our `:b;` sits on the lane-2
  boundary at x=132 where the jar puts it at x=201.469, inside lane B.
  Lane widths are `max(120, root.width / n)` against the jar's
  content-fitted 38.338 / 310.9.

  Upstream located (the filing says "not yet"): `ftile/Swimlanes.java`
  (`:285-315` titles and band height, `:357-377` band rect and
  `CenteredText`, `:379-395` `computeDrawingWidths`) and
  `ftile/LaneDivider.java:55-100`. Closes
  `activity-swimlane-line-thickness` (51 of the 143 remaining
  `line/@stroke-width` units) as a side effect of T6.

  Original filing follows, unedited per this file's amend-don't-rewrite
  convention:

- **`activity-swimlane-rendering`** (NEW, unbriefed) — FILED 2026-09-03 by
  `activity-element-granularity` T1, measured. Ours draws swimlanes as a
  boxed table HEADER (`SWIMLANE_HEADER_H`,
  `src/diagrams/activity/renderer.ts:203`) with bold black titles inside;
  the jar draws thin colored divider `<line>`s (respecting
  `SwimlaneBorderColor`/`SwimlaneBorderThickness`) with floating titles
  above each lane (respecting `SwimlaneTitleFontColor`/
  `SwimlaneTitleFontSize`) — a different visual model, not a sizing bug.
  All four swimlane skinparams are entirely unwired (grepped, zero
  matches). Upstream `Ftile` not yet located. Largest of the four filed
  here — likely its own multi-task mission. Full evidence:
  `.agent-notes/aeg-T1-8-exceptions.md`.

- **`activity-diamond-font-skinparams`** — **PARTIALLY RESOLVED
  2026-09-08 by `activity-style-defaults` T1/T7, re-scoped with a
  mechanism.** What now works: the FLAT spelling `skinparam DiamondFontSize
  40` resolves end to end, because T1 added `diamond` to
  `ELEMENT_BUCKET_SNAMES` and `matchElementFontSizeKey` splits the key into
  `diamond` + `fontsize` (asserted in
  `tests/unit/core/skinparam-element-buckets.test.ts`). So does the modern
  `<style> activityDiagram { diamond { FontSize N } }` selector, which T1's
  D3a wired. **What remains, with its mechanism:** the BLOCK-NESTED spelling
  `skinparam activity { DiamondFontSize 40 }` still does not, and the reason
  is key normalization rather than the bucket — the preprocessor prefixes a
  block-form key with its block name, producing `activitydiamondfontsize`
  (probed, not inferred), whose sname slice is `activitydiamond`, which is
  not a bucket SName and is dropped. Fixing it means teaching the key
  matcher that a `<block><Sub>FontSize` key names the SUB-element, not a
  compound one — that is `skinparam-element-buckets.ts` /
  `skinparam-key-normalize.ts` work touching every diagram type, which is
  why it was NOT folded into a mission whose D3 deliberately bounded its own
  blast radius. `dozaxu-98-xetu961` (the filed fixture) now renders 212×292
  against the jar's 467×301, with `activity { FontSize 30 }` correctly
  applied and `DiamondFontSize 40` still not. Its unrendered `YES`/`no`
  branch labels are a separate gap again.

  Original filing follows, unedited per this file's amend-don't-rewrite
  convention:

- **`activity-diamond-font-skinparams`** (NEW, unbriefed) — FILED
  2026-09-03 by `activity-element-granularity` T1, measured.
  `DiamondFontSize`/activity `FontSize` skinparams are unwired (grepped,
  zero matches for `DiamondFontSize`) where `arrowFontSize` already IS
  (`src/core/skinparam-key-handlers.ts:139`) — the general mechanism
  exists, this one key was never added to it. `dozaxu-98-xetu961`
  (`DiamondFontSize 40`) renders 212px wide against the jar's 467px.
  Likely short and mechanical once upstream's `SkinParam` key and its
  diamond-`Ftile` consumer are located. Full evidence:
  `.agent-notes/aeg-T1-8-exceptions.md`.

- **`activity-note-opale-attachment`** — DONE 2026-10-03 by add2 T3g (note wraps its
  preceding tile, `FtileWithNoteOpale`); remainder in add2's Open -> add3. FILED 2026-09-19
  from a maintainer sample (`:Transfer Phase;` + `note right ... end note`
  + `:Termination Phase;`). The jar attaches a note to its instruction
  (`FtileFactoryDelegatorAddNote` -> `FtileWithNoteOpale`, 255 lines, and
  `FtileWithNotes`, 226): the tile's own width becomes instruction + note,
  the note is an OPALE callout (`Opale` shape with a pointer aimed at the
  instruction, `M144.05,105 L144.05,119 L124.05,123 L144.05,127 ...`),
  fill `--note-background: #FEFFDD` (`plantuml.skin:3,322-324`), and NO
  link is drawn. This port models the note as a sibling node in the flow:
  a full-width plain note box BETWEEN the two actions (jar canvas 370x255,
  ours 395x305), one extra `<line>`+`<polygon>` (5 vs 4), fill `#FEFECE`
  (the legacy ColorParam yellow, not the skin's), text at x=18 vs 150.05.
  Blast radius: 51 of 373 baseline rows carry a `note`, 66 of 452 corpus.
  Absorbs four filings: `activity-note-sibling-links`,
  `activity-note-width-overscan`, `activity-note-after-terminal`, and the
  note half of `activity-embedded-diagram-labels`. Distinct mechanism from
  `activity-loop-lane-translate` (no lanes, no loop); a mission of its own.
  Our note code: `tiles/gtile-note.ts`, `tile-layout.ts` (sibling
  modelling), `tile-coordinates.ts`. Evidence: this session's scratchpad
  `note/n.puml`, jar vs ours.

- **`activity-note-after-terminal`** (NEW, unbriefed) — FILED 2026-09-03 by
  `activity-element-granularity` T1, measured. A note attached to a `stop`
  (or via `note right` near a `break`) is laid out as FLOW HEIGHT below the
  terminal node here; the jar positions it as a floating side-annotation
  beside the node with no vertical cost. `cujoni-21-somi079` gains ~50px of
  spurious height. Upstream's note-on-terminal `Ftile` not yet located
  (likely `FtileWithNoteOpale` or similar under `activitydiagram3/ftile/`).
  Full evidence: `.agent-notes/aeg-T1-8-exceptions.md`.

- **`activity-embedded-diagram-labels`** (NEW, unbriefed) — FILED
  2026-09-03 by `activity-element-granularity` T3, measured.
  `bozido-07-geze049`'s label embeds FOUR sub-diagrams via creole's
  `{{wbs}}`/`{{mindmap}}`/`{{salt}}`/`{{gantt}}` syntax; ours collapses the
  whole region to 23 flat text lines (canvas 690px tall) where the jar
  renders compact nested diagrams (419px). Exotic, separate creole
  feature — not investigated further. Full evidence:
  `.agent-notes/aeg-T1-8-exceptions.md` (T3 addendum).

- **`activity-note-width-overscan`** (NEW, unbriefed) — FILED 2026-09-03 by
  `activity-element-granularity` T3, measured. `vubolo-48-cubu499` (two
  notes on action nodes, one explicitly testing "overscan") renders 171px
  too wide (522 vs jar's 351). May share a mechanism with
  `activity-note-after-terminal` above (both are note sizing) or may be a
  sibling defect — not distinguished. Full evidence:
  `.agent-notes/aeg-T1-8-exceptions.md` (T3 addendum).

- **`activity-canvas-bounds`** — **CLOSED 2026-09-08**, on
  `fix/activity-canvas-bounds`. Found while investigating
  `activity-canvas-margin` below, which turned out to be mis-premised.
  `assignCoordinates` (`layout/tile-coordinates.ts`) returns three geometry
  arrays — `nodes`, `edges` and `swimlanes` — and `renderActivity` draws all
  three, but its `maxX`/`maxY` bounds consulted only the first two. **32 of
  the 268 baselined fixtures drew OUTSIDE their own viewport**, by up to
  216px (`pakema-21-xema183`: lanes to x=252 inside a `totalWidth` of 144).
  Now 0. 34 canvas widths moved, **28 closer** to the jar and 6 further —
  the 6 are fixtures where `SWIMLANE_MIN_WIDTH = 120` forces lanes wider
  than the jar's content-fitted ones, which is `activity-swimlane-rendering`
  again, not this. Aggregate `weightedScore` moved only **52565 → 52563**:
  the comparator charges `svg/@width` one unit whether the number is
  slightly or catastrophically wrong, which is precisely why the defect was
  invisible for so long. Pinned by
  `tests/diagrams/activity/layout/canvas-bounds.test.ts`, which asserts
  containment directly and was verified to FAIL without the fix.

- **`activity-canvas-margin`** — **RE-FILED 2026-09-08; the original
  premise is FALSE and is corrected here.** The 2026-09-08 filing said "the
  jar's 16" and proposed retuning `LAYOUT_MARGIN = 12`. Both halves are
  wrong.

  **Upstream's margin is 10, not 16.** `ActivityDiagram3 extends
  TitledDiagram`, and `TitledDiagram#getDefaultMargins()` returns
  `ClockwiseTopRightBottomLeft.same(10)` (`TitledDiagram.java:275`;
  `AbstractDiagram.java:231` is the `same(0)` base it overrides).
  `ActivityDiagram3` declares no override of its own. The 16 in the original
  filing was read off a golden — retuning to it would have been fitting, at
  the wrong number.

  **And it is not one constant.** Ink offsets measured across all 268
  goldens: left `16`×123 / `20`×56 / `25`×40; top `15`×139 / `17.5`×52 /
  `16`×50; bottom `20`×134 / `20.5`×44 / `21`×33. Ours is a flat **12** on
  every side (left ×195, top ×187, bottom ×187). So the residual is the gap
  between upstream's `same(10)` document margin and whatever its FTile
  bounding box includes that we do not model — a structural question, not a
  constant to retune. **Do not open this as a one-line change.** The real
  first task is to read what `UgDiagram.java:145`'s `.margin(...)` is
  applied TO, and what the activity FTile's own bounds contain beyond the
  drawn ink.

  Original filing follows, unedited per this file's amend-don't-rewrite
  convention, and is superseded by the two paragraphs above:

- **`activity-canvas-margin`** (NEW, unbriefed) — FILED 2026-09-08 by
  `activity-style-defaults` T4, measured. `LAYOUT_MARGIN = 12`
  (`src/diagrams/activity/activity-layout-constants.ts`) against the jar's
  16: every activity rect sits at `x=12,y=12` where the jar puts it at
  `16,16`, and the canvas is short by the difference. Invisible before this
  mission because the boxes were themselves too tall; now that
  `activityBoxHeight` derives the box exactly, the margin is what remains,
  and it is why the corpus flipped from systematically TOO TALL
  (shorter=154 / taller=105) to systematically TOO SHORT (shorter=198 /
  taller=69). It is the mechanism behind all 14 pins T4 adopted upward.
  Looks like one constant, but confirm against the jar's own layout margin
  rather than the observed 16 — CLAUDE.md forbids fitting. Full evidence:
  `plans/activity-style-defaults/decision-journal.md` (T4 rows),
  `.agent-notes/asd-T7.md`.

- **`activity-swimlane-line-thickness`** — **RESOLVED 2026-09-09 by
  `activity-swimlane-rendering` T6.** The dividers now draw at
  `swimlaneBorderThickness(theme)` (1.5 by default, `plantuml.skin:312`,
  `LaneDivider.java:87-97`) and the header separator the jar never drew is
  gone; the re-pinned style census carries one `1.5` per divider on every
  multi-lane fixture. Original filing follows, unedited.

  FILED 2026-09-08 by `activity-style-defaults` T7, measured. The swimlane
  divider and header-separator lines (`src/diagrams/activity/renderer.ts`)
  draw a hardcoded `strokeWidth: 1` where `swimlane { LineThickness 1.5 }`
  (`plantuml.skin:312`, resolved by `ftile/Swimlanes.java:127` and
  `ftile/LaneDivider.java:72`) says 1.5. `swimlaneLineThickness` already
  exists in `activity-style-defaults.ts` and returns the right value — the
  call site was deliberately not changed, because [D7] scoped T6 to the
  swimlane FONT and forbade touching the visual model. **51 of the 143
  remaining `line/@stroke-width` residual units.** Likely one line; pair it
  with `activity-swimlane-rendering` if that runs first, since the
  divider-vs-boxed-header model may move the call site anyway.

- **`activity-swimlane-width-skinparam`** (NEW, unbriefed) — FILED
  2026-09-09 by `activity-swimlane-rendering` T4, measured. `skinparam
  swimlaneWidth N` / `same` (`skin/SkinParam.java:1121-1130`; `same` is the
  sentinel `ISkinParam.SWIMLANE_WIDTH_SAME = -1`, `style/ISkinParam.java:71`,
  resolved to the max content width at `Swimlanes.java:399-403`) is NOT
  parsed by the port. The width arithmetic already takes it as the `min`
  parameter of `swimlane-context.ts#computeLaneWidths` with upstream's
  semantics; only the key is missing (a `src/core` handler + one call site
  in `layout/swimlane-placement.ts`). Two corpus fixtures use it:
  `nikinu-06-sace939` (`swimlaneWidth 400`, jar lane 0 at x=33) and
  `cemipu-87-dinu624` (`width same` inside `skinparam swimlane { }` — also
  needs the block spelling routed). Small; pairs with the
  `SwimlaneTitleFontName`/`FontStyle` keys `addConFont("SwimlaneTitle", …)`
  (`FromSkinparamToStyle.java:159`) also yields, which T1 left unwired.

- **`activity-swimlane-composite-lane`** (NEW, unbriefed) — FILED 2026-09-09
  by `activity-swimlane-rendering` T3/T5, verified empirically. A
  composite node's recorded `swimlane` is whichever lane was active at the
  END of its construct: `if-dispatch.ts#tryIf` evaluates
  `swimlaneSpread(ctx)` after the branches are parsed. Upstream's
  `getSwimlaneIn` for an `if` is the lane its diamond was declared in
  (`Swimable.java`). T5 places a composite's diamonds in the recorded lane
  knowingly, so an `if` whose branches switch lanes puts its diamond in
  the wrong lane. Parser fix plus a placement re-check; author fixtures
  (no corpus fixture isolates it — the corpus ones mix it with the
  `ACTION_MIN_WIDTH` residual below).

- **`activity-swimlane-cross-edge-y`** (NEW, unbriefed) — FILED 2026-09-09
  by `activity-swimlane-rendering` T5, measured. A cross-lane edge's
  horizontal jog is at `(p1.y + p2.y) / 2`
  (`vcompact/ConnectionVerticalDown.java:87-100`, ported) but upstream
  computes it on the PRE-compression geometry, where
  `FtileFactoryDelegatorAssembly#assembly` inserts a 35px spacer
  (`vcompact/FtileFactoryDelegatorAssembly.java:58-65`) that
  `CompressionXorYBuilder` ON_Y later removes; our fixed `NODE_MARGIN_Y =
  20` has no such phase, so the jog lands 5px lower than the jar's on
  `pakema-21-xema183` / `patagi-39-jone354`. Also the `line/@x1..y2`
  families ROSE 2350 -> 2696 each in this mission: the `n + 1` dividers now
  pair positionally with jar lines whose coordinates differ by the block
  origin (ours `LAYOUT_MARGIN = 12`, the jar's ink starts at 20 for a
  10 margin — `activity-canvas-bounds`). One mechanism, two symptoms; not
  a swimlane defect. Note also that edge LABELS are not yet counted in a
  lane's content extent (`LimitFinder` sees them upstream) — a residual in
  `swimlane-placement.ts`, no corpus fixture isolates it.

- **`activity-swimlane-hyperlink-title`** (NEW, unbriefed) — FILED
  2026-09-09 by `activity-swimlane-rendering` T0/T7, measured. A lane title
  carrying a creole link (`|[[www.plantuml.com First actor]] |`,
  `nesozi-09-zezu092`) is three `<text>` elements inside an `<a>` in the
  jar and one plain `<text>` here: post-mission census totals are 138
  title texts (ours) vs 139 (jar), this one fixture. The creole title path
  (`Display.create9`, `Swimlanes.java:285-293`) is the renderer's own
  creole seam; small.

- **`activity-min-box-width`** — **EXECUTED and CLOSED 2026-09-09**, 7 of 7
  (+ two `fix(amb-T4)` commits), branch `feat/activity-min-box-width`,
  unmerged at close. Aggregate **48291 -> 43977 (−8.93%)**, 263 fell, 1
  rose with a named mechanism (`simuti-16-lece058` 217 -> 219). Families:
  `rect/@width` 822 -> 166, `text/@text-anchor` 1253 -> **0**, `text/@fill`
  1288 -> 8, `rect/@stroke-width` 846 -> 53; `text/@x` 1449 -> 1447 only,
  because every activity x carries the 4 px root-margin offset
  (`activity-canvas-margin`, below) — the new text census's INSET histogram
  is the instrument that shows placement is right (ours `10` on 906 of 917
  boxed texts, jar 914 of 930). D3/D4 were amended mid-mission (a theme's
  `root { FontColor / LineThickness }` beats the skin, `StyleStorage.java
  :102-116`; flagged for review). Sibling suites unmoved (23 files / 2167
  passed at `8aad71eb` and at HEAD). Close-out and follow-ons in
  `plans/activity-min-box-width/README.md`; notes in `.agent-notes/amb-T6.md`.
  Follow-ons filed here, each measured at HEAD:

  - **`activity-split-connector-float-equality`** — **RESOLVED 2026-09-10 by
    `activity-parallel-connectors`** (executed the same day, 7 of 7 tasks, on
    `feat/activity-parallel-connectors`, unmerged at close). Aggregate
    **43977 -> 42511 (−3.33%)**, the 32 split/fork fixtures **8218 -> 6752
    (−17.84%)**; only those 32 moved (29 fell, 2 rose with journaled
    mechanisms: `bixefi-77-moki051` 181 -> 220, `gesogi-81-xoma900` 242 -> 248).
    Zero zero-length segments; `childCount` on the subset 3733 -> 2116; the
    fork bar is the jar's 6-high `#555` rounded block and the split its
    1.5-high thin line; branches are margined 14 / centred in `maxH + 40`;
    cross-lane parallel connectors jog at `+4` / `−14`. D5 amended
    mid-mission (the fork's join is unconditional, only a split becomes
    `FtileKilled`; flagged). Sibling suites unmoved (23 files / 2167 passed at
    `b7c293c6` and at HEAD). Close-out in
    `plans/activity-parallel-connectors/README.md`; notes in
    `.agent-notes/apc-T6.md`. Follow-ons filed here, each measured at HEAD:

    - **`activity-klimt-compress` (C2)** — **EXECUTED + CLOSED 2026-09-10**
      (`plans/activity-klimt-compress/README.md`, 7 tasks, branch
      `feat/activity-klimt-compress`; halted once at T5 on stop 11 and
      resumed after the human amended it — the jar moves X-skipped heads
      and `CenteredText` titles by design, so the invariant is "no new
      overlap between two shapes that both occupy on the moved axis").
      Landed: `ArrowsRegular` as the shared head; `Slot`/`SlotSet`/
      `CompressionTransform`; `shapesOf` + a line-for-line `SlotFinder`
      with the bar-end, hexagon-while, divider and title-band
      reservations; `compressGeometry` ON_X then ON_Y wired into
      `assignCoordinatesFull`. Result: `zizaki` bar 103.4, `simuti`
      branches 10 apart, `bixefi` lane 3 158.175 — the jar's numbers
      exactly; mean |ours − jar| on the 32 fork/split fixtures `rect@x`
      57.65 → 22.04 px, `svg@width` 106.72 → 38.56, `text@x` 95.04 →
      38.57; `removed` x 5827 (85 fixtures) / y 2117 (160). The gated
      `weightedScore` went UP, 42511 → 52954, entirely at T1: heads now
      pair per index (8 diffs each instead of one count mismatch) and
      every tip stays offset by the unported root margin, so the score is
      blind to the convergence (`.agent-notes/akc-T6.md`). Filed below:
      `ArrowsTriangle`, the edge-label width approximation, the in-branch
      vertical pitch, the off-canvas arrowhead on `bideta`. Original
      filing: port `klimt/compress`
      (`CompressionXorYBuilder`, `SlotFinder`, `SlotSet`,
      `CompressionTransform`, `PiecewiseAffineTransform`,
      `UGraphicCompressOnXorY`, ~1185 lines) and the drawing-interception
      seam it needs (`ActivityDiagram3.java:209-210` wraps the whole
      ftile draw; `ignoreForCompressionOnX` on the bar rect,
      `FtileBlackBlock.java:101`). Collects: the inter-branch packing
      (ours 28 = `14 + 14` per gap, `AbstractParallelFtilesBuilder.java
      :130`; the jar shows 10 after `smaller(5.0)`, `CompressionXorYBuilder
      .java:56-60` — exactly 18 px per gap on `simuti-16-lece058`, and every
      `rect[]/@x`, `text[]/@x`, `line[]/@x1/@x2`, `svg/@width` right of the
      first gap on every multi-branch fixture) and the lane-clipped bar
      width in swimlane goldens (`bixefi`: jar bar `w=99.35` in lane 1 vs
      ours `Σ slots`). Largest remaining activity family after this mission
      is still `childCount` (18038 of 42511); the x families are ~6.4% each.
    - **`activity-arrows-triangle`** — FILED 2026-09-10 by
      `activity-klimt-compress` T1. `SkinParam.java:1305-1308` returns
      `ArrowsTriangle` (3 points) under `strictUmlStyle()`; ours always
      draws `ArrowsRegular`. Exactly the corpus's three `skinparam style
      strictuml` fixtures: `perate-09-gale335` 161 → 126, `ribapo-84-
      xudu593` 161 → 126, `rarodo-65-fudu505` 20 → 16 — they FELL at T1
      only because a 4-vs-3 count mismatch short-circuits the comparator;
      the true residual is every head on them.
    - **`activity-edge-label-width`** — FILED 2026-09-10 by
      `activity-klimt-compress` T3. `renderer.ts#renderEdgeLabel` sizes a
      label pill as `label.length × 0.6 × size` while the slot finder
      measures the same label with the bounder (`TextLimitFinder.java:
      82-90`); the two disagree by the bounder's per-glyph widths on every
      labelled edge. Weight: the `rect[]/@width` of label pills on
      labelled-edge fixtures (unmeasured; `text[]/@textLength` 1280
      aggregate is the neighbouring family).
    - **`activity-branch-vertical-pitch`** — FILED 2026-09-10 by
      `activity-klimt-compress` T0. Stacked actions inside a fork branch
      sit 52 apart in ours and 67 in the jar (`zizaki-04-guvi945`: gap 20
      vs 35), a `FtileForkInner`/`FtileAssemblySimple` spacing this mission
      did not touch; Y compression cannot close it because the arrowheads
      fill our 20-px gaps. Weight on `zizaki`: ≤ 33 of 121 (`rect[]/@y` 7,
      `line[]/@y1`/`@y2` 7 + 7, `text[]/@y` 5, part of `polygon`).
    - **`activity-off-canvas-arrowhead`** — FILED 2026-09-10 by
      `activity-klimt-compress` T6. `bideta-97-cezo697` (a laned `if` whose
      `then` branch is empty and whose `else` moves to the FIRST lane)
      routes an edge to `x = −6.32`: its arrowhead polygon spans
      `[−10.32, −0.32]`, left of the canvas (`LAYOUT_MARGIN` 12), so the
      compress pass finds a 12.32-px gap before the band's left reservation
      and shifts the whole block 2.32 px left. `canvas-bounds.test.ts`
      asserts containment of nodes/lanes, not edge points. One fixture
      measured; grep the corpus for `points="-` before scoping.
    - **`activity-fork-split-lane-capture`** — **DONE 2026-09-15** as
      `activity-lane-capture` (widened to if/while/repeat/fork/split; brief
      `plans/activity-lane-capture/`). Aggregate 52954 -> 52673, the 30
      affected fixtures 8950 -> 8669; 22 fell, 8 rose (all journaled);
      `--lanes` mismatches 53 -> 36; `ALLOWED_NEW_OVERLAPS` 7 -> 9, every
      entry attributed (the "fixing it should empty that pin list" premise
      below was disproved). Original filing, kept for history:
      `src/diagrams/activity/
      node-dispatch.ts:261` (fork) and `:291` (split) build the node with
      `...swimlaneSpread(ctx)` AFTER the branches have parsed, so the
      fork/split's `swimlane` is the LAST branch's lane, not the lane
      current at `fork`/`split` (`InstructionFork.java:89`,
      `InstructionSplit.java` ctor). The top bar and every same-lane
      classification of the in-connectors use it. A throwaway
      capture-before-parse edit at T3 moved the aggregate 42500 -> 42519
      (+19): `bixefi` 220 -> 119, `tobajo` 774 -> 725, `sopape` 96 -> 73,
      `racana` 240 -> 217 fell; `jevoce` 369 -> 599 rose (its cross-lane
      in-edges re-route from the start lane — mechanism unread). Needs the
      parser in its write-set and `jevoce` diagnosed first. Since
      `activity-klimt-compress` (2026-09-10) it is also what makes the
      compress pass collapse both cross-lane elbows of `bixefi`, `bugaja`,
      `racana`, `tobajo` onto one point (the 7 pinned allowed overlaps in
      `tests/diagrams/activity/layout/compress/invariant.test.ts`) and
      spill `maketa`'s lane-1 title; fixing it should empty that pin list.
    - **`activity-repeat-entry-diamond`** — upstream draws `diamond1` when
      `entry == null` and, when `swimlane != swimlaneOut`, a
      `ConnectionBackComplex1` snake from `diamond2` back to it
      (`ftile/vcompact/FtileRepeat.java:135-136,188-196,333-402`); our live
      `GtileRepeat` has no entry diamond (`tiles/gtile-repeat.ts:32`).
      Slugs: `becanu-19-diti597`, `givanu-33-kire967`, `kasadu-53-tuki533`,
      `kudedo-31-pafi082`, `mafete-03-rapa918`, `manata-12-rido730`
      (`kudedo` +2 at alc-T5 is this gap).
    - **`activity-repeat-backward`** — `backward:` is unparsed; upstream
      captures a third repeat lane there (`ActivityDiagram3.java:382`,
      `InstructionRepeat.java:124-127`). `GtileRepeat.backwardBody` stays
      unfed.
    - **`activity-repeat-swimlane-in-from-body`** — `FtileRepeat#getSwimlaneIn`
      returns the BODY's in-lane (`FtileRepeat.java:101-103`); ours returns
      the opener. Differs only when a lane switch follows `repeat`:
      `bumaca-51-kece901`, `rujuxa-07-neco067`, `sadovu-51-fata536`,
      `zinelo-77-losu727`. Entangled with the entry diamond above.
    - ~~**`activity-split-connector-draw-order`**~~ — **DONE 2026-09-15**
      as `activity-edge-draw-order` (widened to both draw-order rules).
      Aggregate **52673 -> 52067 (-606)** over the 268 baseline fixtures:
      rule (b) swimlane pass order -606+11 = **-595** over 36 fixtures, rule
      (a) parallel connector order **-11** over 2. The alc-T7 sizing above
      (`racana` +96, `gugala` +22, `nupose`/`roboja` +4, `judatu` +2) was
      measured BEFORE rule (b) and did not survive it: with (b) landed, (a)
      moves only `gevaxi` -5 and `jupivo` -6, and `misiji`'s +32 is absorbed
      entirely. `ParallelBuilderFork` was checked and shares the shape (D4).
      Brief `plans/activity-edge-draw-order/`.
    - **`activity-snake-merge`** — D5 of `activity-edge-draw-order`, filed
      with its evidence rather than its hypothesis. `UGraphicForSnake
      #addPendingSnake` merges a new Snake into an earlier pending one and
      keeps the EARLIER slot (`svek/UGraphicForSnake.java:146-156`); `flushUg`
      also strips an arrowhead via `removeEndDecorationIfTouches`
      (`:158-165`, `:81-88`). Both hinge on `Snake#merge` returning non-null
      only when the two snakes share an endpoint to within 0.001
      (`ftile/Snake.java:299-327`, the gate at `:312`). **Measured across
      seven fixtures: our edges have ZERO touching pairs, so that
      precondition is not satisfiable by our edge set even in principle**, and
      jar arrowheads equal our edge count on 6 of 7. Merging explains none of
      the present residual — the real count gap runs the other way (the jar
      draws 34 `<line>`s where we draw 28 segments on `racana`, i.e. `Worm`
      splits a route into more pieces than our `routeEdge`, and merging can
      only REDUCE). File it as a faithfulness port, not a fix for a known
      symptom. Evidence: `.agent-notes/aedo-T1.md` Q3.
    - ~~**`activity-if-connector-draw-order`**~~ — **SUPERSEDED 2026-09-16 by
      `activity-if-tile-port`** (`plans/activity-if-tile-port/`, branch
      `feat/activity-if-tile-port`). The premise below was wrong: the live `if`
      emitted ONE diamond and only `diamond -> branch` edges (`tileIf` passed a
      null merge; `if-merge` rendered `''`), so there was no connector order to
      fix. The port landed all three jar builders (`FtileIfWithLinks`,
      `FtileIfDown`, `FtileIfLongHorizontal`) with their conns-list order, the
      sibling-link-after-both-endpoints rule, and the top-down `left`
      alignment. Aggregate **52067 -> 49647** over 268; the with-links
      templates match the jar's element counts exactly. Original filing kept
      for the record: D7 of
      `activity-edge-draw-order`. `FtileIfLongHorizontal.java:203-257`
      appends, per branch, a `ConnectionVerticalIn` then `ConnectionVerticalOut`
      (`:226-227`), then the inter-diamond horizontals (`:231-238`), then the
      if's OWN entry connector `ConnectionIn` (`:239`), then
      `ConnectionLastElseIn`/`Out` (`:249-250`) and an optional
      `ConnectionHline` (`:254`); `FtileIfDown.java:135-157` has the same
      shape. Our per-branch in/out pairing agrees, but the if's ENTRY edge is
      emitted by the enclosing `gtile-top-down` sibling loop
      (`tile-coordinates.ts:166-180`) BEFORE the if's internals, where the jar
      appends it AFTER every branch connector. Measured on
      `cemipu-87-dinu624`: 42 drawn elements vs the jar's 46, (tag,lane)
      positional agreement **17/42**. Evidence: `.agent-notes/aedo-T1.md` Q4.
    - **`activity-repeat-connector-draw-order`** — D7 of
      `activity-edge-draw-order`. `FtileRepeat.java:172-204` is
      `ConnectionIn`, then the backward family, then `ConnectionOut` last.
      Ours pushes the body->condition edge BEFORE walking the condition tile
      (`tile-coordinates.ts:252-261`, then `walkTile(condition, ...)` at
      `:262`) — an edge emitted between two node emissions. Harmless to output
      today because the renderer re-groups nodes and edges, but a real
      structural divergence from `FtileWithConnection.drawU`
      (`FtileWithConnection.java:69-74`), leaving the repeat's edge run
      ordered by our walk rather than the jar's conns list. `while` was
      checked in the same pass and AGREES (`FtileWhile.java:151-168`) — no
      work there. Evidence: `.agent-notes/aedo-T1.md` Q4.
      **Widened 2026-09-16 by `activity-if-tile-port` (D6 amendment):** the
      live repeat back-edge draws NO mid-arrow while the jar's golden does
      (`Snake#emphasizeDirection(Direction.UP)`, arrow on the first UP
      segment, `Worm.java:138-139,178-183`; `biguku-39-voxu233`). The renderer
      now supports `ActivityEdgeGeo.emphasize`; setting `emphasize: 'up'` in
      `tile-coordinates.ts`'s repeat case adds one polygon on 43 baseline
      repeat fixtures — do it here, not in an if mission. Also: the repeat and
      while walkers still centre their children by `width/2` where the jar
      aligns on `left` (see `activity-while-repeat-left-alignment`).
    - ~~**`activity-while-repeat-left-alignment`**~~ — **DONE 2026-09-16
      (mission-index G5-awrl), 3 of 3**, branch
      `feat/activity-while-repeat-left-alignment` (unmerged). `GtileWhile`
      and `GtileRepeat` now compute the jar's merged `left` and place each
      child at `left - child.left` (`FtileWhile.java:584,593,621-641`;
      `FtileRepeat.java:696-699,730-765,767-786`). Diagonal scan over the
      268 baseline fixtures **19 -> 0**; 21 fixtures moved (5 while + 16
      repeat, every one a loop with an asymmetric child, plus one float-tie
      flip), nothing symmetric moved; aggregate 49647 -> 49658 (two rises,
      `tobajo` +10 and `jupoxe` +1, each with its mechanism in the journal
      -- a coincidental positional match traded for a vertical edge, and a
      2 px klimt-compression shift). Original filing: `GtileTopDown` aligned
      siblings on their in/out x but `walk-while-branch.ts` and the
      `'gtile-repeat'` walker case still centred header/body/condition by
      `width/2`; 19 baseline fixtures drew a diagonal segment.
    - **`activity-loop-gutters`** — **DONE 2026-09-16 by `activity-loop-tile-port`** (T3 `adf84310` while: `left = geo.left + 24`, `width = geo.w + 36`, `height = geo.h + 48`; T5 `bc2c4194` repeat: `max(left + right, 24) + 24`, `height = d1.h + body.h + d2.h + 96`; `BACK_EDGE_MARGIN` deleted; `tobajo`'s 5.991 px residual is now the `drawTranslate` class below). Original filing: filed 2026-09-16 by
      `activity-while-repeat-left-alignment` (its D2, first measured symptom
      `tobajo-64-mipi810`). Ours widens a while/repeat by ONE
      `BACK_EDGE_MARGIN = 20` (`activity-layout-constants.ts:77`) and hooks
      at `contentLeft` (while) / `BACK_EDGE_MARGIN/2 + left` (repeat). The
      jar: `FtileWhile#calculateDimensionFtile` (`vcompact/FtileWhile.java:
      586-593`) adds `dx = 2 * hexagonHalfSize` (24) on the LEFT, `+
      hexagonHalfSize` (12) on the right, `+ backward.w`, and sets `left =
      geo.left + dx`; `FtileRepeat#calculateDimensionInternal`
      (`vcompact/FtileRepeat.java:701-716`) is `max(left + right, testLabel.w
      + 24) + backward.w + 24` with `backward` hung off the RIGHT edge at
      `width - backward.w` (`:750-757`). Consequences today: every loop tile
      is 16 px (while) / 4 px (repeat, plus the test-label floor) narrower
      than the jar's, so a loop centred inside a fork branch or a wider
      sibling sits left of the jar's -- `tobajo`'s middle repeat body is at
      x 388.753 vs the golden's 394.744 (5.991 px). Port the gutters and the
      test-label floor together; the repeat's side-hung `backward` belongs
      to `activity-repeat-connector-draw-order` (remove T2's backward terms
      from the merge in the same commit).
    - **`activity-diamond-sizing`** — **DONE 2026-09-16 by `activity-loop-tile-port`** T2 `adf014d8` (`GtileDiamondInside` for both loops; `cemagu` hexagon 187.35 = jar, 24 tall after T4's alone-height fix `256ad510`). Original filing: filed by `activity-if-tile-port` T1 Q2
      (stop 13). `GtileDiamond` (`tiles/gtile-diamond.ts:15-29`,
      `DIAMOND_MIN=20`/`DIAMOND_LABEL_PAD=10`) is 4 px narrower and 16 px
      taller than `FtileDiamondInside#calculateDimensionAlone`
      (`vertical/FtileDiamondInside.java:104-116`: `max(label, 24x24) +
      (24, 0)`) on every labelled while/repeat hexagon — measured on
      `cemagu-66-vazo965` (width 183.35 vs 187.35, height 40 vs 24); text
      measurement agrees to the pixel, only the constants differ. The if
      condition already uses the jar's arithmetic (`GtileDiamondInside`); port
      the same for while/repeat.
    - **`activity-loop-lane-translate`** — **EXECUTED + CLOSED 2026-09-20**
      (T0, T1, T1b, T2, T3, T4, T6 done; T5a/T5b struck by D9; branch
      `feat/activity-loop-lane-translate`, close-out = the `test(allt-T6)`
      commit at its head, UNMERGED). All 11 rows that reach a translate
      shape (kijazo, ruzica; six `complex1`; becanu/rujuxa/megara
      `repeat-out`) now draw the jar's `drawTranslate` geometry (X exact
      after canvas offset on becanu/kasadu); aggregate 51371 -> 51390 with
      exactly three classed risers, re-pinned once. Two brief-level gaps
      surfaced mid-mission (stops 1 + 14) and were fixed by human-granted
      T1b: see `plans/activity-loop-lane-translate/stop-1-edgemeta-zip.md`.
      Residual re-filings are the bullets at the end of this entry.
      Originally filed 2026-09-16 by
      `activity-loop-tile-port` T4/T6. With swimlanes the jar draws every
      `ConnectionTranslatable` whose two ftiles sit in different lanes through
      `drawTranslate(ug, translate1, translate2)`, not `drawU`; the shapes
      differ: `FtileWhile.ConnectionIn.drawTranslate` (`:200-214`, mid-y
      dog-leg), `ConnectionBackSimple.drawTranslate` (`:276-308`: `xx =
      max(t1.dx, t2.dx) + width`, elbow `y1 + 12`, a separate `asToUp` arrow
      at `(xx, (y1+y2)/2)`, `MergeStrategy.LIMITED`); `FtileRepeat`'s
      `ConnectionIn/Out/BackSimple1/BackSimple2/Complex1.drawTranslate`
      (`:250-259,301-321,356-362,580-606,650-660`). The mission ported
      `drawU` only; every laned loop row's residual (`ruzica`, `kijazo`,
      `judatu`, `gesogi`, `xovano`, `bulasi`, `camavo`, `vupuse`, `zepima`,
      `becanu`, `givanu`, `kasadu`, `kudedo`, `mafete`, `manata`, `bumaca`,
      `navene`, `rujuxa`, `tobajo`, `katopo`, `felega`, `megara`) is this
      class. Read `Swimlanes.java`'s connection drawing to see WHICH
      translates apply before porting.
      - T0 (`activity-loop-lane-translate`, 2026-09-19, D8) re-files three of
        this filing's own rows: `camavo-50-kaku123`, `vupuse-73-nuso490`,
        `zepima-96-peco612` declare NO swimlane (0 `|lane|` lines); their
        residual is not a translate shape — `swimlane-placement.ts:377`'s
        `meta.lane1 === undefined` check always takes the same-lane shift
        branch when no lane is declared, so `routeEdge` never reaches
        `crossLaneMiddleY` for them. Their 35/48, 8/26, 50/63 `--align`
        residuals are an unrelated, unread mechanism.
      - T0 also found the filing's OWN classification wrong for six of its
        22 rows, corrected in `plans/activity-loop-lane-translate/
        fixtures.md`: `judatu-15-xize591`/`gesogi-81-xoma900`/
        `bulasi-17-vafa634` ("both builders") and `tobajo-64-mipi810`
        ("repeat, cross-lane") reach NEITHER `while-back` NOR a cross-lane
        repeat shape (instrumented directly at `walk-while-branch.ts:185`/
        `walk-repeat.ts:240,345`, not inferred from the `.puml` text);
        `bulasi` declares only one swimlane so `Swimlanes.java:352`'s
        `size() > 1` gate never runs `drawWhenSwimlanes`. Their align
        residuals (29/42, 78/105, 44/55, 91/170) are real but out of this
        mission's scope — re-file as a separate `activity-lane-align-
        residuals` filing once T4's sweep confirms they are still
        unexplained after the five shapes land.
      - T0 found a shape the filing did not name: `FtileRepeat.ConnectionOut`
        is independently `ConnectionTranslatable` and crosses lanes even
        when the repeat's back-connection itself resolves to same-lane
        `simple1`/`simple2` (`rujuxa-07-neco067`, `megara-21-rumi574`, plus
        `becanu-19-diti597` which also reaches `complex1`) — folded into
        T3's `repeat-out` task, not a new filing.
      - T6 (2026-09-20) re-files the six residuals T4 named (all outside
        the mission's write-set; cites in `plans/activity-loop-lane-
        translate/fixtures.md` "Residuals handed to T6"):
        - **`activity-canvas-minmax-pass`** — residual (d): the jar sizes
          the canvas in a SEPARATE full `drawU` pass (`Swimlanes.java:
          455-457` -> `getMinMax` `:483-487` -> `TextBlockUtils.java:138-
          141`) that runs `Cross` after the lane translates are fixed, so a
          translated back-edge's `xx` run widens the CANVAS but never a
          lane (`UGraphicInterceptorAllSwimlanes.java:129-143` gates
          per-lane). Ours folds the edge into `assign-coordinates-full.ts#
          computeBounds`'s one `maxX`; `ruzica-16-deli877` canvas 450 vs
          golden 528.
        - **`activity-emphasize-tip-order`** — residual (e): `renderer.ts#
          renderEdge` emits segments, terminal tip, then the emphasize tip;
          `Worm.java:133-143,179-183` emits the emphasize polygon inline
          BEFORE its matching segment's `ULine`, end decoration last.
          Costs one aligned element each on `kudedo-31-pafi082` and
          `mafete-03-rapa918`; a pure element-order fix in `renderer.ts`.
        - **`activity-lane-align-residuals`** — residuals (a)/(b)/(c) plus
          the T0-reclassified rows: `kijazo-83-kipu485` inherits a
          pre-existing body/header node-position divergence (rect dy 20.25,
          header dy 5.5, so the mid-arrow anchor is 12.9 px off although
          the shape is right), lane-1 width 155.8 vs 193.8, and the
          while-exit dog-leg (+2 lines; `FtileWhile.ConnectionOut`,
          `:465`, not translatable); `judatu`/`gesogi`/`bulasi`/`tobajo`
          (29/42, 78/105, 44/55, 91/170 aligned, all same-lane) and
          `camavo`/`vupuse`/`zepima` (no lanes). None is a translate
          shape; read each with `--dump` before naming a mechanism.
        - `activity-loop-backward` (already filed above) additionally owns
          `ConnectionBackBackward1/2#drawTranslate` (`FtileWhile.java:
          313-408`, `FtileRepeat.java:406-536`), out of this mission by D8.
        - `FtileRepeat.ConnectionBackSimple1/2#drawTranslate` are ported
          (`swimlane-loop-translate-repeat.ts`) but UNREACHABLE in the jar
          under the default `INSIDE_HEXAGON` style (`FtileRepeat.java:136,
          149,152,188`: both diamonds share the lane whenever Simple1/2 is
          selected); no golden can exercise them. Not a filing, a note.
    - **`activity-repeat-break-welding`** — filed 2026-09-16 by
      `activity-loop-tile-port` T6. The jar welds `break`s inside a repeat
      exactly as inside a while (`FtileFactoryDelegatorRepeat.java:123`
      `repeat.getWeldingPoints()`); the mission's D3 scoped the welding to
      the while (`FtileFactoryDelegatorWhile.java:95-116`, done in T4
      `256ad510`). Five repeat break rows carry the residual: `bizono`,
      `cixave`, `dacuga`, `dixiku`, `doziki`. Same shape as the while's:
      `(break.x, break.y) -> (12, break.y)`, `asToLeft` -- read the delegator
      for the x it uses.
    - **`activity-gtile-break-size`** — filed 2026-09-16 by
      `activity-loop-tile-port` T4 (`.agent-notes/altp-T4-gtile-break-
      dimension.md`). `GtileBreak` is 20x20; the jar's `FtileBreak` is
      `calculateDimensionEmpty().withoutPointOut()` = 0x0
      (`FtileBreak.java:62-64`, `FtileEmpty.java:74-76`), so every welding
      starts 10 px left and 10 px low of the jar's (`bareka`). Fix the tile
      size and re-check the nine break rows.
    - **`activity-loop-backward`** — filed 2026-09-16 by
      `activity-loop-tile-port` (D3/D5). `backward:` bodies are unparsed
      (no AST field, 0 fixtures); the jar hangs the backward tile off the
      RIGHT edge at `(width - backward.w, (h - backward.h)/2)`
      (`FtileRepeat.java:750-757`, width `:709-710`) and draws
      `ConnectionBackBackward1/2` (`:406-536`); the while has
      `ConnectionBackBackward1/2` too (`FtileWhile.java:313-408`). T5
      dropped the never-fed stacking slot, so this starts from the jar's
      placement, not from an interim.
    - **`activity-endwhile-end-placement`** — filed 2026-09-16 by
      `activity-loop-tile-port` T4. `cutabu-59-cilo276` (`while () ...
      endwhile ... end`): the golden's `end` cross sits under the while's
      EXIT column (x = 12) with no bottom horizontal and a shorter exit
      vertical; ours places `end` at the tile's `left`. The while's five
      connectors reproduce the ported formulas, so the mechanism is in how
      the jar assembles a killed/`end` instruction after a while
      (`InstructionWhile.java:129` `FtileKilled`?) -- unread. Diagnose with
      the golden before touching anything.
    - **`activity-detach-as-stop`** — surfaced by `activity-if-tile-port` T7.
      `tile-layout.ts` builds `kill`/`detach` as a `GtileStop` (a drawn double
      ellipse plus an in-edge); the jar's `InstructionSimple.kill()` only
      MUTATES the preceding action (`InstructionList.java:169-173`,
      `InstructionSimple.java:124-126`) and draws no shape. +2 lines / +2
      arrowheads / an extra stop shape on `gevaxi-80-tone223`,
      `maketa-43-juja264` and every `detach` fixture.
    - **`activity-note-sibling-links`** — surfaced by `activity-if-tile-port`
      T7. Our AST models a note as a sibling `ActivityNode`, so the top-down
      walker links INTO and OUT OF every note tile (`pifoni-76-duxa505`:
      three note links the jar never draws); the jar attaches notes to their
      instruction (`FtileWithNotes`) and draws no link. T6b already made
      trailing notes transparent to `hasPointOut`; `laneIn`/`laneOut`
      (`swimlane-lanes.ts`) have the same exposure (journaled at T6b). Fix at
      the walker: skip note tiles when linking siblings.
    - **`activity-if-with-links-sizing-6px`** — filed by `activity-if-tile-port`
      T6b. `gakelo-29-neno787` and `vozane-63-kepe177` show a uniform +6 px
      x-shift on 36/40 elements against the jar with element counts at
      parity; the if tiles' `left` arithmetic was verified on the nine
      template slugs, so the residual is elsewhere in `GtileIfWithLinks`'s
      sizing (a candidate: `getYdelta1b`'s `hasTwoBranches ? 6 : 0`,
      `cond/FtileIfWithDiamonds.java:162-166`, applied on the wrong axis or
      branch). Diagnose with `--dump` before touching a constant.
    - **`activity-if-d8-variants`** — the items `activity-if-tile-port` D8
      filed and never built: `FtileIfLongVertical` (`!pragma useVerticalIf`,
      0 fixtures), `switch` (`FtileSwitch*`, still on the legacy
      `GtileSwitch` + `GConnectionSideThenVerticalThenSide`), notes attached
      to an `if` (`opale`, `cond/FtileIfWithDiamonds.java:79-114`),
      `conditionStyle` `EMPTY_DIAMOND`/`INSIDE_DIAMOND` and
      `conditionEndStyle hline` (2 + 2 fixtures), the multi-snake cross-lane
      `drawTranslate` shapes of `ConnectionHorizontalThenVertical` /
      `ConnectionVerticalThenHorizontal` (`cond/FtileIfWithLinks.java:149-174,
      232-286`), the laned `ConnectionHline` extent (`getMinmax`,
      `FtileIfLongHorizontal.java:520-560` — the port emits the unlaned
      extent), and the `->label->` in-labels of elseif diamonds
      (`inlabelSizes`, no AST field). The parent's `activity-snake-merge`
      (D5) explains every remaining per-tag surplus on the nine template
      slugs (`UGraphicForSnake.java:146-165`).
    - **`activity-multiline-condition-text-count`** — `copisa-69-xisi273`,
      `vimako-25-mega336`, `pekefu-66-mepa144`: the jar emits one `<text>` per
      wrapped line of a condition/branch label, ours one element with
      `tspan`s (text 5 vs 7). Pre-existing renderer behaviour, noted by T3/
      T4/T5, outside the if mission.
    - **`activity-stale-pushBranchConnectors-comment`** — one-line
      housekeeping. `src/diagrams/activity/layout/swimlane-placement.ts:343`
      still names `pushBranchConnectors`, which `activity-edge-draw-order` T3
      split into `pushBranchIn`/`pushBranchOut`. Prose cross-reference only,
      no code dependency. Left unfixed deliberately: that file is read-only
      for every task in that mission, so no task could touch it in scope.
    - **`activity-diamond-count-shortfall`** — **`if` half DONE 2026-09-16 by
      `activity-if-tile-port`** (the merge rhombus is now drawn); **repeat
      half DONE 2026-09-16 by `activity-loop-tile-port` T5 `bc2c4194`**
      (`GtileRepeatEntry` 24x24 or the inline action as `diamond1`, both
      `d1.w/2` terms of `getLeft`/`getRight` real; `biguku` polygon 7 = 7). **Widened 2026-09-16 by
      `activity-while-repeat-left-alignment` T2:** `GtileRepeat`'s ported
      `getLeft`/`getRight` omit the jar's `dimDiamond1.getWidth() / 2` terms
      (`vcompact/FtileRepeat.java:769,771,780,782`) because the tile has no
      entry diamond to measure; when it is built, add both terms and place it
      at `left - d1.w / 2` (`:744-748`). Original: on 17 of the 30 alc fixtures
      the jar draws more diamond/hexagon polygons than ours (`if` fixtures
      1 vs 2; `tobajo-64-mipi810` 7 vs 14). Repeat ones are the entry
      diamond; the other 13 are unread. `plans/activity-lane-capture/
      measurements/final-lanes.txt`.
    - **`activity-cross-lane-arrowhead-collapse`** — after compression, two
      cross-lane arrowheads sit at identical coordinates on `bixefi`,
      `tobajo` (3 pairs), `racana`, and 5 px apart on `bugaja`/`racana`
      (`ON_X` heads, `ftile/Worm.java:159-168`). Allowed by the invariant;
      whether the jar also collapses them is unread.
    - **`activity-switch-parsing`** — no `switch` command in the activity
      parser; `GtileSwitch` is reachable only from its unit test
      (`ActivityDiagram3.java:277`).
    - **`activity-fork-end-merge`** — `end merge` (`ForkStyle.MERGE`) is
      unparsed.
    - **`activity-if-switch-connector-shape`** — upstream's
      `ConnectionHorizontalThenVertical` leaves the diamond's SIDE; ours
      leaves its bottom through `GConnectionSideThenVerticalThenSide`
      (`routing/gconnection-side-then-vertical-then-side.ts`, now always
      three points; `pushEdge` dedupes a coincident middle). Untouched by
      this mission (D1); `line[]` families on every if/switch fixture.
    - **`activity-loop-label-line-gap`** — the jar breaks a while/repeat
      back-edge's horizontal around its label (`camavo-50-kaku123`:
      `304.45,111 -> 190.725,111` and `142.725,111 -> 29,111` with the
      `while (ok)` text between); ours draws one line. Count-only weight
      inside `childCount` on loop fixtures; it is why 8 of the 32 style
      pins' line counts moved AWAY from the jar's when the fork elbows went.
    - **`activity-fork-bar-stroke`** (below) is now sized: `rect[]/@stroke`
      35 + `@stroke-width` 35 on the 32-fixture subset after this mission.
      Original filing:
    `src/diagrams/activity/routing/gconnection-side-then-vertical-then-side.ts:6`
    collapses the elbow only on `from.x === to.x`; at text-fitted branch
    widths the bar centre and the middle branch centre differ by one ulp
    (`(3*33.35+2*40+20)/2` vs `10+33.35+40+33.35/2`), so a zero-length
    horizontal `<line>` is emitted and the arrowhead turns horizontal.
    Upstream dedupes consecutive equal points in `Worm#addPoint`
    (`ftile/Worm.java:253-270`) and never compares centres. Weight: `simuti`
    +2 over its pin, two degenerate elements; `xenofo-81-rame803` carried the
    same at T2. Small; fix is the dedupe, not an epsilon.
  - **`activity-diamond-stroke-width`** — the plain rhombus `renderDiamond`
    (`activity-renderer-shapes.ts`) emits NO `stroke-width`; the jar draws
    0.5 (`FtileDiamond.java:89`, `FtileDiamondInside.java:88` apply
    `getStyle().getStroke()`). `polygon[]/@stroke-width` 15 on 11 fixtures.
    One site; consume `activityLineThickness(theme, 'diamond')`.
  - **`activity-fork-bar-stroke`** — `FtileBlackBlock#drawU`
    (`ftile/vertical/FtileBlackBlock.java:101-110`) never applies the style
    stroke, so the jar strokes the bar at `UStroke` default 1.0 in the bar's
    own colour (`bixefi-77-moki051`: `stroke:#555;stroke-width:1`); ours has
    no stroke. Measure before sizing; likely `rect[]/@stroke` units on every
    fork fixture.
  - **`activity-diamond-font-color-skinparam`** — `skinparam activity {
    DiamondFontColor }` has no handler (upstream `addConFont
    ("activityDiamond", SName.diamond)`, `FromSkinparamToStyle.java:147`);
    `dozaxu-98-xetu961`'s red condition text stays black. A `src/core`
    handler-table key; inside the residual `text[]/@fill` 8.
  - **`activity-theme-root-tier`** — T4b taught `activityFontColor` and
    `activityLineThickness` to read `theme.styleOverrides.root`; the other
    activity resolvers (`activityRoundCorner`, `activityPadding`, the font
    sizes) still fall from bucket straight to constant and would miss a
    theme's `root { RoundCorner / Padding / FontSize }`. No corpus fixture
    exercises it today; pair with the `defaultTextAlignment` parse T1 filed
    (`activityHorizontalAlignment` has one reachable tier).

  Original brief summary follows, unedited.
  Brief at `plans/activity-min-box-width/README.md`: 7 tasks over 7
  batches, branch `feat/activity-min-box-width`, baseline `8aad71eb`
  (aggregate 48291). Scope grew from the filing on measurement: the floor
  (`rect/@width` 821; removing it alone gives −1.35% with two `split…detach`
  risers to diagnose) plus three defects of the same box — text anchored
  `middle` (`text/@text-anchor` 1253 + `text/@x` 1427; `FtileBox.java:220-233`
  draws LEFT at `padding.left`), text fill `#181818` (`text/@fill` 1288;
  root `FontColor black`, `plantuml.skin:9`), and stroke 1 (`rect/@stroke-width`
  846; `element { LineThickness 0.5 }`, `plantuml.skin:91-93`). Also
  measured: `skinparam minClassWidth` converts with an EMPTY signature
  (`FromSkinparamToStyle.java:241,396-407`) and so floors activity boxes
  upstream — the shared `resolveElementMinimumWidth` cascade is faithful.
  Original filing follows, unedited.

  FILED 2026-09-08 by
  `activity-style-defaults` T4, measured. `ACTION_MIN_WIDTH = 120`
  (`src/diagrams/activity/tiles/gtile-action.ts`) has no upstream
  counterpart: upstream's floor is `PName.MinimumWidth`, whose unset value
  is `0` (`style/ValueNull.java:61-63`). Short-labelled fixtures are
  dominated by it — `cizixu-00-koro700` renders a 120-wide box against the
  jar's 26.675. Deliberately left in place by T4, whose D8 scope was the
  HEIGHT: removing a 120px width floor is an independent geometric move
  that would have confounded that measurement. Should be cheap, and should
  be measured on its own.

- **`activity-edge-stroke-width`** — **CLOSED 2026-09-08 by
  `activity-style-defaults` T6, measured.** Edge lines take
  `activityLineThickness(theme, 'arrow')` = 1 (`plantuml.skin:374`). The
  family's weight fell **2319 → 143** (−93.8%) across **256 → 55** fixtures,
  and the corpus `stroke-width` histogram INVERTED: ours was
  `{1.5: 2503, 1: 199}` and is now `{1: 2610, 1.5: 90}` against the jar's
  `{1: 2976, 1.5: 224, 2.5: 90, …}`.

  The filing's own mechanism was right but INCOMPLETE, in our favour.
  `UStroke.withThickness(1.5)` at `Worm.java:154,161` is decoration-only as
  filed — but each decoration is then drawn through `.apply(UStroke
  .simple())` (`:159`, `:166`), and `UStroke.simple()` is `new UStroke(0, 0,
  1.0)` (`klimt/UStroke.java:75-77`), so the 1.5 is overridden before the
  draw and reaches no output at all. It is dead upstream, and 1.5 is
  therefore preserved nowhere on an activity edge. T6 also gave the
  arrowhead polygon the stroke it never had: `arrowHeadColor` is applied to
  both foreground and background (`Worm.java:152-153`).

  **The 143 residual is no longer one family.** Measured pairs (ours→jar):
  `1.5→2.5` ×43, `1→1.5` ×51, `1.5→1` ×24, `1→2.5` ×10, `1→0.1` ×11, plus
  singletons at `10`, `5`, `0.1`. The largest sub-class, `1→1.5` ×51, is the
  **swimlane divider**: `swimlane { LineThickness 1.5 }`
  (`plantuml.skin:312`) is resolved by `swimlaneLineThickness` but the
  divider and header lines in `renderer.ts` still draw a hardcoded 1 —
  deliberately, because [D7] scoped T6 to the swimlane FONT only. Filed as
  the new `activity-swimlane-line-thickness` below; it is a one-line change
  that D7 forbade this mission from making.

  Original filing follows, unedited per this file's amend-don't-rewrite
  convention:

- **`activity-edge-stroke-width`** (NEW, unbriefed) — FILED 2026-09-03 by
  `activity-element-granularity` T4's re-census, measured. Every activity
  edge line draws `stroke-width="1.5"`
  (`src/diagrams/activity/renderer.ts#renderEdgeSegments`); every cached
  jar golden draws `stroke-width="1"`. `Worm.java:157,165`'s
  `UStroke.withThickness(1.5)` calls are for the start/end ARROW
  DECORATIONS only (inside `if (startDecoration != null)` /
  `if (endDecoration != null)`) — the line itself gets its stroke from
  `style.getStroke()` at `Worm.java:129`, a different source entirely.
  Now the single largest individual attribute residual in
  `oracle/goldens/svg-activity/diff-census.json` (weight ~2319, 256 of
  268 fixtures) — was previously invisible, folded into the
  `svg/g[][childCount]` short-circuit before this mission's comparator
  fix and element swaps. Looks cheap: one constant, one call site,
  needs `style.getStroke()`'s actual resolved value (likely a themeable
  default, not literally `1` — verify before hardcoding).

- **`sequence-fidelity-residuals`** (NEW, unbriefed) — FILED 2026-08-26 as
  `sequence-command-coverage`'s D6 census. **The work queue is the ten items
  below plus the ten still-refusing command gaps**; this row exists so the
  queue has one name. Sequence it strictly after
  `sequence-participant-g-wrapper` — until that lands the instrument cannot
  score the difference, and a task told to make blocked fixtures fall is given
  an unreachable target, which is precisely the pressure that produces a
  fitted value. Sized: 178 fixtures carry a measured score (median 384), of
  which 1 is arrow-measurable today.
  **The ten coverage gaps still refusing, with upstream mechanisms** (close-out
  §5 has the refusing line for each): `CommandLinkAnchor` `{a} <-> {b}` — 3
  fixtures, `CommandLinkAnchor.java:55-64`, `SequenceDiagramFactory.java:155`;
  `factorySequenceNoteOnArrowCommand.createMultiLine` — 3,
  `FactorySequenceNoteOnArrowCommand.java:77-88`, `:136`; `CommandUrl` — 2,
  `sequencediagram/command/CommandUrl.java:61-72`, `:154`; `CommandActivate2`
  (bare `NAME++`) — 1, `CommandActivate2.java:29-37`, `:128`; `CommandReturn`'s
  PARALLEL group — 1, `CommandReturn.java:68`, `:129`;
  `CommandHideShowByGender` GENDER — 1,
  `classdiagram/command/CommandHideShowByGender.java:72-83`,
  `CommonCommands.java:106`; `CommandStyleImport` — 1,
  `style/CommandStyleImport.java:68-77`, `CommonCommands.java:90`;
  `factorySequenceNoteCommand.createMultiLine`'s `UrlBuilder.OPTIONAL` tail — 1,
  `FactorySequenceNoteCommand.java:76-90`, `:134`; `RE_SKINPARAM_LINE`
  (`preprocessor.ts:107`) lacks the `i` flag where upstream's
  `CommandSkinParam` is case-insensitive (`CommandSkinParam.java:57-63`) — 1;
  YAML front matter, a PREPROCESSOR strip
  (`preproc/ReadLineWithYamlHeader.java:91`) — 1. The first two groups are
  three fixtures each and are the cheapest coverage work left.

- **Global participant sizing** (NEW) — FILED 2026-08-26 by
  `sequence-command-coverage` T17, measured. `Bob -> Carol : hello` renders
  240×147 here against **117×124** in the jar: this port uses fixed 80 px
  participant boxes at a 30 px margin where upstream text-fits at 5.
  **Every remaining exo dimension delta reduces to this plus `BORDER1 = 0`
  hardcoded at `src/diagrams/sequence/sequence-layout-exo.ts:76`**, where
  upstream computes `min(xOrigin, dolls.getMinX, every tile.getMinX)`
  (`PlayingSpace.java:75-104,318-320`). Measured knock-on: `[-> Carol` with a
  Bob to its left starts at x=0, 30 px left of everything else, which makes
  `Area#textDeltaX` spuriously **positive** (+10.337 where the jar has −6) and
  pushes the label right. **Stated explicitly because otherwise those numbers
  read as exo defects: the exo arithmetic is correct against upstream** — the
  gap is a global sizing divergence that predates that mission. Likely the
  largest single fidelity item after the `<g>` wrapper.

- **`[hidden]` arrow bodies draw** (NEW) — FILED 2026-08-26 by
  `sequence-command-coverage` T17/T18, measured on 3 fixtures:
  `vogegu-91-mave762` (2 arrowhead polygons against a golden with **0**),
  `TeozTimelineIssues_0004_Test` (5 vs 4), `koneju-77-vode355` (9 vs 8).
  Upstream sets `ArrowBody.HIDDEN` (`CommandArrow.java:495-496`) and **both**
  `ComponentRoseArrow.drawInternalU` (`:85-86`) **and**
  `ComponentRoseSelfArrow.drawInternalU` (`:71-73`) `return` before drawing;
  this port's `applyStyle` (`src/diagrams/sequence/command-arrow.ts:274`) keeps
  only `dashed`/`dotted` and has no field to carry HIDDEN. **~15 lines across
  three files plus one `ArrowConfiguration` field.** Good control: the five
  `[hidden]` lines in `zogane-85-raja214` are all comment-prefixed and it shows
  no overshoot.

- **Per-message arrow colour is parsed and discarded** (NEW) — FILED
  2026-08-26 by `sequence-command-coverage` T17. `applyStyle`
  (`command-arrow.ts:274`) handles only `dashed`/`dotted`; upstream's chain
  ends `else { config = config.withColor(…) }`
  (`CommandArrow.java:487-500`). Neither `ArrowConfiguration` nor `MessageGeo`
  carries a colour, so `-[#red]->` renders `#181818`. **`bold` is a genuine
  no-op upstream — `CommandArrow.java:492` is an empty branch. Do not "fix"
  it.** `config.reverseDefine()` (`:389-390`) likewise has no field here.

- **Part-anchored messages draw** (NEW) — FILED 2026-08-26 by
  `sequence-command-coverage` T18, measured: `nivaje-50-tido759` emits 4
  arrowhead polygons against a golden with **2**.
  `teoz/CommunicationTile.java:316-319` returns from `drawU` when
  `PART1ANCHOR` or `PART2ANCHOR` is set; this port stores no such AST field
  (`command-arrow.ts:455`). **Do not confuse it with the leading
  `{start}`/`{end}` ANCHOR group** — that is a *different* field
  (`msg.setAnchor`, `CommandArrow.java:420`) which `drawU` never tests, which
  is why the golden has exactly 2 polygons for 4 messages, 2 of them
  part-anchored.

- **`**` / `!!` CREATE/DESTROY semantics** (NEW) — FILED 2026-08-26 by
  `sequence-command-coverage` T12 with a measured cost: **5 corpus fixtures**
  (`comelo-49-lefi793`, `nepica-26-pali815`, `nofola-68-nobe068`,
  `pixima-27-nita000`, `telizo-11-pilo439`). All five already parse, route
  SEQUENCE and render create/destroy as an ordinary activation bar.
  `ActivationEvent.kind` (`src/diagrams/sequence/ast.ts:186`) is
  `'activate' | 'deactivate'`, so closing it needs `ast.ts` + layout +
  renderer.

- **Message STEREOTYPE is a style-lookup key, not drawn text** (NEW) — FILED
  2026-08-26 by `sequence-command-coverage` T16, verified against goldens.
  `AbstractMessage.java:60-65,74-77` feeds `getStereotype(stereotype)` only
  into `getStyleSignature().withTOBECHANGED(stereotype)`; golden
  `terapo-81-puzi168` turns the arrow LINE `stroke:#F00` while the label stays
  plain black with no guillemet run. Wiring it to the arrow's line style is
  real unported behaviour. **Message URL is NOT** — nothing upstream reads
  `getUrl` on a message and two goldens confirm plain black text; do not
  file it as a gap.

- **`preprocessor-newline-literal-passthrough`** (NEW) — FILED 2026-08-26 by
  `sequence-command-coverage` T11, **mechanism corrected by T20 after two
  wrong attributions**. `%newline()` **IS ported and is correct**:
  `src/core/tim/builtin/Newline.ts:31` returns `BLOCK_E1_NEWLINE` (`U+E100`)
  under `USE_BLOCK_E1_IN_NEWLINE_FUNCTION = true`
  (`jaws-constants.ts:36`), mirroring `tim/builtin/Newline.java:63-67` under
  `JawsFlags.java:40`. **Do not go hunting a builtin that already exists, and
  do not go hunting a real newline that is never produced.**
  The defect: inside a TIM double-quoted **string literal** the call is never
  evaluated — `Eater.eatAndGetQuotedString` (`src/core/tim/Eater.ts:142-150`)
  copies the interior verbatim — so the literal text `%newline()` survives
  substitution into the output line, and `flatten` splits that line on
  `RE_NEWLINE_CALL_ANY_CASE` (`src/core/preprocessor.ts:370`, regex at `:184`),
  turning one label into two source lines. Measured directly:
  `context.getResultList()` for `!$mixed0 = "XXX + %newline() + XXX"` holds
  **one** line containing the literal text and no `U+000A`, so
  `TContext.ts:362`'s real-newline split never fires; a bare `%newline()` and
  `"XXX" + %newline() + "XXX"` both correctly yield `U+E100`. This also
  disproves `preprocessor.ts:350-355`'s own doc comment ("only the case-folded
  alias reaches this far"). Upstream never post-splits; the jar emits ONE text
  node. Cost: **1 pinned fixture** (`licole-34-vejo527`); blast radius **18
  corpus fixtures** across 3 engines plus an explicit preprocessor pin.

- **`sprite-image-raster-kind`** (NEW) — FILED 2026-08-26 by
  `sequence-command-coverage` T11. `CommandSpriteBase64`'s multi-line encoded
  form parses; registration is deferred because `SpriteImage.asTextBlock`
  (`SpriteImage.java:70-99`) recolours decoded raster pixels and this port has
  no such sprite kind — `getSpriteMonochrome`'s unchecked cast
  (`src/core/sprite-registry.ts:184-190`) means a `{width,height}`-only entry
  does not degrade, it throws `TypeError` on first reference. Needs a PNG
  **decoder** (only the fixed-block encoder exists) plus a third resolver
  branch, both in `src/core/`. Cost: **1 fixture**, corpus-wide.

- **`nested-diagram-renderer`** (NEW) — FILED 2026-08-26 by
  `sequence-command-coverage` T11. `EmbeddedDiagram` `{{ … }}` blocks are
  swallowed at parse via `PSystemCommandFactory#addOneSingleLineManageEmbedded2`
  (`:288-307`) — which is precisely why upstream's inner `end note` does not
  close the outer note — but nothing renders them: no `NestedDiagramRenderer`
  is wired anywhere in `src/`, and the sequence engine never calls
  `CreoleParser` (zero hits under `src/diagrams/sequence/`). Cost: **2 pinned
  fixtures**, corpus reach **47** (22 class, 12 sequence, 8 activity, 5
  component).

- **`sprite-base64-command-to-core`** (NEW) — FILED 2026-08-26 by
  `sequence-command-coverage` T11, a **structural** divergence, not a defect.
  `src/diagrams/sequence/command-sprite.ts` lives under the sequence engine,
  but upstream's `CommandSpriteBase64` is a `CommonCommands` command shared by
  every engine (`CommonCommands.java:79`), so class/state/description still
  lack it. Built move-ready as a pure function with `matchSpriteCommand`'s
  exact shape. Small.

- **`nuvoja-46-dezu541` is a HARNESS item, not a command gap** (NEW) — FILED
  2026-08-26 by `sequence-command-coverage` T19/T20. It is the single
  non-gapped defect the refusal SLI reports (SLI 2 = 1) and it is pinned `ok`
  deliberately. Its source uses `!includedef macro`, and the macro is **absent
  from `tests/helpers/fixture-include-store.ts`**; the preprocessor stops at
  `src/core/tim/IncludeExecutor.ts:127`. **Filing it as a command gap would
  send a mission hunting a `Command` that does not exist.** Fix is to seed the
  fixture include store.

- **`hnote` draws a rectangle where upstream draws a hexagon** (NEW) — FILED
  2026-08-26 by `sequence-command-coverage` T20, **overturning that mission's
  own working assumption.** T8 measured that `getNoteComponentType()` has call
  sites only in `NoteStyle.java` and six `teoz/` files, and the mission read
  that as "teoz-only, therefore not drawn". **That inference is the disproved
  classic-renderer premise** (see the standing note in this section): teoz is
  the *only* renderer, so a `teoz/` call site is live code.
  T20 read the method body: `teoz/NoteTile.java:108-115` maps
  `NoteStyle.HEXAGONAL → ComponentType.NOTE_HEXAGONAL` and
  `NoteStyle.BOX → ComponentType.NOTE_BOX`, and `:103` passes that straight to
  `skin.createComponentNote`. Four more live call sites do the same
  (`teoz/NotesTile.java:109,114`, `teoz/GroupingTile.java:750`,
  `teoz/CommunicationTileNoteLeft.java:106`,
  `teoz/CommunicationTileNoteRight.java:113`). **Upstream draws all three
  shapes.**
  Half of it is already right here: `rnote` → BOX → plain rectangle matches,
  and `src/diagrams/sequence/renderer.ts:226-232` draws
  `NoteEvent.shape === 'rect'` as a rectangle. **`hnote` is the gap** — it maps
  to the same `'rect'` (`ast.ts:126-139`, an explicitly documented T13 scope
  cut) instead of a hexagon path. Cost: **23 corpus fixtures use `hnote`**, 20
  use `rnote`, 29 use either. Needs a hexagon path in the note renderer plus a
  third `NoteEvent.shape` value.


- **`sequence-parallel-anchor-draw`** — FILED 2026-08-26 by
  `sequence-command-coverage` batch 5, maintainer-approved as a residual.
  The `&` (parallel) prefix and `{name}` anchors are parsed and stored on the
  AST but **not drawn**. That mission's D4 originally justified this as
  matching upstream; **the justification was disproved** (see below) and D4 is
  amended. Drawing them is real, unported behaviour.
  Upstream consumers, all live: `isParallel()` selects
  `YGauge.createParallel` over `createWithContact`
  (`teoz/CommunicationTile.java:113-116`), changing vertical position so
  parallel messages share a contact line; `GroupingTile.java:145` uses it for
  group chaining; a non-null anchor forces an early `return` from `drawU`
  (`teoz/CommunicationTile.java:316-319`).
  13 fixtures (10 grouping-`&`, 3 anchor). They already parse and route
  SEQUENCE, so this is fidelity, not coverage.
  **Sequence this AFTER `sequence-participant-g-wrapper`** — until that lands
  the comparator cannot see the difference, so the work would be
  unverifiable.
  **Confirmed at that mission's close (2026-08-26):** no `DIVERGENCES.md`
  entry was written for `&`/anchor, and none should be. Not because upstream
  behaves this way — it does not — but because this is tracked, planned work,
  not a settled product divergence. Two doc comments still asserting the
  disproved premise were corrected at `c3a24c9d`.

- **`sequence-newpage-pagination`** — FILED 2026-08-26 by
  `sequence-command-coverage` T14, mechanism measured. This port ignores
  `newpage` (`src/diagrams/sequence/command-page.ts:26-31`, pre-existing and
  documented) and renders every page into ONE document; the jar emits page 1
  only. Invisible until exo arrows started drawing, which made
  `dolefo-13-kovu702` overshoot: its source splits 8 exo messages across two
  pages, the golden has 4 polygons, and the port now draws 8 (measured: base
  0, live 8, golden 4). Re-pinned at the higher score with this mechanism
  recorded. Any fixture using `newpage` carries the same overshoot.
  **Also the mechanism behind two of `sequence-frame-background-pass`'s
  adjudicated-benign rises** (`fobube-11-nifo424`, and — a further layer,
  `luzapi-49-rati107`'s bare `stroke-dasharray:1,4` delay line between
  lifeline groups per `Rose.java:210`'s `PARTICIPANT_LINE`-only branch); see
  `DIVERGENCES.md` "Background-pass rollout".

- **`sequence-participant-symbols`** — **DONE 2026-08-29**, branch
  `feat/sequence-participant-symbols`, 7 tasks (T1–T7) plus one `fix(T4)`.
  **Merge with a merge commit** — the journal cites per-task commit ids.
  Full close-out in `plans/sequence-participant-symbols/findings/
  adjudication.md`; the numbers below are from that run, not carried forward.

  **`junaxa-14-biko373` CLOSED**: 725 → **333**, body-group child count 41
  with the golden's histogram (`g 7, rect 6, ellipse 2, path 7, text 13,
  line 3, polygon 3`) and its tag sequence matching at all 41 positions.
  `fobube-11-nifo424` (402) and `rugeco-70-muro754` (543) untouched.

  Adjudicated against `main` over all 1141 fixtures, **skipped 0**:
  **regression 0**, artefact 10, improved **80**, inconclusive 19 (17 of them
  NULL at both refs — fixtures that do not render, unchanged), unchanged 1032.
  Complementary structural census, body-group child tag sequence against the
  golden: exact sequences **506 → 576**, matched positions **48159 → 49014**
  of ~105.9k.

  What landed, and what the scoping above got wrong:

  1. **database** — the hand-rolled `rect + line + line + ellipse` cylinder is
     gone, replaced by `USymbolDatabase#drawDatabase`'s two `UPath`s through a
     new sequence-local seam (`renderer-participant-symbol.ts`). The fitted
     `DB_MIN_WIDTH = 40` and `DB_HEIGHT = 80` are gone with it, replaced by
     `ComponentRoseDatabase#getPreferredWidth/Height` (:96-105).
     **Correction to the scoping:** it proposed reusing
     `src/core/usymbol-shapes.ts#renderDatabaseIcon` as "the faithful
     version". That is the SIMPLIFIED emitter the class engine already
     migrated AWAY from (SI14 T4); D1 routes through
     `USymbol.asSmall(...).drawU(ug)` and `UGraphicSvg` instead.
  2. **the five missing kinds** — `collections`, `queue`, `entity`,
     `boundary`, `control` now dispatch. **Correction to the scoping, and to
     this file's claim that "all five are already ported under
     `src/core/decoration/symbol/`": only TWO of the six kinds are
     USymbol-backed.** Read from `Rose.java:137-190` and all five
     `ComponentRose*` bodies: `database` and `queue` use
     `USymbols.*.asSmall`; `boundary`/`control`/`entity` construct the
     `svek/` drawing classes DIRECTLY (`new Boundary(biColor)` and siblings,
     ported at `src/core/svek/`); and `collections` has no symbol at all — it
     is `ComponentRoseParticipant(collections=true)`, a second `URectangle`
     offset by `getDeltaCollection() = 4`.
  3. **actor** — routed through `ActorStyle.getTextBlock` (D4: an
     `ActorStyle` case, not a `USymbol` one). `skinparam actorStyle
     awesome|hollow` now works in sequence diagrams; it was silently ignored.
     Head radius 10 → 8 and `stroke-width` 1.5 → 0.5, both now the golden's.
     The uncited `SEQUENCE_ACTOR_HEIGHT = 90` floor is gone.
  4. **`fix(T4)`, found at the Batch-4 gate** — the label is drawn BEFORE its
     glyph, at head and tail, per `ComponentRoseDatabase.java:81-88`. This
     port had it backwards for every kind. That single change is most of the
     `+65` exact tag sequences.

  **Open, filed by this mission (see below): the sequence `==` divider emits
  nothing.**

  **Re-pinned 2026-08-29 at `f8ad4386`**: the 10 `artefact` rows plus
  `gucare-93-petu502`, 11 entries in
  `oracle/goldens/svg-sequence/diff-baseline.json`. `tukobo-89-zebi935`
  (457 → 734) deliberately excluded — its rise is the divider gap below, which
  this mission neither caused nor fixed, and which was invisible at `main`
  only because the database glyph's over-emission cancelled it. **Sequence
  ratchet is 3 red: `fobube`, `rugeco`, `tukobo`** — the same count as before
  this mission, `junaxa` closed and `tukobo` opened. **The 80 IMPROVED pins
  were tightened 2026-08-31**, each guarded to be strictly below its previous
  value (80 down, 0 up); `junaxa` is now pinned at **333**, down from 673.

- **`sequence-divider-separator` — DONE 2026-08-31**, branch
  `feat/sequence-divider-separator`, executed directly (three tasks against
  one upstream component, no `plans/` brief). Close-out:
  `plans/sequence-divider-separator/findings/adjudication.md`.

  `renderDivider` drew TWO elements where `ComponentRoseDivider
  #drawInternalU` draws five, and sized itself with a fitted `cursor.y += 30`.
  Now: `drawSep`'s 3px band plus its two rules, the label box and the text,
  with the empty `====` form drawing the band alone; height from
  `getPreferredHeight = getTextHeight + 20`; and
  `getPreferredWidth = getTextWidth + 30` widening the diagram through
  `DividerTile#getMaxX`. Label-box dimensions are EXACT against three separate
  goldens.

  **`tukobo-89-zebi935` closed**: 734 → 369, and its histogram is the
  golden's (44 children, `rect 10`, `line 8`). Adjudicated vs `main` over 1141
  fixtures, skipped 0: regression 3, artefact 19, improved 14, inconclusive 17
  (all NULL at both refs), unchanged 1088. Exact body-group tag sequences
  **574 → 589**, matched positions 48987 → **49909**.

  **The three `regression` verdicts are the adjudicator's known blind spot,
  diagnosed in §3 of the findings**: all three documents were already larger
  than their golden before this change, so adding correct nodes raises the
  child distance and `classify` has no rule that can fire. Δ is exactly
  `+3 × dividers` in each. `digula-66-dipe776` and `xedomi-77-libu804` are
  `newpage` fixtures (the gap below); `vogegu-91-mave762`'s residual is the
  `[hidden]`-arrow gap, filed below as `sequence-hidden-arrow`.

  **Re-pinned 2026-08-31 at `58dc5092`: the 19 `artefact` rows** (they move
  UP — the sanctioned case, every one with a falling child distance). The
  three `regression` rows are deliberately left red: `digula`/`xedomi` would
  pin over the unfixed `newpage` gap and `vogegu` over the `[hidden]`-arrow gap
  (`sequence-hidden-arrow`). **Sequence ratchet is 5 red** — `fobube`, `rugeco`,
  `digula`, `vogegu`, `xedomi`. **The 14 IMPROVED pins were tightened the same
  day** (14 down, 0 up, guarded strictly-below-pin), so `tukobo` is now pinned
  at **369** and this mission's result is held by the gate.

- **`sequence-hidden-arrow` — DONE 2026-08-31**, branch
  `feat/sequence-hidden-arrow`, executed directly (one behaviour, three
  files). Close-out:
  `plans/sequence-hidden-arrow/findings/adjudication.md`.

  `-[hidden]->` drew a full arrow; upstream draws nothing.
  `ComponentRoseArrow#drawInternalU:85-87` and
  `ComponentRoseSelfArrow#drawInternalU:71-73` both return on `isHidden()`
  BEFORE the line, both arrowheads and the label. `ArrowConfiguration` gained
  an optional `hidden`, `applyStyle` sets it, and `renderMessage` returns
  `''`. **Layout is untouched on purpose** — only `drawInternalU` is guarded
  upstream, so a hidden arrow still reserves its full tile
  (`ComponentRoseArrow.java:342-349`).

  Adjudicated vs `main` over 1141 fixtures, skipped 0: **regression 0,
  artefact 0, improved 3, inconclusive 17 (all NULL at both refs), unchanged
  1121. No rises at all.** `vogegu-91-mave762` 553 → **193** and
  `TeozTimelineIssues_0004_Test` 590 → **240**, both now matching their
  goldens' histograms EXACTLY. **Sequence ratchet 5 red → 4**: `fobube`,
  `rugeco`, `digula`, `xedomi`.

  **Correction to this entry's own filing:** it claimed 7 fixtures use
  `[hidden]`. Grep over-counted — `zogane-85-raja214`'s five are all inside
  `'` comments. Three of the remaining six do not render at all, leaving three
  measurable, two of which closed completely (the filing predicted one).
  `koneju-77-vode355` improved 1165 → 1144 but its child distance rose 1 → 4:
  it was already SHORT, and removing its hidden arrow exposes a six-line
  shortfall that is present at both refs and unrelated.

  **The three moved fixtures were tightened 2026-09-01** (3 down, 0 up):
  `vogegu` 529 → 193, `TeozTimelineIssues_0004_Test` 590 → 240, `koneju`
  1165 → 1144. Nothing rose, so no re-pin was required — this holds the gains.
  The arrow COLOUR fallback
  (`CommandArrow.java:497-498`) is still parsed and dropped: a colour gap that
  moves no child counts.

- **`sequence-frame-header-newlines` — NEW, filed 2026-08-31.** A frame
  header's label does not split on `\n`. `pigifu-13-kele137`'s
  `group foo\ndummy` draws ONE `<text>` in this port and TWO in the jar. Same
  `Display.getWithNewlines` mechanism the divider now honours
  (`CommandDivider.java:83`), in `ComponentRoseGroupingHeader`. Narrow;
  corpus reach not measured.

- **Sequence text escapes `\t`, `\\`, `\r`, `\l` are unhandled** in every
  label in the engine. `Display.getWithNewlines` (`Display.java:288-313`) maps
  `\t` to a tab, `\\` to a backslash, and `\r`/`\l` to a break that also sets
  the block's natural horizontal alignment. Only `\n` is unescaped here, and
  only in notes and dividers. Engine-wide; deliberately not made a
  divider-only special case.

- **`sequence-activation-double-box`** — SCOPED 2026-08-28. Closes
  `rugeco-70-muro754`, whose surplus is exactly ONE node: participant `a`
  gets two activation `<g>` where the jar gives one (ours 32 vs golden 31;
  histograms otherwise identical, `g` 7 vs 6). Source is `&opt test` with
  `activate a` then `a ->> b --++`, i.e. a `--` that deactivates `a` at the
  message followed by a trailing `deactivate a` after `end` on an
  already-inactive lifeline. **Candidate mechanism, NOT yet confirmed — the
  mission must diagnose it against the Java before changing anything.**
  Corpus reach: 8 fixtures use `--++`, 59 use a `&` parallel marker.

- **`fobube-11-nifo424` is NOT its own mission** — its surplus 7 is the
  `newpage` pagination gap already filed above (`command-page.ts:19-31`: "no
  engine in this port implements pagination"; upstream clips per page via
  `UClip`, `PlayingSpaceWithParticipants:213-216`, `PlayingSpace
  #getNbPages:348`). Implementing multi-page output to clear one ratchet row
  is not proportionate. **Note for whoever decides:** the sequence ratchet
  has no parking mechanism — `checkNoRise`
  (`tests/oracle/svg-conformance/sequence.diff-baseline.ratchet.test.ts:206-232`)
  compares `live <= baseline` and nothing else, with no known-gap status like
  the refusal baseline has. So `fobube` passes only by being fixed or
  re-pinned, and `dolefo-13-kovu702` (above) already set the precedent of
  re-pinning this exact cause with the mechanism recorded. Until one of those
  happens, `main`'s CI stays red on it.

- **NOTE FOR ANY SEQUENCE MISSION — the `sequencediagram/graphic/` package is
  DEAD.** Established 2026-08-26 by three independent
  `sequence-command-coverage` tasks and verified leg by leg:
  `SequenceDiagram.java:306-309` returns `SequenceDiagramFileMakerTeoz`
  unconditionally (both the `modeTeoz()` guard and the `Puma2` line are
  commented out); `Step1MessageExo.java` and `DrawableSet.java` do not exist;
  and nothing constructs `MessageExoArrow`, `MessageArrow` or
  `MessageSelfArrow`. **Sequence pixels come from
  `net/sourceforge/plantuml/sequencediagram/teoz/`.** Reading `graphic/` to
  answer "what does upstream draw?" gives confidently wrong answers — it cost
  one mission a wrong constant (caught), one throwaway commit (caught by the
  ratchet), and one locked decision's premise.
  **The corollary is the trap that outlived the correction, so state it
  directly: "every call site is under `teoz/`" means "every call site is LIVE",
  never "this is optional/teoz-only behaviour".** That inference survived the
  D4 amendment inside the same mission and produced a second wrong conclusion
  (`hnote` shapes, above) which T20 caught only by opening
  `teoz/NoteTile.java` and reading the method. **A call-site census is not
  evidence about what upstream draws. Only the method body is.**

- **`sequence-frame-background-pass`** — DONE 2026-08-28, branch
  `feat/sequence-frame-background-pass`, 8 tasks (T1–T8). Ported the missing
  first of teoz's five passes, `PlayingSpace#drawBackground`
  (`teoz/PlayingSpace.java:109-117`). T9 (merge to
  `feat/sequence-participant-g-wrapper`, then to `main`) is the orchestrator's,
  not yet run as of this entry.

  **Correction to this entry's own original mechanism claim.** The filing
  below said the outline duplicates because `GroupingTile#drawU:267` calls
  `comp.drawU` OUTSIDE the `isBackground()` guard at `:262` — true, but not
  why a duplicate rect appears rather than nothing. Verified against the Java
  at T8 close-out: **`AbstractComponent#drawU:142-149`** dispatches to
  exactly ONE of two halves per call — `drawBackgroundInternalU` when
  `context.isBackground()`, `drawInternalU` otherwise, never both, with an
  EMPTY default at `:139-140`. `GroupingTile:267`'s unconditional
  `comp.drawU` call is therefore safe on its own — every other component
  silently no-ops on its off-pass through that empty default. What makes a
  grouping frame draw twice is that `ComponentRoseGroupingHeader` OVERRIDES
  BOTH halves (`:126-133` background, `:135-159` foreground) and draws the
  same `URectangle` in each. The fix this mission built is therefore a
  two-half component (D4), not a guard removed from one call site.

  **Verdict, measured** (`sequence-ratchet-adjudicate.ts`, 1141 fixtures,
  skip 17 — identical parser-refusal set at every ref, see below): vs
  `1aa15960` (the predecessor's tip) — artefact=63 substructure=13
  regression=2 inconclusive=18 improved=97 unchanged=948, Σ weightedScore
  1 241 626 → 1 219 837 (−21 789). Vs `main` (`e10c88e9`): Σ 1 291 577 →
  1 219 837 (−71 740). The 2 `regression` and the 1 score-rising
  `inconclusive` that survive the classifier are all three adjudicated
  **benign** — correct nodes added to documents already larger than their
  goldens, a shape the classifier's own rules cannot recognise as anything
  but a rise. See `DIVERGENCES.md` "Background-pass rollout" for the
  mechanism. No unadjudicated rise remains anywhere in the 1141.

  **All 10 of the predecessor's blocking fixtures are now `improved`**:
  `bifuzu-54-gefo004` 549→254, `murori-42-pabo946` 333→150, `panopa-36-
  muti317` 792→385, `pixopo-04-zitu732` 305→133, `rotila-89-juri637`
  256→116, `tusoga-11-gabe405` 615→292, `vesaze-51-ceji187` 381→194,
  `xegufe-25-paji965` 305→133, `xujoga-62-lacu610` 289→135, `xupozu-13-
  numi050` 305→133. `pixopo-04-zitu732` matches its golden 20/20 and
  `kejoke-76-curu931` matches 102/102, closing the mission's own README
  scope measurement exactly.

  **What the mission itself found and fixed before close-out.** The first
  cut routed `ref` frames through the same `ComponentRoseGroupingHeader`
  two-half port as `group`/`alt`/…, drawing a background outline and a
  `[label]` comment box the jar never draws for a `ref`. Wrong: upstream
  builds a `ref` as a `ReferenceTile` (`TileBuilder.java:174-176`), not a
  `GroupingTile`, whose component is `ComponentRoseReference` — a different
  class with no background half at all. `fix(T7)` corrected the 8 fixtures
  this caused and 11 of 12 score-rising `inconclusive`s. Full diagnosis:
  `plans/sequence-frame-background-pass/findings/adjudication.md` §3a/§4.

  **The 17 permanent skips — corrected, not `!include` failures.** Measured:
  every one is a parser refusal (`sequence refused this source at line N
  (syntax)`), identical at `main`, `1aa15960` and here; only
  `nuvoja-46-dezu541` contains an `!include` (already filed above as the
  harness item). Example: `dolice-60-copi767`'s
  `Alice -> Bob [[http://www.google.fr]] : ok` — an inline link on a
  message, unported sequence syntax, filed below as part of
  `sequence-fidelity-residuals`'s command-gap queue, not a preprocessor
  defect.

  **Spin-offs filed, each verified against the Java at T8 close-out (not
  carried over from the original filing unverified):**
  - **`sequence-reference-tile`** (NEW, highest value). `ReferenceTile`
    (`teoz/ReferenceTile.java:70-136`) draws through `ComponentRoseReference`
    (`skin/rose/ComponentRoseReference.java:57`), a distinct class with its
    own `xMargin = 2` / `heightFooter = 5` geometry (`:61-62`) and exactly
    one draw method — `drawInternalU` (`:82-138`) — no
    `drawBackgroundInternalU` override anywhere in the class, and
    `ReferenceTile.drawU:127-136` calls `comp.drawU` unguarded, with no
    `isBackground()` test and no `Blotter`. `fix(T7)` routes
    `frameType === 'ref'` through a branch inside the shared
    `renderer-frame-header.ts` port instead of a separate module; the
    faithful structure is its own `renderer-frame-reference.ts` mirroring
    the separate Java class. Deferred as a structural cleanup, not a
    fidelity gap — T7's branch is already measured correct on every
    affected fixture.
  - **`sequence-group-bracket-comment`** (NEW). `group Alpha [beta]` stores
    the title, drops the comment. `TRAILING_BRACKET_CONTENT_PATTERN`
    (`CommandGrouping.java:76-77`, applied `:144-148`) captures the header
    into `m.group(1)` and the bracket body into `m.group(2)`; this port's own
    mirror (`command-grouping.ts:52-55`, applied `:78-79`) already documents
    the gap in its own comment — the bracket body "has nowhere to go"
    (`:72`) — because `FrameEvent` (`ast.ts:154-194`) has one `label` slot
    and no title/comment pair. Measured: **2 of 1427** corpus fixtures use
    the bracket form (`durapi-97-jupo864`, `pizupi-41-logi068`).
  - **`sequence-partition-keyword`** — `partition` is in upstream's
    `CommandGrouping` TYPE alternation (`CommandGrouping.java:67`) and
    absent from this port's grouping regex (`command-grouping.ts:103`,
    `(loop|alt|opt|par2|par|break|critical|group)`).
  - **`sequence-partition-tile`** — `PartitionTile extends GroupingTile`
    (`teoz/PartitionTile.java:58`) overrides `getComponent()` with an
    anonymous `Component` (not `AbstractComponent`) whose
    `drawU(ug, area, context)` never reads `context` (`:66-114`) — so it
    draws its full body on every call, background and foreground alike,
    since `GroupingTile:267`'s call is unconditional and this component
    bypasses `AbstractComponent`'s `isBackground()` dispatch entirely. It
    also overrides `drawCompBackground` (`:206-209`) to span the whole
    diagram width rather than the group's own frame.
  - **`sequence-group-style-cascade`** — `sequenceDiagram.group` /
    `groupHeader` have no SName style bucket: confirmed absent from
    `ELEMENT_BUCKET_SNAMES`
    (`src/core/skinparam-element-buckets.ts:26-*`), so `skinparam`/`<style>`
    cannot override the constants D3 hard-codes in
    `src/diagrams/sequence/frame-style.ts` (whose own doc comment already
    flags the gap, `:6-7`).
  - **`sequence-frame-geometry`** — unchanged from this mission's own D6
    non-goal, restated for the record: frame `x`/`width` derive from
    participant centres plus a flat 20/40; this port's participant heads are
    80px wide against the jar's 38.9 — already filed above as "Global
    participant sizing" (`sequence-command-coverage` T17).

## `sequence-participant-g-wrapper` — EXECUTED 2026-08-27, MERGED via T9 pending

Branch `feat/sequence-participant-g-wrapper` (5 commits).
**Objective met**: fixtures reporting `polygon/@points` diffs went **42 →
487**, records **721 → 7 922** (same 1124 measured fixtures, same 17 skips).
`celego-19-laji937` matches the golden's root-group child sequence tag for
tag. Σ weightedScore 1 291 577 → 1 241 546. Adjudicated vs `main`:
artefact=0 **substructure=557 regression=0** improved=557 inconclusive=27.
Three divergences fixed, all from `teoz/PlayingSpaceWithParticipants
#drawU:218-227`: the lifeline `<g><title>` + hover-rect group
(`ComponentRoseLine.java:74-108`), activations wrapped and moved into the
lifeline pass interleaved per participant
(`LivingSpace#drawLineAndLiveboxes`), and the footbox drawn before the
foreground tiles. **T3 carries essentially all the value** — reverting it
alone drops the win to 45 fixtures / 857 records, so this does not split.

**UNBLOCKED 2026-08-28** — `sequence-frame-background-pass` (above) closed
the gap that halted this mission before merge: all 10 blocking fixtures are
now `improved` and the classifier's remaining 2 `regression` + 1 rising
`inconclusive` are adjudicated benign (`DIVERGENCES.md` "Background-pass
rollout"). The re-pin (`repin-sequence-baselines.ts`) is still not run as of
this entry — it is orchestrator-only (D8) and is T9's job, not either
mission's own.

**Correction to the filing below**: T15's "not one `polygon/@points` record
exists" was true of `celego`, not of the corpus — 42 fixtures already
reported arrow geometry on main. The gain is 11.6x, not zero-to-some.
Also delivered: a `substructure` verdict for
`scripts/sequence-ratchet-adjudicate.ts`. Its `artefact` rule only
recognised a rise that CLOSES the child-count distance; a change that adds
correct substructure INSIDE existing children grows our node mass without
touching the count, and all 552 such rises were mis-called `regression`.

### `sequence-participant-g-wrapper` (original filing)

FILED 2026-08-26 by
`sequence-command-coverage` T15, mechanism measured and verified twice.
**The sequence comparator cannot measure arrow fidelity at all today.** The
jar wraps each participant in `<g><title>A</title><rect/><line/></g>`; this
port emits the bare primitives, so child 0 under `svg/g[1]` is a TAG
mismatch and `compare.ts:222-231` returns — `// structural mismatch — stop
here`. The wrapper also shifts every following child index, so the whole
sibling run mismatches by tag.
Verified by dumping all 30 diffs of `celego-19-laji937`: 4 root dimensions,
the rest tag mismatches (`line vs g`, `rect vs g`, `text vs rect`, `polygon
vs text`), and **not one `polygon/@points` record**.
**Why it matters beyond tidiness**: correct arrow work produces no ratchet
movement — and neither does incorrect arrow work. The whole dressing bucket
is invisible, `diff-census.json`'s sequence buckets describe the tag cascade
rather than arrow quality, and any task told to "make the dressing fixtures
fall" is given an unreachable target, which is precisely the pressure that
produces a fitted value.
Emitting the wrapper should unblock descent for the entire sequence corpus
at once, so this is likely the highest-leverage single change available to
sequence fidelity. Size it against the participant renderer before starting.
See `.agent-notes/T15-comparator-blocks-arrow-descent.md`, and note it
supersedes the conclusion in
`.agent-notes/T13-sequence-ratchet-rise-diagnosis.md:167-172`.

- **`sequence-arrow-background-colour`** — FILED 2026-08-26 by
  `sequence-command-coverage` T15, **NARROWED at that mission's close: the `o`
  fill half is already FIXED.** T15 diagnosed the `o` circle decoration
  filling `#FFF` here against `#000` in the jar, and concluded it needed an
  arrow-background field on `Theme` (`src/core/theme.ts`). T17 found the
  narrower, correct answer inside the sequence renderer and shipped it
  (`43b59774`): `paintOf` (`renderer-arrowhead-glyph.ts`) was mapping
  `getBackgroundColor()` to `theme.colors.background`, where upstream reads
  `getColorBackGround()` (`skin/rose/AbstractComponentRoseArrow.java:66,84-86`)
  → `getColor(PName.BackGroundColor)` (`skin/AbstractComponent.java:105-107`)
  on the **arrow** style. The constant is upstream's own pinned value, not one
  fitted to goldens: `src/main/resources/skin/plantuml.skin` carries
  `arrow { … BackGroundColor black }`.
  **What remains is only the `<style> arrow { BackGroundColor }` hook** — i.e.
  letting a user stylesheet override that value, which T17 deliberately did not
  invent. Verified by probe: `<style> arrow { BackGroundColor #00FF00 }`
  changes the jar's fill to `#0F0`, while `skinparam backgroundColor #FFAA00`
  does not change it at all. Ruled out at the same time and worth not
  re-deriving: it is NOT the page colour (51/51 corpus goldens with an `rx="4"`
  circle are `fill="#000"`, including three on non-white backgrounds) and NOT
  the line colour (`TeozTimelineIssues_0007_Test` pairs `stroke:#F00` with
  `fill="#000"`, because `-[#red]->` overrides `PName.LineColor` only —
  `AbstractMessage.java:69-70`). Small, and it crosses the shared theme seam.

- **`sequence-multiline-command-seam`** — FILED 2026-08-26 by
  `sequence-command-coverage` T5, with the mechanism already measured.
  **The port has no equivalent of upstream's `OK_PARTIAL` dispatch seam.**
  Upstream's `getCandidate` (`PSystemCommandFactory.java:225-246`) lets a
  command claim a multi-line block by returning `OK_PARTIAL`, after which
  `isMultilineCommandOk` (`:238`) consumes the whole block **including its
  closing line** from the iterator — so the closer never re-enters dispatch.
  This port instead re-dispatches the closer through the flat command list
  (`parser.ts:44`'s `handlePendingNote`, which takes the FIRST `.find()`
  match).
  **Consequence, and why it is worth a mission:** the port's sequence command
  order *cannot* mirror `SequenceDiagramFactory#initCommandsList:99-155`.
  Upstream registers `CommandGrouping` at `:126` and the multi-line note
  closers at `:134-137`; because the port's `endCommand`
  (`/^end(?:\s+.+)?\s*$/i`, `command-grouping.ts:103`) also matches
  `end note`, mirroring that order would make a multi-line note pop a
  grouping frame instead of closing. The port's order is therefore
  load-bearing compensation, and `sequence-command-registry.ts` diverges from
  upstream's registration order at **13 seams**, each pinned by
  `tests/unit/sequence/command-registry-order.test.ts`.
  Porting the seam would let the registry be re-mirrored exactly and would
  retire those 13 divergences. Scope is the shared dispatch loop, so it likely
  touches more than the sequence engine — size it before starting.
  See `plans/sequence-command-coverage/decisions.md` D2 (amended 2026-08-26).

- **`sequence-participant-badge-glyph`** — DONE 2026-08-25, same day it was
  filed. Both forms draw: the sprite badge as a rasterised `<image>` and the
  circled character as the filled circle the jar actually emits (three
  goldens confirm no glyph `<text>` accompanies it). The filing's stated
  blocker — "the shared plugin seam carries no `SpriteRegistry`" — **was
  wrong**: registries are not threaded through that seam at all. The parser
  builds one onto the AST (`dot/parser.ts:42`, `board/parser.ts`), and the
  sequence parser was **already** doing it (`sequence/parser.ts:121`). No
  interface change was needed. Recorded because the wrong reason nearly
  bought a deferral the work did not need.
  **Residual — FIXED same day.** The PNG data URI was ~21x the jar's for the
  same sprite. Cause was not detail: both encoders emit 8-bit RGBA, filter 0,
  16448 raw bytes, identical alpha. `png-encoder.ts` emitted DEFLATE STORED
  blocks by design, reasoning the size cost was "negligible" for 64x64
  sprites — backwards, since sprite scanlines are exactly the long identical
  runs LZ77 removes. `deflate-fixed.ts` (fixed Huffman + LZ77, deterministic
  by construction) takes birocu's sprite 16516 -> 679 bytes, now 0.87x the
  jar's own, with pixels byte-identical. Whole-SVG output over the 8 sprite
  fixtures is 0.77x the jar.
- **`sequence-element-style-buckets`** — DONE 2026-08-25. The sequence engine
  read no per-element `<style>`/skinparam buckets and no inline participant
  `#color` either; both now resolve in layout onto `ParticipantGeo`
  (`background`/`border`) in `Participant#getUsedStyles`' own precedence
  (inline over cascade, `Participant.java:88`). Root cause of the bucket half
  was one missing entry: `ELEMENT_BUCKET_SNAMES` carried every OTHER sequence
  participant kind (actor, database, boundary, control, entity, queue,
  collections) but not `participant` itself, so `<style> participant {}`
  resolved to no bucket at all.
- **`gradient-paint-goes-in-defs`** — DONE 2026-08-25, same day it was filed.
  `extractGradientDefs` (`core/svg.ts`) lifts every inline
  `<linearGradient>` out of the drawing body and into the document `<defs>`,
  deduped by id, on BOTH assembly paths (`svgRoot` and
  `klimt/document-shell.ts`). Dedup is exact rather than heuristic:
  `paintToSvg`'s id is a content hash of the resolved
  `color1|color2|policy`, so equal ids mean byte-identical defs — the design
  already anticipated this ("so the def can be deduplicated by the caller").
  The two fixtures that regressed when participants started honouring
  gradient backgrounds (`fadage-04-xoxe727`, `netuvi-29-jiti924`) came back
  301 -> 242, below their pre-bucket 253. Shared emission code, so all
  engines were re-run: no failing-test change anywhere.
- **`dispatch-by-parse-attempt`** — **DONE 2026-08-25**, summary at
  `plans/dispatch-by-parse-attempt/README.md`. `accepts()` is deleted; dispatch
  is `PSystemBuilder#createPSystem`'s parse attempt. All four gates green.
  **This entry's own sizing was wrong and is corrected here**: it said the
  mission "must first give ≥13 engines strict unrecognised-line handling". It
  is 8 — the command-loop engines (batch 3a's T4–T11); the rest are
  single-candidate or not command-loop at all, and chart/packetdiag measured
  empty buckets for exactly that reason. The blocker it named was real, but
  smaller than filed.
  **Residual → `sequence-command-coverage`** (NEW, unbriefed): 163 refusal
  gaps and 194 routing entries share ONE root — sequence commands this port
  does not implement. 62 exo arrows (`CommandExoArrowLeft`/`Right`), 23
  note-factory groups, 13 `CommandGrouping` PARALLEL, and the `CommandArrow`
  named groups (dressing, inclination, lifecolor, url, style, multicast,
  anchor, stereotype). Closing them closes BOTH conformance gates together.
  The work-list already exists per fixture: every pin in
  `refusal-baseline.json` and `routing-baseline.json` carries its refusing
  LINE and the upstream `File.java:line`. **Filter by the LINE, not by the
  gates' `engine` field** — that field is the merged refusal's assumed type
  and D2 keeps the highest-scoring refusal, so 17 sequence gaps read as
  `state` (`DIVERGENCES.md`).
- **`routing-heuristic-repair`** — BRIEFED 2026-08-23 at
  `plans/routing-heuristic-repair/README.md`, not started. **Start here of
  the three**: its prerequisite already landed, and it is the only one of
  them that can proceed today. Re-scoped out of
  `sequence-engine-overclaims-nested-diagrams` batch 4 after that mission
  halted, with **every bucket re-measured** against the live tree rather than
  carried over. Baseline **79 disagreements of 3158**, of which **75 are real
  defects** and 4 are fixtures where the *jar* produced an error page. Nine
  tasks in six batches, ordered by blast radius; **registration order is
  frozen** (its D1). Each bucket carries the file and mechanism it was traced
  to, and — the lesson from the halt — a measurement of *where each fixture
  lands* once its over-claimer declines, which turned up three cross-task
  dependencies that would otherwise have scored as failures.
- **`sequence-engine-overclaims-nested-diagrams`** — **HALTED 2026-08-23 at
  T2**, after batch 1 landed. Do not restart it as written. Its T1 routing
  gate shipped (`ef62ef74`) and is this repo's measuring instrument for
  routing; its D1 is **disproven**. Mirroring `PSystemBuilder.java`'s factory
  order moves the gate **79 → 469** — 25 fixed, **415 newly misrouted** — via
  two measured mechanisms: `sequencePlugin.accepts()` is true for 1351 of
  3158 fixtures, 270 of which are not sequence diagrams; and description
  (`:138`) before state (`:139`) moves 153 fixtures the jar calls STATE. The
  order is **load-bearing**, compensating for heuristic over-claim, not
  merely inverted. Batches 2–5 are superseded by the two entries around this
  one. Full diagnosis: `.agent-notes/T2-registration-order-halt.md`. Original
  filing text follows.
- ~~**`sequence-engine-overclaims-nested-diagrams`**~~ — original filing,
  superseded by the brief above. Found by
  `sequence-root-chrome`'s cross-engine manifest guard. `test-results/
  dot-cache/object/zuvila-56-nuda425/in.puml` is an OBJECT diagram (a `map`
  with a legend containing a nested `{{ }}` sub-diagram) and it renders as a
  document whose **only** `data-diagram-type` is `"SEQUENCE"` — the sequence
  plugin claims the whole source. Symmetrically, **70** of the 1141 fixtures
  filed under `dot-cache/sequence/` do **not** route to the sequence engine
  at all (sampled: two render `CLASS`, one `YAML`). So corpus classification
  and actual routing disagree in **both** directions, and the sequence
  engine's `accepts` (`src/diagrams/sequence/index.ts:36`) is the thing to
  read first. Same defect class as the fixed activity-vs-sequence
  registry-order bug in `.agent-notes/plantuml-sequence-group-empty.md`,
  where `activityPlugin` being registered first let it claim any sequence
  diagram containing a group. Not a rendering bug: every affected fixture
  renders, just through the wrong engine, so no gate catches it. Sized as
  small-to-medium; the risk is that fixing `accepts` moves fixtures between
  engines and therefore moves several diff baselines at once.

- ~~**A5 json/yaml/hcl**~~ — **DONE as data-diagram-conformance (ddc,
  2026-10-28, `plans/data-diagram-conformance/`).** json 14/35/1, yaml 7/31/1,
  hcl 1/2/0 (conformant / structural-match / diverged); the only `diverged`
  rows are the ADR-2b ceiling timafu-94 and yaml/bafemu-96 (below); structural
  manifest 150 clean + 3 ceilings over 92 corpus + 65 authored rows; pins
  json 14 / yaml 7 / hcl 1. `@startfiles` re-ported over klimt
  (`FEntry`/`FilesListing`/`FilesDiagram`): 9/9 corpus + 18/18 authored rows
  byte-exact, new `svg-files` ratchet. Edge emission order (`manageOneNode`
  post-order), title chrome, highlight through duplicate keys, the json
  parser (`JsonParser.java` port: literal number text, escapes, no JSONC
  leniency), hcl `scale`, and the empty-source test (only in the factory
  bases that have it, `PSystemCommandFactory.java:117-122`) all mirrored.
  Follow-ons (ddc, 2026-10-28), each a user decision or its own mission:
  - ~~**json style engine**~~ — **DONE 2026-10-29 by json-style-engine (jse):** all 4
    rows + 13 new authored rows structurally clean; the projection is deleted.
    Was: 4 authored rows stay open (`highlight-stereotype`,
    `style-highlight-block`, `style-header-separator-arrow`, `theme-cerulean`):
    json styling is a hand-keyed projection of the flattened `StyleMap`
    (`src/core/style-map-json-diagram.ts`), not the `Style`/
    `StyleSignatureBasic` engine files/mindmap/wbs/salt use
    (`TextBlockJson.java:138-152,285-286`); `jsondiagram.highlight/.header/
    .separator`, stereotype classes and theme `root`/`node` gradients are
    unread. Mission-sized (121 pinned goldens as the regression surface);
    `plans/data-diagram-conformance/decision-journal.md` row 33.
  - **yaml/bafemu-96-luji978** — one survey diff, `path[57]/@d`: the jar's
    spline has 3 cubic pieces (a sub-pixel stub) where dot-engine emits 2.
    Geometry residue (journal row 20); needs a user-signed ADR-2b ceiling to
    leave `diverged`.
  - **`scale` × `title`** — the title stays unscaled (`renderer.ts` scales the
    drawing before chrome; the jar scales the titled block,
    `TextBlockExporter.java:165`); needs the core scaler. No corpus row.
  - ~~**`<style> jsonDiagram { FontColor X }`**~~ (DONE, jse: authored
    `json/diagram-fontcolor-no-node` clean) without a `node` block is unread
    (`computeDataDiagramNodeOverride`, core) — part of the style-engine item.
  - **files annotation blocks** — the parser still consumes `legend … end
    legend` etc. (G0b/T6 wiring); the jar treats `/x` inside one as a file
    entry (`FilesDiagram.java:80-86`). Kept per D3's "keep the parse"; draws
    nothing either way. User call whether to drop the parse.
  - **Empty-source follow-ons** — dot's blank/comment-only bodies list raw
    lines where the jar lists its post-`removeInitialNoise` trace
    (`dot/parser.ts#documentLineOf`, `error-diagrams.ts#errorSvg`;
    error-vs-error); `emptySvg` lists one line where the jar lists two
    (`PSystemCommandFactory.java:118-121`, 14 px); `@startuml` + only
    `skinparam handwritten true` → jar CLASS "Please use '!option handwritten
    true'" 287×36, ours 16×16; git/def/jcckit have no plugin.
  - **jse follow-ons (2026-10-29)** — files' `<style>`/`skin` error handling
    diverges from `StyleExtractor.java:115-135` (a rejected `<style>` keeps
    earlier blocks; a bad `skin` still applies `<style>`; jse journal row 14);
    dead code made dead by jse (`resolveGlobalFontName`,
    `BuildRowsOptions` font fields, `NodeStyleJson.text.fontSize` +
    `scale-geo.ts#scaleNodeStyle`, the unread theme `json` seeds — public type,
    rows 19/22/25); `columnWidths` caps the value column at `MaximumWidth + 10`
    where `getWidthColB` (`TextBlockJson.java:200-262`) has none (row 19, verify
    first); the authored `hcl/style-ignored.svg` is a jar error page, so it never
    pinned what its name says (row 7); core `TextStyle.fontWeight` types only
    normal/bold/700 (row 22).
  - ~~**json family positional parity**~~ — **DONE 2026-10-30 by
    json-family-parity (jfp):** all 70 non-conformant json/yaml/hcl rows
    diagnosed (`plans/json-family-parity/diagnosis/ledger.md`); jar
    `getPosition`/`Mirror` ported (0 movers: the root is alone in rank 0);
    `scale` now applied at emit (nuzaje 133.6 → 2.8, timafu 64.1 → 0.8); empty
    containers get the jar's engine size (11 rows fall); remainder is graphviz
    2.38 vs modern arithmetic, recorded in DIVERGENCES (Smetana-backed types).
    New shrink-only gate `oracle/goldens/json-family-positional.json`.
  - **jfp follow-ons (2026-10-30)** — closed by json-family-followons (jff,
    2026-10-30; hashes resolve through tag `jff/pre-squash`): ~~(1) labelless
    record~~ closed without code (jff D2: the explicit `''` label reproduces
    Smetana's no-extent outcome; DIVERGENCES "Smetana-backed diagram types");
    (2) core `inches()` 6-dp — **open by ruling** (user, 2026-10-30, "leave
    it"); ~~(3) dot-engine re-render~~ filed as
    `docs/graphviz-issues/37-rerender-not-idempotent.md` (jff T1a 83b7e7e82;
    native libgvc is idempotent across `gvFreeLayout`); ~~(4) dead json `scale`
    plumbing~~ removed (jff T1b 162e0fea9); ~~(5) scale × title~~ fixed — the
    renderer hands core a raw 1x block and core scales the chromed block (jff
    T2a 687b29e95, T2b 9934e53a4); ~~(6) najoba/tadari/vapoda notes~~ reworded
    to U-REC, timafu too (jff T0b ef788ad53, b0 close a7ab8240c).
  - ~~**Authored fixtures worth adding**~~ — landed in jff T0b:
    `yaml/style-root-fontcolor`, `json/title-handwritten`, `json/title-narrow`,
    `{json,yaml,hcl}/title-scale`, `json/title-scale-max-width`,
    `json/caption-scale` (caption is not json-family chrome: a scaled error page).
  - ~~**jff follow-ons (2026-10-30)**~~ — **closed by document-background-paint
    (dbp, 2026-11-02); hashes resolve through the local tag `dbp/pre-squash`.**
    (a) `#000000` back colour: `d63a6bf7d` (`isSolidNonDefault` removed; the
    finalizers call `backcolorPaint`). (b) json/yaml unit tests stamp
    `diagramType`: `5f6b08358`. (c) gradient json back colours: `d63a6bf7d` +
    `5f6b08358`.
  - **`tests/visual/data/*.json` refresh** — the committed manifests carry
    hand-authored rows and have drifted from ~/git/pdiff (`.agent-notes/
    ddc-T0c.md`); a regeneration must preserve them.
- ~~**S1L-i / S1L-j / S1L-e**~~ — **already DONE, rows corrected 2026-08-18.**
  All three closed inside `s1l-tail-fix` (F1-b `7e8d101c` for the multi-line
  display; codabo/nixura/xufexu conformant; description at 352/356 with only
  the 4 permanent exclusions). Their mission-index rows had never been
  flipped from `todo`/`wip`; nothing to plan here.
- ~~**`state-composite-inner-canvas`** / **`state-declared-size-fix`**~~ —
  **DONE 2026-08-18 (mission-index SI28 diagnosis, SI29 fix).**
  The halt stands (its premise was false); the survey it asked for is
  `plans/state-declared-size-diagnosis/` (**SI28**, closed), which gave each of
  the **94 mismatched fixtures** a `file:line` mechanism and re-partitioned
  them into **24 true-cause groups**. The fix mission it named,
  `plans/state-declared-size-fix/` (**SI29**, closed, branch
  `fix/state-declared-size`), executed all 5 batches: **74 harness rows went
  exact**, corpus **2481 → 2555 exact** declarations, mismatched 144 → 62,
  unmatched fixtures 4 → 0, `size-backlog.json` 91 → 63 entries, DOT EQUAL
  state 268/268. Two rows grew, both ruled and journaled. Full scoring:
  **`plans/state-declared-size-fix/findings/CLOSE-OUT.md`**.
  **What is left here, in the order to pick it up:**
  - ~~**`creole-exposant-port`**~~ — **DONE 2026-08-19 (mission-index SI30,
    branch `feat/creole-exposant-port`).** `CommandCreoleExposantChange` +
    `FontPosition` ported through klimt core and the description, class and
    state text emitters; `juvagu-33`'s ruled grown row (`s1 width idx1`,
    83.57 px) is **exact**, and the three authored fixtures
    (`exposant-01-class`, `exposant-02-usecase`, `exposant-03-state`) match
    their oracles. Close-out: `plans/creole-exposant-port/README.md`.
    **What it did not cover:** sequence/activity/WBS creole (`<sup>` stays
    literal there — no creole pipeline, D6), `TileText` (unported, no
    consumer), `<math>`/KaTeX (D6), and T5's documented ~0.667 px sup/sub
    baseline residual (`renderer-box.ts#runBaseline`).
  - ~~**the follow-on fix batch**~~ — **DONE 2026-08-19 (mission-index SI31,
    branch `fix/state-residual-fix-batch`).** All five diagnosed fixes
    landed (G20a, G20b, G21, G17, G5) plus G15 (joined mid-mission,
    reclassified out of `docs/graphviz-issues/15-*`). **13 of 16 target rows
    exact**; 3 stayed open with a jar-cited or hypothesis mechanism
    (`pavuzo-79-zodu430` — dot-engine defect, filed
    `docs/graphviz-issues/17-ortho-xlabel-canvas-reservation-short.md`;
    `jetuse-93-gopi146` — G21 structurally inert, hypothesis journaled;
    `kejabo-83-vinu490` — dot-engine order-invariant on this graph,
    hypothesis journaled, G20a's fix kept anyway per D5's flat-net rule).
    Full scoring: `plans/state-residual-fix-batch/README.md`'s "Close-out
    (2026-08-19)" section. **What it spun out, in the order to pick it up:**
    - ~~**retire the T5 ink-only-clip divergence**~~ — **DONE 2026-08-19
      (mission-index SI32, branch `fix/state-anchor-clip-retire`).** T2
      ported `DotStringFactory.solve`'s edge loop at its true scope — per
      graphviz layout result, clipping at construction
      (`state-composite-pass.ts:370`, `layout.ts:178`) — so the ink walk and
      the renderer now read the same clipped `TransitionGeo.points`; the old
      `DIVERGENCES.md` entry was deleted (T3) because its premise (renderer
      draws unclipped, ink walk clips) is now false. T3 filed a NEW, narrower
      divergence in its place: `DIVERGENCES.md` under "State diagrams" —
      this port always clips against the raw `result.clusters` box, but
      upstream adjusts that box first for composites with a direct
      border-point child (`SvekEdge.java:660-663` →
      `Cluster.java:410-430`'s `FrontierCalculator`); reachable on exactly
      2 of the 41 moved fixtures (`pesita-10-dene726`/`AA`,
      `viroxo-69-fito663`/`comp1`), both still moving toward the jar under
      T2's clip, `pesita` retaining the largest residual spot-checked this
      mission. Porting `FrontierCalculator` is unscoped (candidate below).
    - **port `FrontierCalculator`'s border-point clip-rect adjustment** —
      `Cluster.java:410-430` (`manageEntryExitPoint`, called from
      `SvekEdge.java:660-663` before the `:671` clip). This port's state
      clip (`state-transition-clip.ts`) always uses the raw graphviz cluster
      box; upstream reassigns it for composites with border-point children,
      gated by `ClusterDotString.java:101-105`
      (`entityPositionsExceptNormal().size() > 0`). Reachable on 2 fixtures
      today (`pesita-10-dene726`, `viroxo-69-fito663`); see the
      `DIVERGENCES.md` "State diagrams" entry filed by SI32 T3 for measured
      rect deltas. Unmeasured: what the adjusted rect would do to the clip
      *result*, not just what the rects are. Second port of upstream
      arithmetic (`FrontierCalculator` itself, not just its call site) —
      scope it as its own task before starting.
    - **port `alignEdgesAtLabelNodes`** — `svek/DotStringFactory.java:461-463`
      runs it between the clip loop and `manageCollision`, gated on
      `DotSplines.ORTHO`; it collects nodes whose entity name starts with
      `transition_` and aligns edges through them
      (`DotStringFactory.java:475-508`). Unported anywhere in this repo.
      Relevant because state's `linetype ortho`/`polyline` path is where
      SI31 left `pavuzo-79-zodu430` open — **but SI31 attributed that
      residual to a dot-engine canvas-reservation gap
      (`docs/graphviz-issues/17`), and the relationship between the two is
      UNEXAMINED — do not assume they are the same mechanism.**
    - **port `manageCollision` for the state engine** — ported for the class
      engine only, at `class-edge-label-anchor.ts:199` (from
      `SvekEdge.java:1205-1216`). State has no equivalent pass. Whether
      state needs it is not assessed here.
    - **`pavuzo-79-zodu430`** — consume the dot-engine fix for
      `docs/graphviz-issues/17-*` once the engine ships a corrected ortho
      `xlabel` canvas reservation (currently ~1.58pt short of native
      graphviz on byte-identical input).
    - **`jetuse-93-gopi146`** — verify T3's nested-cluster sizing hypothesis
      against a controlled native-`dot` A/B before filing as a dot-engine
      issue (D6: journaled, not chased, until then).
    - **`kejabo-83-vinu490`** — verify T6's order-invariance hypothesis with
      a clean, non-confounded A/B (same label-emission mode — `xlabel` vs
      `label` — on both sides) before filing.
    - **`oracle/goldens/state/size-backlog.json`'s five G5 ceilings**
      (`pacami-67-dafe414`, `tofezi-64-koda860`, `xojudi-20-keco020`,
      `decede-10-buvu414`, `gokife-89-boja382`), still pinned at ~0.013888
      each though the declared-size row they bounded closed — tighten or
      delete, never loosen.
    - **T3's two stale doc comments** (`state-composite-pass-types.ts:46`,
      `state-transition-label.ts:207,372`) still describe the pre-G21 world
      ("outside this task's write-set") — correct or hand on in a dedicated
      pass.
  - **DOT emission-order divergence** — un-filed. Our DOT declares
    nested-cluster siblings in a different relative order than the jar
    (`bemena-23-zebu249/svek-2.dot:10-11`); this is what forced D4's amendment
    to sorted pairing. SI31/T6 fixed the SAME class of divergence for the
    two composite passes only (`state-composite-pass.ts`,
    `state-composite-autonom.ts`, matching jar's `[*]`-on-first-reference
    creation-tick order) and confirmed it did NOT close `kejabo-83-vinu490`
    for an unrelated reason (dot-engine order-invariance). The **top-level**
    pass is still untouched: jar's outer `svek-2.dot` declares
    `NotShooting, [*], Shooting`; this port still emits
    `NotShooting, Shooting, __initial__`. A real candidate mission, not a
    nicety.
  - **small, unowned** — G9 explicit-composite marker on `State`
    (`state-parse-state.ts`), state note table-grid drawing,
    `Transition.linkNoteColor`, state parser line tracking for
    `DiagramRefusal.line`, the dead `insideAutonomPass` flag.
  - **unresolved with a nextStep** — G16 (`jijuze-43`), G13 (`nimana-36`,
    `bunade-42`, `nimise-04`).
  - **G14 stays deliberately unscheduled** — 30 records / 27 fixtures, every
    row ≤ 0.005 px (`graph-layout.ts:189-194`); 69 of SI29's 99 remaining
    rows are this band. Blast radius is every graph diagram type.
- **`usymbol-ink-rule` residual** — `cacoma-43-poxu615` exact on height and
  every shape, 1px wide. Named in the mission's Outcome; unowned.
- **`class-edge-spline-conformance`** — CLOSED 2026-08-08 by maintainer
  decision, no fix (jar's 2dp control-point quantization,
  `.agent-notes/class-edge-spline-2dp-quantization.md`). Do not reopen.
- **`plans/future/theme-through-dot.md`** — collapse the layout/style two-pass
  split. Explicitly gated on "the port is faithful first". Not now.

## 6. Mission-index rows still open (no brief yet)

From `planning/mission-index.md`; each warrants `/plan-mission` when picked:

- **G5 (sequence / activity SVG conformance)** — the next *depth* pass, and
  the largest unowned tranche: neither type routes through dot-engine, so
  there is no DOT gate and no `svek-N.dot` oracle. **Sequence's half of E4 is
  now answered, not open**: `sequence-oracle-harness` (§3 above, mission-index
  SI33) built and committed the SVG-structural oracle — corpus, diff-baseline
  ratchet, cause census — by extending the existing DOT-less `svg-conformance`
  family (D1), the same decision the json/yaml/hcl family already made.
  Activity's half of E4 is still genuinely open. G5 itself (driving those
  ratchets toward conformance) is unstarted work, distinct from the harness
  that now exists to measure it.
- **E1** full skinparam → theme wiring (`plans/skinparam/` exists as an older
  brief; re-scope against what S1L-h/S1L-g/G-series already wired).
- **E3** CSS class names on SVG (`puml-*`).
- **F1** Markdown integration; **F2** dot-engine npm cutover (pinned tarball
  → published release; `1.5.0` shipped `ClusterGeometry.label` 2026-08-15).
- **Phase C/D** shared infra + new diagram types: SI2 `datetime` (→ Timing D1,
  Gantt D4), SI3 railroad (→ EBNF/Regex), SI4 golem grid (→ Flow; eval
  Salt/Wire); D2/D3 mind-map/WBS (S3 spike first), D5 nwdiag, D6 gitgraph
  (Smetana consumer — dot-engine + named delta, per the 2026-08-09 ruling),
  D8 DITAA, D9 Chen EER. Breadth only after the depth passes above.
- **S3** stub-engine authenticity audit (spike; gates D2).
- **Sprite-transform warnings to `onWarning`** (code review 2026-09-21).
  `src/core/klimt/sprite/svg-nanoparser-transform.ts:51,68` drop an
  unrecognized sprite `transform` with only `console.warn` (allow-listed in
  `eslint.config.ts`'s `no-console` block). No warning carrier is in scope at
  the three call chains (`creole-atoms-image-resolver.ts`,
  `EntityImageDescriptionEmoji.ts`, `EntityImageDescriptionDelegates.ts`);
  full trace in `.agent-notes/cr-core.md`. Same pattern as
  `surfaceSpriteWarnings`. The two port-own allow-listed sites
  (activity `tile-layout.ts`, description `renderer-draw-sequence.ts`) belong
  in the same pass.
- **`EntityImageProtected`'s 20 px border is unported on the DRAW side**
  (cdd-T36, `pijiju-95-xexi872` 0+183). When `skinparam groupInheritance N`
  gives a leaf a `Neighborhood` (`dot/DotData.java:136-151`),
  `GeneralImageBuilder.java:110-114` wraps its `EntityImageClass` in
  `EntityImageProtected(orig, 20, …)`, whose `calculateDimension` is
  `orig.calculateDimension().delta(2 * border)` and whose `drawU` draws the
  original under `UTranslate(border, border)`
  (`svek/EntityImageProtected.java:76-83`). We carry the +40 into the DOT node
  (our label for `B` is byte-identical to the jar's `svek-1.dot`, WIDTH
  81.3625 / rows 36+14+52) but then DRAW the class rect at that OUTER size:
  jar `<rect width="41.363" height="62">`, ours `81.363 x 102`. Fix belongs in
  the class render/geo path (`renderer-group.ts` and the ClassifierGeo box
  builder), NOT in `class-port-rows.ts`.
- **DOT `BGCOLOR`/`color` hex is emitted lowercase, upstream emits uppercase**
  (cdd-T36, cosmetic, 10 of 37 row-port table labels in the class corpus).
  `src/core/svek-dot-emit-labels.ts:17`'s `hex` uses `toString(16)`; upstream
  is `XColor.toHexRGBColor` = `String.format("#%06X", …)`
  (`klimt/awt/XColor.java:127-129`), reached from `svek/SvekNode.java:255,277`
  and `:163,200,218`. Geometrically inert (DOT colour parsing is
  case-insensitive; every affected fixture is `dotEqual: true`), but it is the
  ONLY remaining byte difference between our emitted `RECTANGLE_HTML_FOR_PORTS`
  label and the jar's, so fixing it would make that family byte-exact. One
  `.toUpperCase()`; the file is outside every batch-10 write-set.
- **`Class::member` row-port family: closed, with 6 residuals owned elsewhere**
  (cdd-T36). The measured reach is 22 fixtures, not the 53 A5 guessed; 15 are
  0+0. The open 6 are `gekope-01-ricu859` / `nenepe-70-keri784` /
  `pegeso-72-mana305` (canvas `@width` only, zero ink diffs — T35's `minDim`),
  `xefeme-77-fagu709` (whole drawing X-shifted by exactly 5.001 with an
  identical ink SPAN and zero Y diffs — the same ink-extent walk, measuring the
  left-most edge-LABEL text differently), `bicabi-42-coto932` (one polygon
  vertex, delta 0.011), `pijiju-95-xexi872` (the `EntityImageProtected` item
  above) and `sijisi-94-ripu606` (`allow_mixing` + nested `rectangle`
  clusters: childCount 2 vs 3 and 2 vs 4, one missing `@textLength`; already
  attributed ENT3/GEO1/B4). None is a port-row-sizing defect: the emitted DOT
  table is byte-identical to the jar's for all 22.

---

## Done since 2026-07-04 (older)

Recorded so nobody re-plans them from the old text.

- **Text measurement** — `WidthTableMeasurer` + deterministic oracle
  (S1/S1i, ADR-001); G5 measurer calibration proved 0.000% mean error.
- **Preprocessor** — complete (`!include`, `!define`, `<style>` extraction).
- **Skinparam / theming** — global wiring complete; per-element font/min-width
  cascades (S1L-h, S1L-g); stereotype-scoped and `<style>` cascades landed
  in G2/G4.
- **Scoped `<style>` blocks + business variants** (the old "Mission 5") —
  shipped: hierarchical `parseStyleBlock` in `src/core/skinparam-style-block.ts`
  (mirrors `StyleParser.java`'s tokenizer), per-element `resolveElement*`
  lookups threaded through the description sizer and renderer; business
  actor/usecase `:x:/` and `(x)/` parsed by
  `description/command-table-shorthand.ts` (`actor-business`,
  `usecase-business`).
- **LaTeX** (the old "Mission 4") — E2r L2 (2026-07-15): `<latex>` renders via
  KaTeX, **structural-only, permanent `DIVERGENCES.md` entry, maintainer-
  approved**. `phases.md`'s "out of scope" is superseded.
- Everything in `plans/` dated after 2026-07-04 — the G-series (G0–G8), the
  A/S1L family, `si*` shared-infra, `a2s`, `object-close`, `composite-state-dot`,
  `namespace-cluster-box`, `transition-label-ink`, `usymbol-ink-rule`,
  `constant-single-owner`, `svg-output-size-reduction`. Their READMEs carry the
  outcomes; `mission-index.md` carries the row flips.
