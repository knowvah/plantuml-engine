/**
 * Concurrent-region (`--` separator) composite pass building — split out of
 * ./state-composite-pass.ts (mission A4 Phase L, 500-line file-cap
 * compliance; pure move, zero behavior change). `ConcurrentStates`' own
 * region-stack assembly is a large, independently-documented mechanism
 * (mechanisms.md §3) — a coherent unit on its own.
 *
 * Mission A4 Phase L iteration 19 (joleju-94-maru748): each `--`-delimited
 * region's OWN pass is now built at the region's OWN, globally-ordered
 * firing-order turn (`buildConcurrentRegionPass`, called from
 * state-svek-composite.ts#resolveRegion, itself asked by the core driver's
 * `minMaxOf` seam) rather than
 * inline, eagerly, from inside `buildConcurrentAutonomSpec` — a region is
 * ITS OWN `Entity` upstream (`GroupType.CONCURRENT_STATE`), unconditionally
 * autarkic (`Entity.isAutarkic`, abel/Entity.java:700-701), participating in
 * `CucaDiagramSimplifierState.getOrdered`'s SAME whole-tree list as every
 * composite (state-composite-classify.ts's `firingOrder` doc has the full
 * mechanism). `buildConcurrentAutonomSpec` now only builds its OWNER's own
 * region-0 content (there is no separate upstream Entity for region-0 — it
 * IS the composite's own direct content, so it still fires INLINE as part
 * of the composite's own firing-order turn) and LOOKS UP each of its
 * regions' already-resolved passes from `ctx.resolvedRegions` — the same
 * "decoupled fire vs. assemble" split iteration 17 established for autonom
 * composites via `ctx.resolvedAutonom` (./state-composite-pass.ts's
 * `resolveMember` doc).
 *
 * Mission G4 S3 (mechanism 6): `combineConcurrentPasses` now threads
 * `buildStateGeoTextFields(s, ...)` onto the returned spec too -- a
 * concurrent-region-OWNING composite (`state X { region1 -- region2 }`) is
 * still wrapped by `InnerStateAutonom`'s own title/border box exactly like a
 * plain (region-free) autonom composite (`measureAutonomWrapper` is already
 * called for this case, above) -- only its INNER content differs (stacked
 * region images instead of a single child pass). See
 * `state-composite-autonom.ts#buildPlainAutonomPass`'s identical threading
 * for the region-free case.
 *
 * Mission G4 S4 (mechanism 7's own concurrent-composite companion --
 * diagnosed while chasing `nelupe-49-xova546`'s regression, a direct read
 * of `ConcurrentStates.java`, not guessed): EACH region's own `inner.
 * calculateDimension()` (the value both `ConcurrentStates.calculateDimensionSlow`'s
 * `Separator.add` stacking-sum AND `drawU`'s `separator.move(dim)` cursor
 * advance use) is `SvekResult#calculateDimension()` -- the SAME ink-extent
 * formula `state-composite-autonom.ts#buildPlainAutonomPass` already applies
 * for a plain composite's own wrapped child pass, NOT the raw dot
 * canvas size `p.result.width/height` this file used exclusively before.
 * `buildConcurrentAutonomSpec`'s own `regionDims` (below) and
 * `combineConcurrentPasses`'s own `yShift` BOTH now use this SAME ink-based
 * per-region dimension -- kept consistent deliberately, since upstream ties
 * both the reported SIZE and the actual STACK POSITION to the identical
 * `calculateDimension()` call. `stackConcurrentRegions`'s own separator gap
 * is `0` (see its own doc comment, state-composite-sizing.ts) -- ALSO a
 * direct-source finding from the same investigation, not independent of it.
 * Jar-verified via the full `size-backlog.json` DOT-parity ratchet
 * (268/268 passing) -- see plans/g4-state-svg/ledger.md S4.
 *
 * @see ~/git/plantuml/.../dot/CucaDiagramSimplifierState.java#simplify
 * @see ~/git/plantuml/.../svek/GroupMakerState.java#getImage
 * @see ~/git/plantuml/.../svek/ConcurrentStates.java
 */

