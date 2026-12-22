/**
 * Svek-pass builder (mission A4/T4) — walks the composite tree, building one
 * `DotInputGraph` per "pass boundary" (the top-level diagram, or an autonom
 * composite). ssd T10: nothing here lays a pass out. The core svek driver
 * (`CucaDiagramFileMakerSvek#getTextBlock`, ./state-svek-composite.ts) runs
 * every pass in upstream's own order, and asks each nested pass's dimension
 * of the `minMaxOf` seam deepest first; state builds that composite's spec
 * there, and `runPass` hands the accumulator to `ctx.layoutPass`, which
 * reads the core pass back in state ids. `resolveMember`'s tree-assembly
 * recursion READS each autonom composite's already-built result from
 * `ctx.resolvedAutonom` when it reaches one; the driver's order guarantees
 * the lookup hits, as any autonom composite it reaches is a descendant,
 * hence printed (and resolved) earlier.
 *
 * Non-autonom composites are NOT a pass boundary: their members recurse
 * straight into the CURRENT pass's node/edge/cluster accumulator, nested via
 * `DotInputCluster.parentId` — matching `GroupMakerState.getImage()`, which
 * is only ever invoked for autonom groups (mechanisms.md §3, bajelo-54-dixe684
 * confirms an autonom pass can itself contain nested clusters for its own
 * non-autonom children).
 *
 * Two independent outputs come out of the same walk: the flat
 * `PassAccumulator` (nodes/edges/clusters — what actually gets laid out and
 * DOT-emitted) and a `GeoSpec` TREE (what the renderer needs — real visual
 * nesting, not the emitter's flat `parentId` scheme).
 *
 * The cluster-id counter and `addScopeNotes` live in
 * ./state-composite-pass-edges.ts (500-line file-cap compliance, split the
 * same way ./state-composite-cluster.ts et al. were earlier); every user
 * imports them from there.
 * The edges themselves are core's: `CucaDiagramFileMakerSvek` builds them
 * from the AST's links (#334). `PassAccumulator` itself moved to
 * ./state-composite-pass-types.ts alongside `DiagramCtx`/`GeoSpec` (same
 * split, same rationale: both this file and state-composite-pass-edges.ts
 * need the type, so it has to live below both in the import DAG).
 *
 * @see ~/git/plantuml/.../svek/GroupMakerState.java
 * @see ~/git/plantuml/.../dot/CucaDiagramSimplifierState.java#simplify
 */

import type { State, StateDiagramAST } from './ast.js';
import { labelStyleOf, type LabelStyle } from './state-label-style.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { DotLayoutResult } from '../../core/graph-layout.js';
import { buildStateGeoTextFields, hidesEmptyDescription } from './state-sizing.js';
import { classifyDiagram, resolveEndpoint } from './state-composite-classify.js';
import { hasLocalContent } from './state-composite-detect.js';
import { stateLeafSize } from './state-leaf-node.js';
import { regionLeafItems, resolveClusterComposite } from './state-composite-cluster.js';
import { isTransparentColor } from '../../core/paint.js';
import type { StateClusterStyle } from './state-cluster-style.js';
import { inlineBack, resolveStateBodyFill, stateRoundCornerOf } from './state-render-colors.js';
import { hasCallerTheme } from '../../core/style-caller-theme.js';
import { resolveBareOrBackColor } from '../../core/color-override.js';
import { buildNoteGraphPartsByScope, sweepOrphanNoteEdges } from './state-note-layout.js';
// mission G4 S7: pseudo-anchor id resolution + creation-order sibling
// sorting moved to ./state-composite-pseudo.ts (500-line file-cap
// compliance) -- re-exported so every pre-existing EXTERNAL importer of
// THIS module keeps working unchanged.
import {
  scopedPseudoIds,
  sortSpecsByCreationIndex,
  sortSpecsByDocumentOrder,
  addLocalPseudoNodes,
  pseudoNodeItems,
  runInCreationOrder,
  levelEndpointId,
} from './state-composite-pseudo.js';
export { scopedPseudoIds, sortSpecsByCreationIndex, sortSpecsByDocumentOrder, addLocalPseudoNodes, levelEndpointId };

