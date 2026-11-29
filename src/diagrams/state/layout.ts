/**
 * State diagram layout engine.
 *
 * Dispatches to one of two pipelines (mission A4 state-dot-sync, D1/D2):
 *   - FLAT diagrams (no composite/concurrent states anywhere) route through
 *     the svek-faithful pipeline: ./state-dot-graph.ts builds a DotInputGraph
 *     with per-kind shapes/sizes (./state-sizing.ts) + minlen/labels, the
 *     shared dot layout engine positions it, and this file maps positions
 *     back to StateNodeGeo/TransitionGeo.
 *   - Diagrams containing ANY composite (`children.length > 0`) or
 *     concurrent-region (`concurrentRegions.length > 0`) state anywhere
 *     route through the composite pipeline (T4, mechanisms.md §2/§3):
 *     ./state-composite-pass.ts classifies every composite as autonom (its
 *     own child svek pass, dumped bottom-up before its container, flattened
 *     to a fixed-size leaf) or non-autonom (stays a nested `Cluster` inside
 *     whichever pass reaches it), and ./state-composite-geo.ts maps the
 *     resulting passes' positions back to StateNodeGeo/TransitionGeo.
 * Mixing pipelines within one diagram is deliberately avoided: a top-level
 * composite check decides the WHOLE diagram's pipeline (`hasAnyComposite`).
 */

import { arrowLookField, stateArrowFont } from './state-arrow-style.js';
import type { StateDiagramAST } from './ast.js';
import { hasLocalContent, noteScopesOf } from './state-composite-detect.js';
import { computeHiddenIds, computeHiddenLinkTicks, filterRemovedEntities } from './state-directives.js';
import { applyHiddenFlags } from './state-hidden.js';
import { attachLinkedNotes } from './state-note-attach.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { layoutGraph as layout } from '../../core/graph-layout.js';
import type { DotInputGraph, DotLayoutResult } from '../../core/graph-layout.js';
import { buildDotGraph, endpointId, INITIAL_ID, FINAL_ID } from './state-dot-graph.js';
import { pseudoTickKey } from './state-parse-state.js';
import { sortSpecsByCreationIndex } from './state-composite-pass.js';
import { layoutComposite } from './state-composite-geo.js';
import { attachTransitionLabel, labelStyleOf } from './state-transition-label.js';
import { clusterAnchorRectsOf, clipTransitionSpline } from './state-transition-clip.js';
import { undoGraphvizInversion, shiftGroupAutoLinks, transitionDecorFields } from './state-composite-transition-geo.js';
import type { ClipRect } from '../../core/spline-clip.js';
import type { StateNodeGeo, TransitionGeo, StateGeometry, StateRegionGeo } from './state-geo-types.js';

export type { StateNodeGeo, TransitionGeo, StateGeometry } from './state-geo-types.js';
import { computeStateDocumentDims, computeStateInkBox, computeStateInkShift } from './layout-ink-extent.js';
import { svekDimension } from '../../core/svek/SvekResult.js';
import { applyCucaDocumentMargin } from '../../core/TextBlockExporter.js';
import type { DocumentMargin } from '../../core/document-margin.js';
import { isDisplayPositionedNull } from '../../core/annotations/index.js';
import { buildStateGeoTextFields, hidesEmptyDescription } from './state-sizing.js';
import { withAnchorPseudoStyles } from './state-pseudo-style.js';
import { buildFlatNoteGeos, type FlatNoteGeoCtx } from './renderer-note.js';
import { buildNoteGraphPartsByScope } from './state-note-layout.js';
import { noteLineGeo, noteLinesOf } from './state-note-lines.js';

/** T7/D3/D4: the transition/edge-label font, resolved through the SAME
 *  shared resolver `description/renderer-edge.ts#arrowLabelFontConfig`
 *  (D4) uses for its own DOT-measurement site --
 *  `GraphvizImageBuilder.java:234-235`'s `labelFont`. With no
 *  `<style> arrow { ... }` / `skinparam arrowFont*` override this resolves
 *  to EXACTLY `{ family: theme.fontFamily, size: 13 }`
 *  (`ARROW_LABEL_FONT_SIZE`, `klimt/font/FontParam.java:54`) -- byte-
 *  identical to the hardcoded value this replaces. */