import type { State, Transition } from './ast.js';
import { labelStyleOf } from './state-label-style.js';
import type { DotLayoutResult } from '../../core/graph-layout.js';
import { buildStateGeoTextFields } from './state-sizing.js';
import { MIN_HEIGHT, MIN_WIDTH } from '../../core/svek/image/EntityImageState.js';
import { clusterFonts, clusterGeoFields, clusterStyleOf } from './state-cluster-style.js';
import { measureAutonomWrapper, stackConcurrentRegions, type AutonomWrapper } from './state-composite-sizing.js';
import { computeSvekResultGeometry, type SvekResultGeometry } from './layout-ink-extent.js';
import type { InkBox } from './layout-ink-transition.js';
import { materializeSpecs, clusterPosMapOf, edgePosMapOf, type PosMap } from './state-composite-geo.js';
import {
  type DiagramCtx,
  type PassAccumulator,
  type GeoSpec,
  newAccumulator,
  resolveMember,
  runPass,
  passInkLines,
  sortSpecsByCreationIndex,
} from './state-composite-pass.js';
import { addScopeNotes } from './state-composite-pass-edges.js';
import type { CorePassLinesOf } from './state-composite-pass-types.js';
// SI31 T6 (G20a): imported DIRECTLY, not through `state-composite-pass.ts`'s
// re-export barrel -- that file is outside this task's write-set.
import { pushLocalNodesInCreationOrder } from './state-composite-pseudo.js';
import { makeState } from './state-records.js';
import { concurrentRegionScopeId, pseudoTickKey } from './state-scopes.js';
import { shiftDotLayoutResult } from './state-composite-autonom.js';
import { sweepOrphanNoteEdges } from './state-note-layout.js';
import { resolveEndpoint } from './state-composite-classify.js';
import { passTransitions } from './state-ast-walk.js';

/** One region's (or region-0's) resolved pass — the raw laid-out content
 *  BEFORE any composite-level title/border wrapping (a region has none of
 *  its own upstream: `Display.create("")`, StateDiagram.java:207). Shared
 *  shape for both `ctx.resolvedRegions`' entries (./state-composite-pass.ts)
 *  and region-0's own `ownPass` local, so `combineConcurrentPasses` treats
 *  every stacked slice identically regardless of WHEN it was computed. */
export interface ConcurrentRegionPassResult {
  acc: PassAccumulator;
  result: DotLayoutResult;
  specs: GeoSpec[];
  /** ssd T10: the core pass's lines, `undefined` for a pass with no node (`DiagramCtx.passLines`). */
  lines?: CorePassLinesOf;
  /** A region with nothing in it: the plain box it is drawn as, in place of a pass. */
  emptyRegion?: GeoSpec;
}

/** A region's `Display.create("")` (`StateDiagram.java:207`) is drawn as one no-break space (jar `rr-empty`). */
const EMPTY_REGION_DISPLAY = '\u00A0';

/** `GroupMakerState#getImage` gives a childless group an `EntityImageState`, before it looks at the group's type.
 *  @see GroupMakerState.java:113-114 */
function emptyRegionPass(id: string, creationIndex: number | undefined, ctx: DiagramCtx): ConcurrentRegionPassResult {
  const display = EMPTY_REGION_DISPLAY;
  const text = buildStateGeoTextFields(makeState(id, display, 'normal'), ctx.theme, ctx.measurer);
  const emptyRegion: GeoSpec = {
    kind: 'state',
    id,
    stateKind: 'normal',
    display,
    ...text,
    ...(creationIndex === undefined ? {} : { creationIndex }),
  };
  const size = { width: MIN_WIDTH, height: MIN_HEIGHT };
  return {
    acc: newAccumulator(labelStyleOf(ctx.theme), ctx.theme),
    result: { nodes: [{ id, x: 0, y: 0, ...size }], edges: [], ...size },
    specs: [emptyRegion],
    emptyRegion,
  };
}

/** Whether `owner`'s region `regionNumber` holds no state, no note and no `[*]` (`group.countChildren() == 0`). */
function isEmptyRegion(owner: State, regionNumber: number, ctx: DiagramCtx): boolean {
  const id = concurrentRegionScopeId(owner.id, regionNumber);
  return (
    owner.concurrentRegions[regionNumber - 1]!.length === 0 &&
    !ctx.noteParts.has(id) &&
    !ctx.pseudoCreationIndex.has(pseudoTickKey(id, 'start')) &&
    !ctx.pseudoCreationIndex.has(pseudoTickKey(id, 'end'))
  );
}