// Note accumulation and the cluster-id counter, for `buildTopLevelPass`'s own use below.
import { addScopeNotes, resetClusterCounter } from './state-composite-pass-edges.js';

import { anchorPseudoStyles } from './state-pseudo-style.js';
import type { CorePassLinesOf, DiagramCtx, GeoSpec, PassAccumulator } from './state-composite-pass-types.js';
import type { InkLines } from './layout-ink-transition.js';
import { rootOwnerOf, rootPassTransitions, tbLrOf, topStates } from './state-ast-walk.js';
// Re-exported so every pre-existing EXTERNAL importer of THIS module
// (`DiagramCtx`/`GeoSpec`/`PassAccumulator` from './state-composite-pass.js')
// keeps working unchanged after the types-leaf split (this file's own doc
// comment above).
export type { DiagramCtx, GeoSpec, PassAccumulator };

/** Zero-size placeholder — Svek's `.01in` synthetic anchor node
 *  (ClusterDotString.empty()), converted to our px convention (0.01in*72px).
 *  Exported: `state-composite-cluster.ts`'s zaent-anchor-node push reuses
 *  this same constant, not a re-derived copy. */
export const ANCHOR_SIZE = 0.72;

export function newAccumulator(labelStyle?: LabelStyle, theme?: Theme): PassAccumulator {
  return {
    nodes: [],
    edges: [],
    clusters: [],
    clusterIds: new Map(),
    ...(labelStyle !== undefined ? { labelStyle } : {}),
    ...(theme !== undefined ? { theme } : {}),
  };
}

/** One composite MEMBER at any nesting depth: dispatches leaf / autonom /
 *  non-autonom-cluster. Always pushes flat DOT data into `acc` (the pass's
 *  own shared accumulator, regardless of cluster nesting depth); always
 *  returns a proper GeoSpec TREE node for the renderer. The autonom branch
 *  is a pure LOOKUP (mission A4 Phase L iter 17) -- the core driver has already
 *  built every nested autonom composite's own pass, in upstream's order, through
 *  its `minMaxOf` seam (state-svek-composite.ts#minMaxSeamOf), by the time the
 *  `resolveMember` walk reaches it. */
/** `stateDiagram { state { RoundCorner 25 } }` -- the jar's own default
 *  corner radius for every state-diagram box shape
 *  (`~/git/plantuml/src/main/resources/skin/plantuml.skin:266-268`, and
 *  identically `rose.skin:265-268`). Read RAW here (not halved) because
 *  {@link resolvesSouthCapInk} mirrors `RoundedSouth.drawU`'s own
 *  `rounded == 0` test, which upstream applies to the unhalved
 *  `PName.RoundCorner` value (`svek/Cluster.java:321`). */
const STATE_DEFAULT_ROUND_CORNER = 25;