/** A state (or top-level ast) is composite-free iff no state anywhere has
 *  local content (`hasLocalContent`, state-composite-detect.ts) OR its OWN
 *  scope-declared transitions — since every real composite is always an
 *  entry inside a parent's children/regions arrays, a clean top-level scan
 *  is sufficient (no deeper state can exist without a composite ancestor,
 *  and no deeper state's `.transitions` can be non-empty without that same
 *  ancestor already having `children.length > 0`). Plain `children.length >
 *  0` alone is NOT sufficient (mission A4 Phase L iter 5): a `'[*]'`-only
 *  inner scope produces zero AST children (see `hasLocalContent`'s doc for
 *  the full mechanism and the fixtures that first exposed it). `s.transitions
 *  .length > 0` alone (mission A4 Phase L iter 6, link-hoisting doc) catches
 *  a further gap: a state whose ONLY content is a REGULAR (non-`'[*]'`)
 *  transition to/from an entity declared elsewhere (`state A { A --> B }`,
 *  zageca-24-zino008, where BOTH `A` and `B` also collapse to plain leaves
 *  via `hasLocalContent`) still needs the composite pipeline's
 *  `sweepOrphanEdges` (state-composite-pass.ts) to reattribute that
 *  transition to its true home pass — the FLAT pipeline's
 *  `buildFlatTransitionGeos` only ever reads `ast.transitions` (the
 *  diagram's own top scope), so a transition trapped in a leaf-fallback
 *  state's OWN `.transitions` array is invisible to it entirely. */
function hasAnyComposite(ast: StateDiagramAST): boolean {
  const noteScopes = noteScopesOf(ast.notes);
  return ast.states.some((s) => hasLocalContent(s, noteScopes) || s.transitions.length > 0);
}

// ===========================================================================
// FLAT pipeline (svek-faithful — T3)
// ===========================================================================

/** initial/final StateNodeGeo entries, if the shared anchors were used.
 *  mission G4 S7: `pseudoCreationIndex` is `ast.pseudoCreationIndex`,
 *  looked up via `pseudoTickKey('', which)` -- the flat pipeline's single
 *  (top-level, `scopeId=''`) scope, matching `state-composite-pass.ts
 *  #buildTopLevelPass`'s own `addLocalPseudoNodes('', ...)` call. */
function buildPseudoNodeGeos(
  posMap: ReadonlyMap<string, DotLayoutResult['nodes'][number]>,
  pseudoCreationIndex: ReadonlyMap<string, number>,
): StateNodeGeo[] {
  const geos: StateNodeGeo[] = [];
  const initial = posMap.get(INITIAL_ID);
  if (initial !== undefined) {
    const ci = pseudoCreationIndex.get(pseudoTickKey('', 'start'));
    geos.push({
      id: INITIAL_ID,
      kind: 'initial',
      display: '',
      x: initial.x,
      y: initial.y,
      width: initial.width,
      height: initial.height,
      children: [],
      transitions: [],
      ...(ci !== undefined ? { creationIndex: ci } : {}),
    });
  }
  const final = posMap.get(FINAL_ID);
  if (final !== undefined) {
    const ci = pseudoCreationIndex.get(pseudoTickKey('', 'end'));
    geos.push({
      id: FINAL_ID,
      kind: 'final',
      display: '',
      x: final.x,
      y: final.y,
      width: final.width,
      height: final.height,
      children: [],
      transitions: [],
      ...(ci !== undefined ? { creationIndex: ci } : {}),
    });
  }
  return geos;
}