/** Whether core has asked every region of `owner` that has a pass. */
export function regionsResolved(owner: State, ctx: DiagramCtx): boolean {
  return owner.concurrentRegions.every(
    (_, i) => ctx.resolvedRegions.has(concurrentRegionScopeId(owner.id, i + 1)) || isEmptyRegion(owner, i + 1, ctx),
  );
}

/** The pass of `owner`'s region `regionNumber` (1-based). Core asks a region's extent before its owner's, so only a
 *  region with nothing in it, whose image is no pass, has none here. */
export function resolvedRegionOf(owner: State, regionNumber: number, ctx: DiagramCtx): ConcurrentRegionPassResult {
  const id = concurrentRegionScopeId(owner.id, regionNumber);
  const resolved = ctx.resolvedRegions.get(id);
  if (resolved !== undefined) return resolved;
  if (!isEmptyRegion(owner, regionNumber, ctx))
    throw new Error(`concurrent region "${id}" resolved out of firing order`);
  return emptyRegionPass(id, owner.concurrentRegionCreationIndexes?.[regionNumber - 1], ctx);
}

/** A region pass with its core lines. */
function regionPass(acc: PassAccumulator, specs: GeoSpec[], ctx: DiagramCtx): ConcurrentRegionPassResult {
  const result = runPass(acc, ctx);
  const lines = ctx.passLines(acc);
  return { acc, result, specs, ...(lines === undefined ? {} : { lines }) };
}

/** Mission G4 S4: `inner.calculateDimension()` — `SvekResult#calculateDimension()`'s
 *  ink-extent-aware bbox of a region's own drawn content, `Math.max`-floored
 *  against the raw dot canvas size for the SAME non-regressing-
 *  floor reason `state-composite-autonom.ts#buildPlainAutonomPass`'s own
 *  `childImg` computation is (see that call site's doc comment — a
 *  composite-internal-labeled-transition residual not yet fully closed).
 *
 *  Mission G4 S6 (mechanism 13's own unmasking cascade, jar-verified
 *  `semala-31-joji042`/`nivanu-50-zajo916`): ALSO returns `computeSvekResult
 *  Geometry`'s own `dx`/`dy` (the SAME `SvekResult#calculateDimension()`
 *  `moveDelta` position correction `state-composite-autonom.ts
 *  #buildPlainAutonomPass` already applies via `shiftDotLayoutResult` for a
 *  PLAIN composite's own child pass) — pre-S6 this file discarded dx/dy
 *  entirely (used ONLY for sizing), leaving every concurrent region's own
 *  member content un-shifted (a consistent +7,+7 absolute-position gap on
 *  every fixture sampled, the leaf-state-box ink rule's own `-1` min-corner
 *  asymmetry — `layout-ink-extent.ts#addNodeInk` — folded into `JAR_INK_
 *  MARGIN(6) - (-1) = 7`). Renamed from `regionInkDim` to `regionInkGeometry`
 *  since it's no longer JUST a dimension.
 *
 *  stdd T6a: exported -- a region re-entering a CLUSTER composite's pass as a
 *  leaf (`state-composite-cluster.ts#buildConcurrentRegionLeaf`) is the same
 *  `SvekResult` image (`GroupMakerState.java:116-117`), sized and shifted by
 *  the same `SvekResult.java:130-135` recipe. */
export function regionInkGeometry(
  p: ConcurrentRegionPassResult,
  // mission skin-file-loading Batch 2: the diagram's own resolved
  // `theme.shadowing` -- see `materializeSpecs`'s own doc comment
  // (state-composite-geo.ts). No corpus fixture combines `skin <name>` with
  // `--`-delimited concurrent regions this iteration, but threading it
  // through avoids a silent per-shape-family gap the SAME way every other
  // `materializeSpecs` call site in this codebase now does.
  shadowing = 0,
): { width: number; height: number; dx: number; dy: number } {
  if (p.emptyRegion !== undefined) return { width: p.result.width, height: p.result.height, dx: 0, dy: 0 };
  const ink = regionGeometry(p, shadowing);
  return {
    width: Math.max(ink.width, p.result.width),
    height: Math.max(ink.height, p.result.height),
    dx: ink.dx,
    dy: ink.dy,
  };
}

