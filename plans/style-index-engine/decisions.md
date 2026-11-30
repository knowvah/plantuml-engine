# Decisions (sie)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #222 --branch feature/parity-queue` on 2026-11-26. Nobody confirmed these;
each records the rejected options and the evidence so the user can audit it.

### D1: This mission is step 1 of the umbrella: the core engine and every caller of the old one

**Decision.** Port upstream's new engine (`c9d62097ff5`, `8a92b93099e`, `96380842043`) and `Stereogroup` into
`src/core/`, move every caller of the old engine onto it, delete the old engine, and wire activity's stereogroup (#221,
#245). Class, description and state keep their per-diagram `Theme` for now. At exit, file one step issue each for
"state queries merged styles per element" (members #292, #238, #244, #243), then description (#250), then class (#220,
#258, and #255/#261 if still open), in that order (T19).

**Rejected.**
- *The whole umbrella in one mission.* The ruling of 2026-11-26 that created the umbrellas says the engines move "one at
  a time, state, then description, then class, each step its own mission with a full survey" (#299 "How", same ruling
  for #222). Retiring the `Theme` cascades (`style-cascade-*.ts`, `style-map-*.ts`, ~40 files) on top of a 200-file
  engine switch would be one unreviewable diff.
- *Engine only, callers later.* Leaves two engines alive across missions. Upstream deleted `StyleSignatureBasic`; a
  long-lived adapter is the structural divergence CLAUDE.md calls the bug.

**Evidence.** `grep -rc "StyleSignatureBasic\." src` = 431 calls; upstream `StyleQuery` mirrors every
`StyleSignatureBasic` method one for one (`StyleQuery.java:65-210`: `of3`, `empty`, `withStereotype`,
`forStereotypeItself`, `withStereostyles`, `addLevel`, `addStar`, `add`, `addClickable`, `mergeWith`), so the caller
move is mechanical per site once each upstream file is read.

**Trap.** The driver relabels #222 `queue:on-branch` when this mission lands. Its members stay `queue:held` until the
step issues name them; T19 files those issues so the queue keeps moving.

### D2: A transitional adapter, alive only between T8 and T13

**Decision.** T8 rewrites `Style`, `StyleBuilder`, `StyleLoader` onto `StyleQuery`/`StyleIndex`, and turns
`StyleSignatureBasic` into a thin adapter (`toQuery()`, `getMergedStyle(b)` = `b.getMergedStyle(this.toQuery())`) so
every commit stays green while T9-T12 move callers area by area. T13 deletes it, and `tests/architecture/
style-engine.test.ts` fails on any import of a removed class.

**Rejected.** *Big-bang switch in one task:* ~250 files in one commit cannot keep the per-task gates meaningful.
*Keeping both engines and comparing at runtime:* doubles the work and leaves dead code.

### D3: Upstream names and files; split only where the complexity hook forces it

**Decision.** Each upstream class becomes `src/core/style/<Name>.ts` (parser classes under `src/core/style/parser/`),
flat like the existing `Value*.ts` and `Specificity.ts` (upstream has them under `style/value/`; the port already put
them flat, and moving 100+ imports changes no behaviour). Where a class exceeds the hook (500 lines, 30 NLOC, CCN 10),
split into `<Name>.ts` plus `<name>-<part>.ts` helpers that keep upstream's method names, each with a `@see`. Comments
in the Java (long design notes in `StyleIndex`, `StyleBuilder`) are summarised in JSDoc with the `file:line`.

### D4: The storage fixtures come from the oracle jar's own `StyleIndex`

**Decision.** T7 rewrites `fixtures/probe/StorageDump.java` against `oracle/dist/plantuml-oracle.jar` (master
`b066ee08c`, which has `StyleIndex`), dumping `StyleIndex#getAllStyles` as `{query: {atoms, level, star}, values}` in
load order. The stock 97a5992 jar and the classpath splice (`newskin`) leave the probe; the `pie`/`radar` hand
adjustments go. The port's tests build `StyleIndex` from `RawStyleParser` + `LegacyStyleFlattener` and compare.

**Rejected.** *Keep the old dumps and translate them:* that measures the old engine, which is what #222 retires.

**Evidence.** `StyleBuilder.java:52` holds a `StyleIndex`; `StyleIndex.java:130-170` (`withLoaded`, `mergeOrAppend`)
fixes the order the dump must show.

### D5: Style errors follow `RawStyleParser` and `PSystemCommandFactory` as of `96380842043`

**Decision.** `style-command.ts` (the port's `CommandStyleMultilinesCSS` failure path) parses with `RawStyleParser`,
prints `Error in style definition: <message>`, and places the error at the block's start plus
`StyleParsingException#getLine()` the way `CommandStyleMultilinesCSS.java` and `PSystemCommandFactory.java` do after
that commit (read both diffs: `git -C ~/git/knowvah/plantuml show 96380842043 -- '*CommandStyleMultilinesCSS.java'
'*PSystemCommandFactory.java' '*CommandExecutionResult.java'`). The CLI pieces of that commit (`Pipe`, `Run`, `Stdrpt*`)
have no port surface and stay unported; journal that with their names.

### D6: Stereogroup lives in core; activity is wired now, state in step 2

**Decision.** Port `stereo/Stereogroup.java` whole into `src/core/stereo/Stereogroup.ts`, with `Colors.applyStyle`
(`klimt/color/Colors.java:221-236`) in `src/core/abel/Colors.ts`. Replace `dispatch-stereogroup.ts`'s partial reader
with calls to it (activity is not a cuca re-mirror engine). State's `STEREO_OPT` single-group grammar (#243) is step 2.

**Evidence.** `grep -rl Stereogroup src` lists activity (8 files) and state (3 files); `dispatch-stereogroup.ts:70-74`
says the inner list and `##`/`###` labels are unported.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. A browser-safe library with no runtime service; the survey, the goldens and the authored
  gates are the instruments.
- **Rollback:** Reversible. Revert the squash commit (or reset to `style-index-engine/pre-squash~N`). No data, schema or
  published API changes; `dist/*.d.ts` is checked unchanged.
- **Scalability:** the trie answers a style query by visiting matching declarations only
  (`StyleIndex.java:187-189`, the trie built at `:171-185`); the port memoises like upstream (`perDiagramMergedStyleCache` per builder, the shared
  cache on the index). Keep both: no module-level mutable cache beyond what upstream holds per index.
- **On-call / failure modes:** (1) a merge winner changes on a conformant row: the survey and verdict-diff catch it;
  (2) a `<style>` the old parser accepted is refused (or the reverse): the authored `group2997` gate and the corpus
  catch it; (3) a shared-cache leak across diagrams (upstream keeps stereotype queries per diagram for this reason,
  `StyleIndex.java:102,199-217`): T6 adds a two-diagram unit test.
- **Backwards compatibility:** no public contract moves. Internal `Style.getSignature()` → `getQuery()`.

## Pre-flight (planning, 2026-11-26, base `f3bdbbff3`)

- [x] Every Modify file in every write-set exists; every Create file's parent directory exists.
- [x] `npm test` green at `f3bdbbff3`: 2378 test files passed, 1 skipped; 51,544 tests passed, 6 expected-fail,
      7 skipped, 6 todo (load average ~32 during the run).
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out; the brief creates no other branch.
- [x] Working tree clean apart from this brief and `.plan-mission-progress.md` (deleted at hand-off).
- [x] Every task spec carries an observability line and a rollback classification.
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- `typecheck`, `build` and `format:check` were not run at planning; T0 runs them on the base.

## Amendment 2026-11-26 (execution, T6): `dist/*.d.ts` cannot stay unchanged

**Finding.** The brief assumes the style engine is internal to the bundle's types ("Data model / API: none public …
`dist/*.d.ts` must not move", stop condition 5, operational readiness "no public contract moves"). It is not:
`dist/plantuml-engine.d.ts` at the mission base emits `declare class Style` (line 3199, its constructor takes a
`StyleSignatureBasic`, line 3266 `getSignature(): StyleSignatureBasic`), `declare class StyleBuilder` (3341),
`declare class StyleKey` (3388), `declare class StyleSignatureBasic` (3436) and the `SignedStyle` interface (2598).
They are not exported by name, but the rolled-up d.ts carries them because exported types reach them
transitively (`FontConfiguration.create(skinParam: ISkinParam, …)` line 1033; `ISkinParam.getCurrentStyleBuilder():
StyleBuilder_2` line 1727).

**Evidence (controlled experiment).** Adding only `getQuery(): string` to `src/core/style/Style.ts` and running
`npm run build` changes `dist/plantuml-engine.d.ts` by exactly two lines (`> /** experiment */`,
`> getQuery(): string;` after line 3265). Reverted; the rebuilt d.ts is byte-identical to the T0 snapshot again.
T1-T5 (new files only, plus `BlocLines.ts`) left both d.ts files byte-identical.

**Contradiction.** T6 must add `Style.getQuery()` (batch-1 overview), T8 must rewrite `Style`/`StyleBuilder`, and
T13 must delete `StyleSignatureBasic`/`StyleKey` (Objective, D1, D2, Done-when). Every one of those moves the d.ts,
so "every class in the Objective exists … and no file imports a removed class" and "`dist/*.d.ts` unchanged" cannot
both hold. Stop conditions 4 and 5 apply: halted after T5.

**Question for the maintainer.** Is a change to these non-exported, transitively emitted declarations acceptable
(the exported names and their own shapes unchanged), or must the d.ts stay byte-identical, which would mean either
cutting the transitive reference first (itself a d.ts change) or abandoning the engine switch?

## Ruling 2026-11-28 [sseely]: cut the reference first, then switch

**Ruling.** Cut the transitive reference first, as one task (T6a) committed by itself before T6. After the cut,
stop condition 5 holds again against a new snapshot. The resolvers are internal details.

**The reference, traced again at base `f3bdbbff3`.** One path, not two. A BFS from every `export declare` in
`dist/plantuml-engine.d.ts` reaches the style classes only like this:
`RenderOptions.theme?: Partial<Theme>` → `Theme` → `ThemeColorFields` → `ThemeGraphColors` → `ThemeGraphColorsB` →
`activity.boxStyleOf?: ActivityBoxStyleResolver` and `activity.compositeStyleOf?: ActivityCompositeStyleResolver` →
`Style` → `StyleSignatureBasic` → `StyleBuilder`, `StyleKey`. Remove those two edges and `Style`, `StyleBuilder`,
`StyleKey` and `StyleSignatureBasic` become unreachable from every export. The `FontConfiguration`/`ISkinParam` path
in the amendment above does not reach an export.

**Why the resolvers are internal.** `build-theme.ts:140` is their only writer (`withActivityBoxStyle`,
`withActivityCompositeStyle`). `activity-box-style.ts:144-167` overwrites `boxStyleOf` without checking it, so a value
a caller puts in `RenderOptions.theme` is never read. `BOX_STYLE_AT_KEY` already sits beside `boxStyleOf` on a key
that is not part of the type.

**T6a.**
- Move `boxStyleOf` and `compositeStyleOf` off the public `ThemeGraphColorsB.activity`. Put them anywhere the
  exported types do not reach, for example beside `BOX_STYLE_AT_KEY`.
- Rewire their readers: `gtile-action.ts:210` and `activity-composite-theme.ts:21`.
- **The only d.ts change allowed:**
  - the two fields leave `ThemeGraphColorsB.activity`;
  - the declarations reachable only through them leave the file. That covers the two resolver types, `Style`,
    `StyleBuilder`, `StyleKey`, `StyleSignatureBasic`, `SignedStyle`, `StyleSignature` and their own dependents.

  Every other declaration stays byte-identical. Check this with a diff against `/tmp/sie-base-dts/` (rebuild that
  snapshot from `npm run build` at `f3bdbbff3` if it is gone; T1-T5 left the d.ts identical).
- Then re-snapshot `dist/*.d.ts` to `/tmp/sie-base-dts/`. From T6 on, stop condition 5 and the T19 exit check
  compare against that new snapshot.
- Journal the d.ts diff.
- The commit message carries `BREAKING CHANGE: none in practice`: the removed fields were optional and ignored.