function buildFlatStateGeos(ast: StateDiagramAST, ctx: FlatNoteGeoCtx): StateNodeGeo[] {
  const { posMap, theme, measurer } = ctx;
  const geos: StateNodeGeo[] = [];
  const hideEmptyDescription = ast.hideEmptyDescription ?? false;
  // mission skin-file-loading Batch 2: see `StateNodeGeo.shadowing`'s own
  // doc comment for the per-kind eligibility rule -- the flat pipeline's
  // leaf geos are built directly here (not via `state-composite-geo.ts
  // #materializeSpecs`), so the SAME gate is reproduced inline.
  const shadowing = theme.shadowing ?? 0;
  for (const s of ast.states) {
    const pos = posMap.get(s.id);
    if (pos === undefined) continue;
    geos.push({
      id: s.id,
      kind: s.kind,
      display: s.display,
      x: pos.x,
      y: pos.y,
      width: pos.width,
      height: pos.height,
      children: [],
      transitions: [],
      ...buildStateGeoTextFields(s, theme, measurer, hidesEmptyDescription(s, hideEmptyDescription)),
      ...(s.creationIndex !== undefined ? { creationIndex: s.creationIndex } : {}),
      // see state-composite-geo.ts#materializeSpecs's identical gate/doc
      // comment for why `<<sdlreceive>>` is excluded despite kind==='normal'.
      ...(shadowing > 0 && (s.kind === 'normal' || s.kind === 'json') && s.stereotype?.toLowerCase() !== 'sdlreceive'
        ? { shadowing }
        : {}),
    });
  }
  geos.push(...buildPseudoNodeGeos(posMap, ast.pseudoCreationIndex ?? new Map()));
  // mission G4 S10: notes materialize into the SAME StateNodeGeo array (see
  // `renderer-note.ts`'s own module doc comment for why folding notes into
  // this array, rather than a parallel `StateGeometry.notes` field like
  // class engine's own `NoteGeo[]`, is a deliberate reuse of state's own
  // (more precise) creation-index machinery).
  geos.push(...buildFlatNoteGeos(ast, ctx));
  // mission G4 S7: sort into true creation order -- see
  // `state-composite-pass.ts#sortSpecsByCreationIndex`'s own doc comment
  // for why "declared states first, pseudo last" is only a special case of
  // this, not a separate rule.
  return sortSpecsByCreationIndex(geos);
}

/** SI32 T2 (D1'): the flat pipeline's own half of `DotStringFactory#solve`'s
 *  edge loop (`DotStringFactory.java:458-459` -> `SvekEdge.java:671-672`).
 *  `buildDotGraph` emits NO clusters for a composite-free diagram
 *  (`state-dot-graph.ts`'s own module doc comment), so `anchorRects` is empty
 *  here and the clip is a structural no-op today -- it is wired anyway
 *  because upstream runs one `solve()` per layout result unconditionally, and
 *  because leaving one of this port's two `TransitionGeo` construction paths
 *  unclipped is exactly the asymmetry this task exists to remove. See
 *  `state-transition-clip.ts`. */
function buildFlatTransitionGeos(
  ast: StateDiagramAST,
  result: DotLayoutResult,
  theme: Theme,
  measurer: StringMeasurer,
  anchorRects: ReadonlyMap<string, ClipRect>,
): TransitionGeo[] {
  const edgePosMap = new Map(result.edges.map((e) => [e.id, e]));
  const nodeRects = new Map(result.nodes.map((n) => [n.id, n]));
  // T7/D3/D4: shared resolver, not `theme.fontSize` (state body/entity-name
  // text) -- see the import's own doc comment above.
  const geos: TransitionGeo[] = [];
  for (let i = 0; i < ast.transitions.length; i++) {
    const t = ast.transitions[i]!;
    const edgeResult = edgePosMap.get(`edge-${i}`);
    if (edgeResult === undefined) continue;
    // D1'a: label from the UNCLIPPED points, exactly as before -- see
    // `state-composite-pass.ts#buildLevelTransitionGeos`'s own note.
    const label = attachTransitionLabel(t, edgeResult.points, edgeResult, {
      font: stateArrowFont(t.link, theme),
      measurer,
      style: labelStyleOf(theme),
    });
    // mission G4 S2: resolve `'[*]'` through the SAME shared start/end
    // anchor id `buildDotEdges` (state-dot-graph.ts) already uses for the
    // DOT graph itself -- see `endpointId`'s own doc comment for the bug
    // this replaces (the raw AST token leaking into the SVG `<path id>`).
    // stdd T2b: a LEFT/UP link is `link.getInv()` (`CommandLinkStateCommon.java:205-206`): the DOT
    // edge (`state-dot-graph.ts#buildDotEdges`) and this geometry run target -> source, as the jar's
    // `dotPath` does, and the renderer puts the head at the start.
    const inverted = t.link?.isInverted() === true;
    const source = endpointId(t.from, true);
    const target = endpointId(t.to, false);
    const from = inverted ? target : source;
    const to = inverted ? source : target;
    const routed = undoGraphvizInversion(edgeResult.points, nodeRects.get(from), nodeRects.get(to));
    geos.push({
      from,
      to,
      points: clipTransitionSpline(routed, from, to, anchorRects),
      ...(label !== undefined ? { label } : {}),
      ...(t.creationIndex !== undefined ? { creationIndex: t.creationIndex } : {}),
      ...(t.arrowStyle !== undefined ? { arrowStyle: t.arrowStyle } : {}),
      ...(t.stereotype !== undefined ? { stereotype: t.stereotype } : {}),
      ...arrowLookField(t, theme),
      ...(inverted ? { inverted: true as const } : {}),
      ...transitionDecorFields(t),
    });
  }
  return geos;
}