/** A region pass's `SvekResult#calculateDimension` geometry over what it materializes. */
function regionGeometry(p: ConcurrentRegionPassResult, shadowing: number): SvekResultGeometry {
  const posMap: PosMap = new Map(p.result.nodes.map((n) => [n.id, n]));
  // mission G4 S5: `materializeSpecs` no longer takes an `outTransitions`
  // accumulator -- see `state-composite-geo.ts#materializeAutonom`'s own
  // doc comment; `computeSvekResultGeometry`'s ink walk recurses into each
  // materialized node's own `.transitions` field directly.
  // SI29 F7 (SI28 G4): this region's OWN `clusterPosMapOf(p.result)` -- see
  // the identical fix at `state-composite-autonom.ts#buildPlainAutonomPass`
  // for the jar derivation. `ConcurrentStates#calculateDimensionSlow` sums
  // each region's `inner.calculateDimension()` (`ConcurrentStates.java:
  // 133-141`), and jar's `inner` is the REAL laid-out SvekResult with every
  // cluster's header-inclusive `rectangleArea` already painted into it.
  const states = materializeSpecs(p.specs, posMap, clusterPosMapOf(p.result), shadowing, edgePosMapOf(p.result));
  return computeSvekResultGeometry(states, passInkLines(p.lines));
}

/** A region pass's ink extent: what the core region pass takes from `minMaxOf` (ssd D4). */
export function regionInk(p: ConcurrentRegionPassResult, shadowing = 0): InkBox {
  return regionGeometry(p, shadowing).ink;
}

/** ConcurrentStates: region 0 (`s.children` — S's own direct pre-separator
 *  content, popScope's doc) stacks visually FIRST, then each synthetic
 *  `CONC1`, `CONC2`, ... region (`s.concurrentRegions`) in declaration
 *  order (`ConcurrentStates`' `inners` list, index 0 = the non-concurrent
 *  leafs build — GroupMakerState.java:124-129). Visual stacking order is
 *  independent of FIRING order (mission A4 Phase L iteration 19 decoupled
 *  the two — see this file's top doc): every region's pass is already fully
 *  resolved in `ctx.resolvedRegions` by the time `s`'s own (shallower)
 *  firing-order turn is reached, so this function only builds region-0's OWN
 *  content, looks up each region, and combines/stacks in SOURCE order.
 *  Inner transitions are partitioned by which region (or neither) their
 *  non-`[*]` endpoint belongs to — our AST has no per-region transition
 *  provenance (a state's `transitions` is one flat array
 *  for the whole scope), so membership is inferred from endpoint id
 *  (best-effort; every fixture in the corpus that exercises this keeps
 *  region membership unambiguous by construction).
 * @see ~/git/plantuml/.../dot/CucaDiagramSimplifierState.java#simplify
 * @see ~/git/plantuml/.../svek/GroupMakerState.java#getImage
 */
/** The key `ctx.resolvedRegions` holds a concurrent owner's own pass under: region 0, before the first `--`. */
export function concurrentOwnPassKey(ownerId: string): string {
  return concurrentRegionScopeId(ownerId, 0);
}

/**
 * The owner's own pass, `createGeneralImageBuilder(filter(group.leafs()))` (`GroupMakerState.java:121-125`): its
 * direct members and notes (dss T3f: a note is a leaf of region 0 too). It is stacked even when it is empty: the
 * owner is still a group, so `getDegeneratedImage` does not answer (`DotData.java:69-71`) and the result is 15x15.
 */
export function buildConcurrentOwnPass(s: State, ctx: DiagramCtx): ConcurrentRegionPassResult {
  const transitions = passTransitions(s.transitions, s.children, s.id, ctx.pseudoCreationIndex);
  const ownBuild = buildConcurrentBranchAcc(s.children, transitions, s.id, s.id, ctx);
  return regionPass(ownBuild.acc, ownBuild.specs, ctx);
}