/**
 * SI31 T4 (G5, "mechanism 8"): does this composite's `RoundedSouth` south
 * cap actually get DRAWN, so that `LimitFinder#drawUPath`'s zero ink inset
 * applies at its max-Y? See `StateNodeGeo.southCapInk`'s own doc comment
 * (state-geo-types.ts) for the geometry; this is the GATE half.
 *
 * `RoundedSouth.drawU` (`~/git/plantuml/.../svek/RoundedSouth.java:65-83`)
 * draws nothing at all when `backColor.isTransparent()` (lines 66-67), and
 * falls back to a plain `URectangle` -- whose ink goes through
 * `LimitFinder#drawRectangle`'s `-1` inset, contributing NO extra px -- when
 * `rounded == 0` (lines 68-70). Both guards are mirrored here.
 *
 * `southBackcolor` is resolved at `~/git/plantuml/.../svek/Cluster.java:459
 * -471`: `group.getColors().getColor(ColorType.BACK)` if the group carries an
 * explicit inline override, else the `stateDiagram.state.body` style bucket,
 * which `src/main/resources/skin/plantuml.skin:266-271` defaults to
 * `transparent`. `StyleIndex#findMatching (the subset test)`
 * (`~/git/plantuml/.../style/StyleIndex.java:184-187`) admits any
 * declaration whose style names are a SUBSET of the `{root, element,
 * stateDiagram, state, body}` query and whose stereotypes the element
 * carries, and `StyleIndex#computeMergedStyle`
 * (`.../style/StyleIndex.java:220-229`) keeps the higher-PRIORITY value
 * (`.../style/DarkString.java:50-58`), priority being the monotonic load
 * counter -- so every user-authored `state`/`stateDiagram`/`root`/`element`
 * BackGroundColor declaration, loaded after the skin file, beats the skin's
 * `body { transparent }` default and reaches the south cap. That is exactly
 * the tier stack `state-render-colors.ts#resolveStateFillBucketed` already
 * models, read here for "did ANY tier resolve" rather than for a value:
 *   1. `#color`/`#back:color` inline (`Colors#getColor(ColorType.BACK)`),
 *   2. `skinparam stateBackgroundColor<<stereo>>` (jar signature `{state}` +
 *      stereotype -- `.../style/FromSkinparamToStyle.java:204,395-407`),
 *   3. the bare `state`-element bucket (`skinparam stateBackgroundColor`,
 *      `<style> state { BackGroundColor }`, and the `<style> stateDiagram {
 *      BackgroundColor }` cascade alias),
 *   4. the universal `skin <name>`/`<style> root {}`/`<style> element {}`
 *      cascade (`rose.skin:13`'s `root { BackGroundColor #FEFECE }` reaches
 *      the body query because rose.skin declares NO `state.body` bucket at
 *      all, and `TitledDiagram#loadSkin:167` REPLACES the style builder).
 * A tier that resolves to an explicitly transparent color still leaves the
 * cap undrawn, which `isTransparentColor` (`HColorSimple#isTransparent`)
 * decides.
 */
function resolvesSouthCapInk(s: State, theme: Theme, style: StateClusterStyle | undefined): boolean {
  // `RoundedSouth.drawU:68-70` -- a ZERO corner radius draws a `URectangle`,
  // not a `UPath`, so `drawRectangle`'s `-1` inset applies and there is no
  // extra px. `Cluster.java:321` reads the radius off `PName.RoundCorner`
  // and `Cluster.java:323-324` forces it to 0 under `strictUmlStyle()`.
  const rounded = theme.strictUml === true ? 0 : (style?.roundCorner ?? STATE_DEFAULT_ROUND_CORNER);
  if (rounded === 0) return false;
  // ssq T8: the south zone's colour is the entity's BACK colour, else the `body` zone's merged style
  // (`InnerStateAutonom.java:106-118`, `Cluster.java:459-471`), read once by `clusterStyleOf`; with no entity (a
  // hand-built AST) only the inline colour can reach it, the skin's `body` being transparent.
  if (style !== undefined) return style.southFill !== undefined;
  const inline = resolveBareOrBackColor(s.color);
  return inline !== undefined && !isTransparentColor(inlineBack(inline));
}

/** Attaches {@link resolvesSouthCapInk}'s verdict to a COMPOSITE GeoSpec
 *  (`'autonom'`/`'cluster'`). A `'state'` spec is a leaf, which upstream
 *  never wraps in a `RoundedContainer` at all
 *  (`~/git/plantuml/.../svek/Cluster.java:354` reaches `drawUState` only for
 *  a group), so it is returned untouched. A frame is drawn by
 *  `ClusterDecoration`, not `RoundedSouth` (`Cluster.java:353-376`): it has no cap. Only ever ADDS the field, never
 *  sets it `false`, keeping the transparent-south path byte-identical. */
function withSouthCapInk(spec: GeoSpec, s: State, theme: Theme): GeoSpec {
  if (spec.kind === 'state' || spec.kind === 'note') return spec;
  if (spec.kind === 'cluster' && spec.frameStyle !== undefined) {
    // ssq D4: no ink without a caller theme; with one, what the theme's buckets reached before the move.
    const legacy = hasCallerTheme(theme) && resolveStateBodyFill(s, theme) !== undefined;
    return legacy && !roundless(theme) ? { ...spec, southCapInk: true } : spec;
  }
  if (!resolvesSouthCapInk(s, theme, spec.clusterStyle)) return spec;
  return { ...spec, southCapInk: true };
}