/** dss T3f: the top scope's note links no notch replaces (`noteLinesOf`). The
 *  flat graph has no cluster, so no spline here needs `clipTransitionSpline`. */
function flatNoteLineGeos(
  ast: StateDiagramAST,
  graph: DotInputGraph,
  ctx: Pick<FlatNoteGeoCtx, 'edgePosMap' | 'theme' | 'measurer'>,
): TransitionGeo[] {
  const rankdir = ast.rankdir === 'left-to-right' ? 'LR' : 'TB';
  const parts = buildNoteGraphPartsByScope(ast.notes ?? [], ctx.theme, ctx.measurer, rankdir).get('');
  const ends = new Map(graph.edges.map((e) => [e.id, e]));
  const lines = noteLinesOf(
    parts?.candidates ?? [],
    (id) => ctx.edgePosMap.get(id),
    (id) => ends.get(id),
  );
  return lines.map((l) => noteLineGeo(l, l.points));
}

/** Flat (composite-free) pipeline: AST → DotInputGraph (state-dot-graph.ts)
 *  → shared dot layout engine → geometry. */
function layoutFlat(ast: StateDiagramAST, theme: Theme, measurer: StringMeasurer): StateGeometry {
  const dotGraph = buildDotGraph(ast, theme, measurer);
  if (dotGraph.nodes.length === 0) {
    return { totalWidth: 0, totalHeight: 0, states: [], transitions: [] };
  }
  const result = layout(dotGraph);
  const posMap = new Map(result.nodes.map((n) => [n.id, n]));
  const edgePosMap = new Map(result.edges.map((e) => [e.id, e]));
  return {
    totalWidth: result.width,
    totalHeight: result.height,
    states: buildFlatStateGeos(ast, { posMap, edgePosMap, theme, measurer }),
    transitions: sortSpecsByCreationIndex([
      ...buildFlatTransitionGeos(ast, result, theme, measurer, clusterAnchorRectsOf(dotGraph.clusters, result)),
      ...flatNoteLineGeos(ast, dotGraph, { edgePosMap, theme, measurer }),
    ]),
    ...(result.originShift !== undefined ? { originShift: result.originShift } : {}),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** mission G4 S1, mechanism 4: shifts EVERY state/transition position by
 *  a uniform `(dx, dy)` (`layout-ink-extent.ts#computeStateInkShift`, the
 *  SAME `SvekResult#calculateDimension` `moveDelta` mechanism `class/
 *  layout.ts#shiftClassifierGeo`'s own precedent already ports for class)
 *  so the diagram's own ink extent lands at jar's `(6, 6)` origin, and
 *  replaces the raw dot-layout `totalWidth`/`totalHeight` with the real
 *  `SvekResult`/`TextBlockExporter`/`SvgGraphics` document-dimension
 *  formula (`computeStateDocumentDims`) instead of dot's own unrelated
 *  layout-margin convention. */
function shiftStateNode(g: StateNodeGeo, dx: number, dy: number): StateNodeGeo {
  const children = g.children.map((c) => shiftStateNode(c, dx, dy));
  const transitions = g.transitions.map((t) => shiftStateTransition(t, dx, dy));
  return {
    ...g,
    x: g.x + dx,
    y: g.y + dy,
    children,
    transitions,
    // mission G4 S6, mechanism 13: the document-margin shift (mechanism 4)
    // walks EVERY top-level state -- a concurrent-region-owning composite's
    // own `concurrentRegions`/`separators` must shift IDENTICALLY, and must
    // be REBUILT from the already-shifted `children`/`transitions` above
    // (not independently re-shifted) so object identity survives this
    // final document-level shift too (`state-composite-geo.ts#shiftGeo`'s
    // own doc comment has the full identity-sharing rationale).
    ...(g.concurrentRegions !== undefined
      ? { concurrentRegions: resliceStateRegions(g.concurrentRegions, children, transitions) }
      : {}),
    ...(g.separators !== undefined
      ? {
          separators: g.separators.map((sep) => ({
            x1: sep.x1 + dx,
            y1: sep.y1 + dy,
            x2: sep.x2 + dx,
            y2: sep.y2 + dy,
          })),
        }
      : {}),
  };
}

/** Mirrors `state-composite-geo.ts#resliceRegions` (same re-grouping logic,
 *  duplicated rather than imported to avoid a needless cross-module
 *  dependency for a 10-line helper -- both operate on the SAME
 *  `StateRegionGeo` shape via already-shifted flat arrays of matching
 *  length). */
function resliceStateRegions(
  original: readonly StateRegionGeo[],
  shiftedChildren: readonly StateNodeGeo[],
  shiftedTransitions: readonly TransitionGeo[],
): StateRegionGeo[] {
  const out: StateRegionGeo[] = [];
  let childCursor = 0;
  let transitionCursor = 0;
  for (const region of original) {
    out.push({
      children: shiftedChildren.slice(childCursor, childCursor + region.children.length),
      transitions: shiftedTransitions.slice(transitionCursor, transitionCursor + region.transitions.length),
    });
    childCursor += region.children.length;
    transitionCursor += region.transitions.length;
  }
  return out;
}

function shiftStateTransition(t: TransitionGeo, dx: number, dy: number): TransitionGeo {
  return {
    ...t,
    points: t.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
    ...(t.label !== undefined ? { label: { ...t.label, x: t.label.x + dx, y: t.label.y + dy } } : {}),
  };
}

/**
 * lgm-T1c: `DiagramChromeFactory#decorateWithFrame` over an UN-normalized
 * `SvekResult`. Under a `mainframe` nothing calls `SvekResult
 * #calculateDimension` (`UgDiagram.java:124-128` -> `DiagramChromeFactory
 * .java:129`; the wrapper's own `calculateDimension` asks only `frame`,
 * `:317-321`), so its `moveDelta(6 - minX, 6 - minY)` (`svek/SvekResult
 * .java:130-135`) never runs: the body is drawn in the raw svek frame (this
 * port's layout frame + `DotLayoutResult.originShift`). The chrome then
 * frames the `LimitFinder` ink of that body (`BigFrame.java:77-91`) and moves
 * it by `computeDelta` (`:332-337`), both from {@link StateGeometry
 * .frameInk}. Class mirrors this in `class/layout-ink-extent.ts
 * #mainframePlacement`.
 */
function applyMainframePlacement(geo: StateGeometry, margin?: DocumentMargin): StateGeometry {
  const m = geo.originShift ?? { x: 0, y: 0 };
  // `frameInk` is the frame's own coordinates; the exporter's `(left, top)`
  // translate (`TextBlockExporter.java:173`) sits outside the chrome.
  const ink = computeStateInkBox(
    geo.states.map((n) => shiftStateNode(n, m.x, m.y)),
    geo.transitions.map((t) => shiftStateTransition(t, m.x, m.y)),
  );
  const dx = m.x + (margin?.left ?? 0);
  const dy = m.y + (margin?.top ?? 0);
  const states = geo.states.map((n) => shiftStateNode(n, dx, dy));
  const transitions = geo.transitions.map((t) => shiftStateTransition(t, dx, dy));
  const block = svekDimension(ink);
  const canvas = applyCucaDocumentMargin(block, margin);
  return {
    totalWidth: canvas.width,
    totalHeight: canvas.height,
    preChromeWidth: block.width,
    preChromeHeight: block.height,
    ...(margin === undefined ? {} : { documentMargin: margin }),
    frameInk: ink,
    states,
    transitions,
  };
}

/**
 * dss T3f: `TextBlockExporter.Builder#calculateMargin`
 * (`core/TextBlockExporter.java:510-516`) takes the merged `{root, document}`
 * style's `Margin` when it has one (`margin`, `Theme.diagramMargin`), else
 * `CucaDiagram#getDefaultMargins()` (`CucaDiagram.java:741-745`), which is
 * `undefined` here. The exporter translates the whole drawing by `(left, top)`
 * (`TextBlockExporter.java:173`), so every position moves too.
 */
function applyStateDocumentMargin(geo: StateGeometry, framed: boolean, margin?: DocumentMargin): StateGeometry {
  if (framed) return applyMainframePlacement(geo, margin);
  const dims = computeStateDocumentDims(geo.states, geo.transitions, margin);
  const ink = computeStateInkShift(geo.states, geo.transitions);
  const shift = { dx: ink.dx + (margin?.left ?? 0), dy: ink.dy + (margin?.top ?? 0) };
  const block = svekDimension(computeStateInkBox(geo.states, geo.transitions));
  return {
    totalWidth: dims.width,
    totalHeight: dims.height,
    ...(dims.width === 0 && dims.height === 0 ? {} : { preChromeWidth: block.width, preChromeHeight: block.height }),
    ...(margin === undefined ? {} : { documentMargin: margin }),
    states: geo.states.map((n) => shiftStateNode(n, shift.dx, shift.dy)),
    // stdd T6b: a composite's self-link takes the `moveDelta` a second time (`SvekEdge.java:863-869`); under a
    // mainframe no `moveDelta` runs (`applyMainframePlacement`), so nothing is added there.
    transitions: shiftGroupAutoLinks(geo.transitions, ink.dx, geo.originShift?.x ?? 0).map((t) =>
      shiftStateTransition(t, shift.dx, shift.dy),
    ),
  };
}

export function layoutState(ast: StateDiagramAST, skinTheme: Theme, measurer: StringMeasurer): StateGeometry {
  // unwind2-S11: every text block reads the diagram's own `sprite` map
  // through its skin param (`StripeSimple.java:229`), `Theme#sprites` here.
  const theme = ast.sprites === undefined ? skinTheme : { ...skinTheme, sprites: ast.sprites };
  // remove/restore exclusion at the layout-input boundary -- the port's
  // equivalent of upstream's export-time isRemoved() skips. Same object
  // back when no remove directives exist (the common path); everything
  // below sees only the surviving entities.
  // stdd T5b: a single link to a `note as N` is that note's attachment (`state-note-attach.ts`).
  const effAst = attachLinkedNotes(filterRemovedEntities(ast));

  if (effAst.states.length === 0 && effAst.transitions.length === 0) {
    return { totalWidth: 0, totalHeight: 0, states: [], transitions: [] };
  }

  const laid = !hasAnyComposite(effAst)
    ? layoutFlat(effAst, theme, measurer)
    : layoutComposite(effAst, theme, measurer);
  // ssq T6: the synthesised `[*]` circles read the `*start*`/`*end*` entities' style off the document builder.
  const raw = withAnchorPseudoStyles(laid, ast.styleBuilder, theme);

  // mission G4 S14: thread `ast.concurrentGlobalIds` through unchanged --
  // see `StateGeometry.concurrentGlobalIds`'s own doc comment for why this
  // is a single end-of-pipeline merge rather than plumbing through every
  // intermediate flat/composite/margin-shift helper.
  // stdd T5a: `hide X` keeps the entity in the layout and marks it for `UHidden` (`state-hidden.ts`).
  return applyHiddenFlags(
    {
      ...applyStateDocumentMargin(
        raw,
        ast.annotations !== undefined && !isDisplayPositionedNull(ast.annotations.mainFrame),
        theme.diagramMargin,
      ),
      concurrentGlobalIds: effAst.concurrentGlobalIds ?? new Map(),
      measurer,
      ...(ast.sprites !== undefined ? { sprites: ast.sprites } : {}),
      ...(ast.scale !== undefined ? { scale: ast.scale } : {}),
    },
    { ids: computeHiddenIds(effAst), linkTicks: computeHiddenLinkTicks(effAst) },
  );
}