/** `ConcurrentStates.java#Separator.drawSeparator`'s local `DASH` constant --
 *  the dashed separator line's own length is `dimTotal.getWidth() + DASH`
 *  (8), NOT the bare content width -- jar-verified `nelupe-49-xova546`
 *  (`s7_2`'s own separators span x=12..122, content width 102, 102+8=110=
 *  122-12). See `combineConcurrentPasses`'s own separator-geometry doc
 *  comment for the full x1/x2/y derivation. */
const SEPARATOR_LINE_DASH = 8;

export function buildConcurrentAutonomSpec(s: State, ctx: DiagramCtx): Extract<GeoSpec, { kind: 'autonom' }> {
  // ssd T10: the core driver resolved the own pass when it asked its extent (`state-svek-composite.ts`).
  const ownPass = ctx.resolvedRegions.get(concurrentOwnPassKey(s.id)) ?? buildConcurrentOwnPass(s, ctx);

  // Every region is strictly DEEPER than `s` (firingOrder's doc,
  // state-composite-classify.ts), hence already resolved earlier in the
  // same driver-ordered `minMaxOf` seam -- a pure lookup, never a build.
  const regionPasses = s.concurrentRegions.map((_, i) => resolvedRegionOf(s, i + 1, ctx));

  // Visual stacking order matches SOURCE order (region 0 on top).
  const passes = [ownPass, ...regionPasses];

  // mission skin-file-loading Batch 2: explicit arrow (not a bare
  // `passes.map(regionInkGeometry)` point-free reference) -- `regionInkGeometry`
  // now takes a second `shadowing` param, and `Array#map`'s own callback
  // signature `(item, index, array)` would otherwise silently pass the
  // per-pass INDEX as `shadowing`.
  // G11 (state-declared-size-fix T10): `undefined` only when `passes` is
  // empty (no separator was ever seen, so `stackConcurrentRegions` returns
  // {0,0} regardless) -- HORIZONTAL matches the pre-G11 formula this port
  // always applied.
  const separator = s.concurrentSeparator ?? 'HORIZONTAL';
  const stacked = stackConcurrentRegions(
    passes.map((p) => regionInkGeometry(p, ctx.theme.shadowing ?? 0)),
    separator,
  );
  const clusterStyle = clusterStyleOf(s, ctx.theme, true);
  const wrapper = measureAutonomWrapper(s, stacked, ctx.theme, ctx.measurer, clusterFonts(clusterStyle, ctx.theme));
  return combineConcurrentPasses(s, passes, wrapper, stacked, ctx);
}

/** Build and run ONE region's (or region-0's) pass — called either directly
 *  from state-svek-composite.ts#resolveRegion (a real `--` region,
 *  via `buildConcurrentRegionPass` below) or inline from
 *  `buildConcurrentAutonomSpec` (region-0, `s.children`, which has no
 *  separate upstream Entity/firing-order entry of its own). */
function buildConcurrentBranchAcc(
  states: readonly State[],
  transitions: readonly Transition[],
  scopeId: string,
  noteScopeId: string,
  ctx: DiagramCtx,
): { acc: PassAccumulator; specs: GeoSpec[] } {
  // Mirrors both sibling `newAccumulator` call sites (state-composite-pass.ts,
  // state-composite-autonom.ts): a region's pass sizes its labels alike.
  const acc = newAccumulator(labelStyleOf(ctx.theme), ctx.theme);
  // G5 C3, mechanism 16 shape half: `insideAutonomPass` -- a concurrent
  // region/branch is its OWN separately-fired pass (mirrors
  // `buildPlainAutonomPass`'s identical scoping, state-composite-
  // autonom.ts's own doc comment) whose `result.width`/`height` feeds
  // `measureAutonomWrapper`/`stackConcurrentRegions` -- the SAME class of
  // ALREADY-PARKED floor-formula risk, deferred for the same reason.
  const childCtx: DiagramCtx = { ...ctx, insideAutonomPass: true };
  // SI31 T6 (G20a): mirrors `state-composite-autonom.ts#buildPlainAutonomPass`
  // -- a region's own pass declares its nodes to graphviz in jar creation
  // order too (`pushLocalNodesInCreationOrder`'s doc comment has the read).
  const { memberSpecs, pseudoSpecs } = pushLocalNodesInCreationOrder(
    acc,
    states,
    (c: State) => resolveMember(c, acc, childCtx, undefined),
    { id: scopeId, transitions, pseudoCreationIndex: ctx.pseudoCreationIndex },
  );
  const noteSpecs = addScopeNotes(noteScopeId, childCtx, acc);
  // dss T3f: `state-composite-autonom.ts#buildPlainAutonomPass`'s sweep; a note's
  // `Link` is attempted at this pass too (`GroupMakerState.java:101-108`).
  sweepOrphanNoteEdges(acc, ctx.notePool, ctx.consumedNotes, (id) => resolveEndpoint(id, ctx.classify));
  return { acc, specs: sortSpecsByCreationIndex([...pseudoSpecs, ...memberSpecs, ...noteSpecs]) };
}