/** `Cluster.java:323-324`: strictUml draws no corner; the skin's own radius is 25 (`STATE_DEFAULT_ROUND_CORNER`). */
function roundless(theme: Theme): boolean {
  return theme.strictUml === true || stateRoundCornerOf(theme) === 0;
}

export function resolveMember(
  s: State,
  acc: PassAccumulator,
  ctx: DiagramCtx,
  parentClusterId: string | undefined,
): GeoSpec {
  // `hasLocalContent`, not bare children.length -- mission A4 Phase L
  // iter 5, its doc (state-composite-detect.ts) has the full mechanism
  // (GroupMakerState.getImage()'s countChildren()==0 leaf fallback).
  const isComposite = hasLocalContent(s, ctx.noteParts);
  if (!isComposite) {
    // The pass names this leaf by id; core's own `SvekNode` writes its DOT (ssd T10).
    const { width, height } = stateLeafSize(s, ctx);
    acc.nodes.push({ id: s.id, width, height });
    return {
      kind: 'state',
      id: s.id,
      stateKind: s.kind,
      display: s.display,
      ...buildStateGeoTextFields(s, ctx.theme, ctx.measurer, hidesEmptyDescription(s, ctx.hideEmptyDescription)),
      ...(s.creationIndex !== undefined ? { creationIndex: s.creationIndex } : {}),
    };
  }
  if (ctx.classify.kindOf.get(s.id) === 'autonom') {
    const spec = ctx.resolvedAutonom.get(s.id);
    if (spec === undefined) {
      // Cannot occur given `firingOrder`'s depth-descending guarantee (see
      // its doc, state-composite-classify.ts) -- every autonom composite
      // `resolveMember` can reach is, by construction, strictly deeper than
      // whichever composite/top-level is CURRENTLY being assembled, hence
      // already resolved earlier by the driver's `minMaxOf` seam
      // (state-svek-composite.ts#minMaxSeamOf).
      // Thrown (not silently defaulted) so a future firing-order regression
      // fails loudly instead of emitting a bogus zero-size node.
      throw new Error(`autonom composite "${s.id}" resolved out of firing order`);
    }
    acc.nodes.push({ id: spec.id, width: spec.width, height: spec.height, shape: 'rounded' });
    // SI31 T4 (G5): the south-cap ink bit is the only thing this walk knows
    // that the autonom pass (built earlier, through the driver's `minMaxOf` seam)
    // did not -- attached here, where BOTH the `State` AST node and
    // `ctx.theme` are in scope. See `StateNodeGeo.southCapInk`'s doc comment.
    return withSouthCapInk(spec, s, ctx.theme);
  }
  return withSouthCapInk(resolveClusterComposite(s, acc, ctx, parentClusterId), s, ctx.theme);
}

/** The pass's layout: the core pass that laid this graph out, in state ids (`DiagramCtx.layoutPass`, ssd T10). */
export function runPass(acc: PassAccumulator, ctx: DiagramCtx): DotLayoutResult {
  if (acc.nodes.length === 0) return { nodes: [], edges: [], width: 0, height: 0 };
  return ctx.layoutPass(acc);
}

/**
 * What a pass's `SvekResult#calculateDimension` ink walk folds for its lines: the core pass's lines, unmoved (ssd T10);
 * none for a pass core never laid out (no node, so no line).
 */
export function passInkLines(lines: CorePassLinesOf | undefined): InkLines {
  return { linesInk: lines?.unmovedInk };
}

/** The diagram-wide context every pass shares; `core` answers each pass from the core driver (ssd T10). */
export function newDiagramCtx(
  ast: StateDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
  core: Pick<DiagramCtx, 'layoutPass' | 'passLines'>,
): DiagramCtx {
  resetClusterCounter();
  const rankdir = tbLrOf(ast);
  const classify = classifyDiagram(topStates(ast), ast.transitions, ast.notes);
  const noteParts = buildNoteGraphPartsByScope(ast.notes ?? [], theme, measurer, rankdir);
  const notePool = [...noteParts.values()].flatMap((p) => p.candidates);
  const anchorStyles = anchorPseudoStyles(ast.styleBuilder, theme);
  return {
    ...core,
    theme,
    measurer,
    rankdir,
    classify,
    noteParts,
    notePool,
    consumedNotes: new Set(),
    resolvedAutonom: new Map(),
    resolvedRegions: new Map(),
    hideEmptyDescription: ast.hideEmptyDescription ?? false,
    pseudoCreationIndex: ast.pseudoCreationIndex ?? new Map(),
    ...(anchorStyles === undefined ? {} : { anchorStyles }),
  };
}