function runOneConcurrentBranch(
  states: readonly State[],
  transitions: readonly Transition[],
  scopeId: string,
  noteScopeId: string,
  ctx: DiagramCtx,
): ConcurrentRegionPassResult {
  const { acc, specs } = buildConcurrentBranchAcc(states, transitions, scopeId, noteScopeId, ctx);
  return regionPass(acc, specs, ctx);
}

/** Build ONE `--`-delimited region's own pass — mission A4 Phase L
 *  iteration 19's firing-order entry point, called from
 *  state-svek-composite.ts#resolveRegion at the region's
 *  OWN (globally-ordered) turn, never from `buildConcurrentAutonomSpec`
 *  directly. `owner.transitions` is filtered to this region's member ids —
 *  same best-effort endpoint-id partitioning `buildConcurrentAutonomSpec`
 *  already used for region-0 (see this file's top doc). */
export function buildConcurrentRegionPass(
  owner: State,
  regionIndex: number,
  members: readonly State[],
  ctx: DiagramCtx,
): ConcurrentRegionPassResult {
  // Mission G4 S6, mechanism 14: `scopeId` was `owner.id` (the SAME string
  // for every region), so `scopedPseudoIds` (state-composite-pass.ts)
  // collapsed EVERY region's own `[*]` pseudo-anchor onto the identical
  // `__init_<owner.id>`/`__final_<owner.id>` id -- `buildStateUidPlan`
  // (renderer-uid.ts) keys its `ent%04d` uid Map by that string, so the
  // LAST region visited silently overwrote every earlier region's own uid.
  // `concurrentRegionScopeId` already computed the correct PER-REGION id
  // for `noteScopeId` (below) -- reuse the SAME value for `scopeId` too,
  // matching jar's own per-region anchor naming (`s7_2.CONC1..start.CONC1`
  // vs region-0's own `s7_2..start.s7_2`, nelupe-49-xova546).
  const scopeId = concurrentRegionScopeId(owner.id, regionIndex + 1);
  const transitions = passTransitions(owner.transitions, members, scopeId, ctx.pseudoCreationIndex);
  return runOneConcurrentBranch(members, transitions, scopeId, scopeId, ctx);
}

/**
 * mission G4 S6, mechanism 13: builds BOTH the flat `localStates` (a plain
 * region-order concatenation) AND the per-region-grouped `regions` field, plus the
 * dashed `separators` between each pair of stacked regions --
 * `ConcurrentStates.java#drawU`'s own loop: draw region i's content, move
 * the cursor by region i's own extent, THEN (if not the last region) draw a
 * separator spanning the FULL content extent at the new cursor position.
 *
 * G11 (state-declared-size-fix T10): `Separator.move`/`drawSeparator`
 * (`ConcurrentStates.java:75-89`) key the STACK AXIS on the same
 * `s.concurrentSeparator` `stackConcurrentRegions` already branched on --
 * HORIZONTAL (`--`) moves the cursor down (y) and draws a horizontal rule;
 * VERTICAL (`||`) moves it right (x) and draws a vertical rule. Separator
 * x1/y1/x2/y2 are LOCAL (pre dx/dy-shift, matching `localPositions`'s own
 * convention): the cross-axis coordinate is 0 (the composite's own
 * wrapped-child-content origin, `InnerStateAutonom.getSpaceYforURL`'s
 * `MARGIN` offset — already folded into `spec.offset.x`/
 * `materializeAutonom`'s `dx`, so 0 here is correct, not a placeholder);
 * the rule's own length is `stackExtent + SEPARATOR_LINE_DASH` (the SAME
 * `dimTotal.getWidth()`/`getHeight()` `stackConcurrentRegions` already
 * returns, passed in as `stacked`). jar-verified `nelupe-49-xova546`
 * (HORIZONTAL): composite box x=7, `spec.offset.x`=`MARGIN`=5 -> absolute
 * x1=12 (jar's own `x1="12"`); contentWidth=102 -> absolute x2=12+102+8=122
 * (jar's own `x2="122"`).
 */
function combineConcurrentPasses(
  s: State,
  passes: readonly ConcurrentRegionPassResult[],
  wrapper: AutonomWrapper,
  stacked: { width: number; height: number },
  ctx: DiagramCtx,
): Extract<GeoSpec, { kind: 'autonom' }> {
  const clusterStyle = clusterStyleOf(s, ctx.theme, true);
  const vertical = s.concurrentSeparator === 'VERTICAL';
  const stackExtent = vertical ? stacked.height : stacked.width;
  const localStates: GeoSpec[] = [];
  const regions: { specs: readonly GeoSpec[] }[] = [];
  const separators: { x1: number; y1: number; x2: number; y2: number }[] = [];
  let shift = 0;
  const allNodes: DotLayoutResult['nodes'] = [];
  const allEdges: DotLayoutResult['edges'] = [];
  const allClusters: NonNullable<DotLayoutResult['clusters']> = [];
  for (let i = 0; i < passes.length; i++) {
    const p = passes[i]!;
    // mission G4 S6: apply THIS region's own ink-extent `moveDelta`
    // position correction (`geom.dx`/`.dy`) BEFORE stacking -- see
    // `regionInkGeometry`'s own doc comment for why this was missing
    // pre-S6 (a consistent +7,+7 absolute-position gap, jar-verified).
    const geom = regionInkGeometry(p, ctx.theme.shadowing ?? 0);
    const shiftedResult = shiftDotLayoutResult(p.result, geom.dx, geom.dy);
    // dss T3f: a note's Opale reads its connector from these edges
    // (`state-composite-geo.ts#materializeAutonom`), in the nodes' own frame.
    // stdd T6a: the region's clusters travel too -- a non-autarkic group inside a
    // region (`state b { state c }` with `c -> d`, darime-88) is a `Cluster` of
    // that region's own svek pass (`GroupMakerState.java:139-149`, `svek-2.dot`'s
    // `cluster6`), and `materializeCluster` reads its box from this result
    // (`state-composite-geo.ts`); without it the cluster fell to the dashed box.
    const placed = shiftDotLayoutResult(shiftedResult, vertical ? shift : 0, vertical ? 0 : shift);
    allNodes.push(...placed.nodes);
    allEdges.push(...placed.edges);
    if (placed.clusters !== undefined) allClusters.push(...placed.clusters);
    localStates.push(...p.specs);
    regions.push({ specs: p.specs });
    shift += vertical ? geom.width : geom.height;
    if (i < passes.length - 1) {
      separators.push(
        vertical
          ? { x1: shift, y1: 0, x2: shift, y2: stackExtent + SEPARATOR_LINE_DASH }
          : { x1: 0, y1: shift, x2: stackExtent + SEPARATOR_LINE_DASH, y2: shift },
      );
    }
  }
  return {
    kind: 'autonom',
    id: s.id,
    display: s.display,
    offset: wrapper.childOffset,
    width: wrapper.width,
    height: wrapper.height,
    regions,
    separators,
    localStates,
    localPositions: {
      nodes: allNodes,
      edges: allEdges,
      clusters: allClusters,
      width: wrapper.width,
      height: wrapper.height,
    },
    ...buildStateGeoTextFields(s, ctx.theme, ctx.measurer),
    ...clusterGeoFields(s, clusterStyle, ctx.theme, ctx.measurer),
    ...(s.creationIndex !== undefined ? { creationIndex: s.creationIndex } : {}),
  };
  // #lizard forgives -- faithful port of ConcurrentStates' vertical stack;
  // most of this function is a single accumulation loop.
}