/** Top-level entry point: resolve the whole diagram's top scope into ONE
 *  final pass (dumped LAST, carrying nodesep/ranksep — mechanisms.md §3), every nested pass already resolved into
 *  `ctx` (ssd T10: by the core driver, in its order). */
export function buildTopLevelPass(
  ast: StateDiagramAST,
  ctx: DiagramCtx,
): { acc: PassAccumulator; result: DotLayoutResult; specs: GeoSpec[] } {
  const { theme } = ctx;
  const acc = newAccumulator(labelStyleOf(theme), theme);
  // stdd T6b: root leafs and the root `[*]` in creation order (`Entity.java:649-657`,
  // `GraphvizImageBuilder.java:348-354`), as `resolveClusterComposite` does for a cluster.
  const specById = new Map<string, GeoSpec>();
  const pseudoSpecs: GeoSpec[] = [];
  const regionSpecs: GeoSpec[] = [];
  runInCreationOrder([
    ...ast.states.map((s) => ({
      ...(s.creationIndex !== undefined ? { creationIndex: s.creationIndex } : {}),
      run: () => specById.set(s.id, resolveMember(s, acc, ctx, undefined)),
    })),
    ...regionLeafItems(rootOwnerOf(ast), acc, ctx, (spec) => regionSpecs.push(spec)),
    ...pseudoNodeItems('', rootPassTransitions(ast), acc, ctx, (spec) => pseudoSpecs.push(spec)),
  ]);
  const specs = ast.states.map((s) => specById.get(s.id)!);
  const noteSpecs = addScopeNotes('', ctx, acc);
  sweepOrphanNoteEdges(acc, ctx.notePool, ctx.consumedNotes, (id) => resolveEndpoint(id, ctx.classify));
  if (acc.nodes.length === 0) {
    return { acc, result: { nodes: [], edges: [], width: 0, height: 0 }, specs: [] };
  }
  const result = ctx.layoutPass(acc);
  // mission G4 S5: real states/composites FIRST, pseudo start/end LAST --
  // matches jar's own document order (`bajelo-54-dixe684`: `Track_FSM`
  // entity first, `.start.`/`.end.` pseudo entities last) and the FLAT
  // pipeline's own existing convention (the flat geometry builder
  // `buildFlatStateGeos`, d2dbfba4c's layout.ts, pushed `buildPseudoNodeGeos` AFTER the real states). The pre-S5
  // `[...pseudoSpecs, ...specs]` order was backward -- previously masked
  // by the flat-transitions childCount short-circuit (S1), only visible
  // once that mismatch was fixed (S5's own transition-nesting mechanism).
  //
  // G5 C5 (ledger §C3's item 1, "document order"): `sortSpecsByCreationIndex`
  // alone is NOT jar's real top-level rule once a `'cluster'`-classified
  // composite is present -- see `sortSpecsByDocumentOrder`'s own doc comment
  // (state-composite-pseudo.ts) for the full jar-verified derivation
  // (`GraphvizImageBuilder.java#printGroups`/`printEntities`,
  // `SvekResult.java#drawU`'s cluster-loop-before-node-loop). Scoped to THIS
  // top-level `specs` array only -- see that function's own doc comment for
  // why the nested/nested-cluster case is left on the plain
  // `sortSpecsByCreationIndex`.
  //
  // #lizard forgives -- pre-existing (unchanged by G7 T12; this function's
  // own body is byte-identical before/after this task's edit -- confirmed
  // via `git stash`). Sequential top-level assembly steps, not branchy
  // logic; out of T12's write-set scope to restructure.
  return { acc, result, specs: sortSpecsByDocumentOrder([...specs, ...regionSpecs, ...pseudoSpecs, ...noteSpecs]) };
}
