/**
 * layout-ink-extent.ts — mission G4 S1, mechanism 4 ("document-margin /
 * ink-extent computation gap"): the `SvekResult`/`TextBlockExporter`
 * document-dimension recipe (svek/SvekResult.java:126-133, core/
 * TextBlockExporter.java:200-202,751-753), ported for STATE's own
 * pure-string layout — mirrors `class/layout-ink-extent.ts` (G2 N5's own
 * identical mechanism, shared `CucaDiagram`/`SvekResult` base-class recipe)
 * but with STATE's own per-shape ink rules.
 *
 * Margin constants (`CucaDiagram#getDefaultMargins()`, `.delta(15,15)`,
 * `JAR_INK_MARGIN=6`, `SvgGraphics#ensureVisible`'s truncating `+1`) are
 * IDENTICAL to class's own — `net/atmp/CucaDiagram.java` is shared base
 * machinery for the whole `CucaDiagram` family, grep-verified no
 * `StateDiagram`-local override exists.
 *
 * A leaf's ink is core's: its image is drawn into the pass's `LimitFinder` walk with the lines
 * (`state-svek-lines.ts#flatLinesOf`, #303), so this module folds only what state still draws itself: a note
 * ({@link addNoteInk}) and a composite's own box, with its border-point overflow and south cap.
 *
 * A pass's lines fold as core `SvekEdge` drew them, arrowheads included
 * (ssd T10, `InkLines`). The history of that fold, before core drew them:
 * Mission G4 S4 (mechanism 7) excluded ALL arrowhead ink from a composite's
 * childImg pass over a suspected arrowhead-ink over-reach.
 * Mission state-declared-size-fix T9 (SI28 T2's `findings/composite-b.md`)
 * found the over-reach real but NOT self-loop-specific, and scoped the fold
 * to `from===to` because unioning every arrowhead GREW `fovafu-44-mifu394`
 * (`A-->Y`) and `kejabo-83-vinu490` (`Idle-->Configuring`) -- its journal
 * names dot-engine endpoint geometry (graphviz issue 15) as the cause.
 * stdd T6a: with that geometry since fixed, the jar's rule is mirrored
 * unconditionally -- `SvekEdge#drawRainbow` draws every extremity into the
 * SAME `LimitFinder` (`SvekEdge.java:1108-1142`), whose `drawUPolygon`
 * pads x by `HACK_X_FOR_POLYGON` (`LimitFinder.java:169-177`); jetuse-93's
 * `[*] --> A1` arrowhead beside the cluster is the 5 px the scoped fold
 * dropped, and fovafu/kejabo/pebepi/taxile/tigibi stay at zero diffs.
 *
 * Mechanism 8 (the composite south cap) was diagnosed by T9 and deferred:
 * an UNCONDITIONAL +1 regressed 9 exact, default-styled fixtures
 * (`kenuci-20-cane702`/`nelupe-49-xova546`/`sizife-41-buje191`/`lasasi-13-
 * nona547`/`lonuti-97-voko521`/`sapelo-46-jafe280`/`soxene-95-domu248`/
 * `pexiku-77-japi217`/`nivanu-50-zajo916`; `lasasi-13`/`soxene-95` set
 * `RoundCorner` alone and still regressed, ruling THAT out as the gate).
 * SI31 T4 landed it gated ({@link addSouthCapInk} + `state-composite-pass
 * .ts#resolvesSouthCapInk`, keeping this module theme-free), closing the five
 * G5 fixtures (SI28 T1/T2's `findings/composite-{a,b}.md`), those 9 flat.
 *
 * @see plans/g4-state-svg/ledger.md (S1, mechanism 4; S4, mechanism 7)
 * @see class/layout-ink-extent.ts (the class-engine precedent this mirrors)
 */
import type { StateNodeGeo } from './state-geo-types.js';
import { flatLinesInk, type FlatSvekLines } from './state-svek-lines.js';
import { svekDimension, svekInkShift } from '../../core/svek/SvekResult.js';
import { applyCucaDocumentMargin } from '../../core/TextBlockExporter.js';
import type { DocumentMargin } from '../../core/document-margin.js';
import { type InkBox, type InkLines, newInkBox, addPoint, addLinesInk } from './layout-ink-transition.js';

/** Leaf `normal`/`json` state box + composite (best-effort) — see module
 *  doc comment for the jar-verified asymmetric-per-axis mechanism.
 *
 *  mission skin-file-loading Batch 2 (D3's rendering half): `shadow` (the
 *  node's own style's, `StateNodeGeo.shadowing`'s doc comment;
 *  `theme.shadowing` only for a hand-built record) folds jar's real
 *  `LimitFinder#drawRectangle` shadow term (`addPoint(x-1,y-1);
 *  addPoint(x+w-1+2*shadow, y+h-1+2*shadow)`, `~/git/plantuml/.../klimt/
 *  drawing/LimitFinder.java:184-188`) into this rule's own max corner via
 *  `Math.max` against the pre-existing unshadowed divider-line point
 *  (`x+w`/`y+h-1`) — NOT a replacement of it: jar's `LimitFinder` walks
 *  EVERY shape a box draws (the shadowed outline rect AND the unshadowed
 *  divider `<line>`), so the real max corner is whichever shape's own ink
 *  reaches furthest, and for `shadow=0` the rect's own `x+w-1`/`y+h-1`
 *  never exceeds the line's `x+w`/rect's own `y+h-1` (verified: `Math.max`
 *  degenerates to this function's pre-Batch-2 return value exactly when
 *  `shadow=0`, so every shadow-off fixture is byte-identical). For
 *  `shadow>0` the rect's shadow-widened corner dominates on BOTH axes
 *  (`x+w-1+2*shadow > x+w` once `shadow>=1`; `y+h-1+2*shadow` always
 *  exceeds the line's un-widened `y+h-1`) — jar-verified mechanism (not the
 *  numeric value) via `RoundedContainer.java`/`EntityImageStateCommon
 *  .java#getShape`, both of which set `deltaShadow` on the SAME outline
 *  rect this function's own unshadowed half already models. */
function addStateBoxInk(box: InkBox, node: StateNodeGeo, hasDivider: boolean): void {
  const { x, y, width: w, height: h } = node;
  const shadow = node.shadowing ?? 0;
  addPoint(box, x - 1, y - 1);
  // mission tail-1px: the uninset `x + w` max-X above is the DIVIDER LINE's
  // own ink (`LimitFinder#drawULine` — `addPoint(x + dx, y + dy)`, no `-1`),
  // NOT the rect's. A box that draws no divider contributes only the rect's
  // own `LimitFinder#drawRectangle` corner (`x + w - 1`). Jar-verified both
  // ways: `jocela-05-niba392` (divider present, `<line x2="65.0625">` ==
  // rect `x+w` exactly) needs `x + w`; `bilare-19-fufe539` (`hide empty
  // description` => `EntityImageStateEmptyDescription.drawU` draws "rect
  // ONLY, no divider", ZERO `<line>` elements in the jar's own SVG) needs
  // `x + w - 1` and yields the jar's own document width 361 exactly.
  addPoint(box, hasDivider ? x + w : x + w - 1, y + h - 1);
  if (shadow > 0) {
    addPoint(box, x + w - 1 + 2 * shadow, y + h - 1 + 2 * shadow);
  }
}

/** mission G4 S10: a note's own `<path>`-based folded-corner/opale-notch
 *  outline (`renderer-note.ts`) — `LimitFinder`'s generic path-vertex walk
 *  for a `UPath`/`Opale` shape reports its own bounding box with NO
 *  systematic inset on EITHER corner (unlike a `URectangle`'s own `-1`
 *  stroke-half-width heuristic, {@link addStateBoxInk}) — jar-verified
 *  against `labono-83-nega255`'s own document canvas: combining the
 *  note's UNINSET `[x,y]..[x+w,y+h]` box with `foo`'s own `addStateBoxInk`
 *  contribution reproduces the fixture's real `236x71` canvas exactly
 *  (`plans/g4-state-svg/ledger.md` S10 has the full arithmetic). */
function addNoteInk(box: InkBox, x: number, y: number, w: number, h: number): void {
  addPoint(box, x, y);
  addPoint(box, x + w, y + h);
}

/** SI31 T4 (G5, mechanism 8): the composite south cap's own uninset ink.
 *  The cap is a SEPARATE shape reaching the container's FULL `y + height`
 *  (`~/git/plantuml/.../svek/RoundedContainer.java:89-91`) and, on
 *  `RoundedSouth.drawU`'s `rounded != 0` branch, a `UPath` — so
 *  `LimitFinder#drawUPath` folds it with ZERO inset (`.../klimt/drawing/
 *  LimitFinder.java:164-167`), exactly 1 px past the outline `URectangle`'s
 *  `y + height - 1` from `#drawRectangle` (`LimitFinder.java:184-188`). That
 *  difference IS this term — no constant. X already reaches `x + width` via
 *  the composite branch's own `addStateBoxInk`. Gate and full derivation:
 *  `StateNodeGeo.southCapInk` (state-geo-types.ts). */
function addSouthCapInk(box: InkBox, node: StateNodeGeo): void {
  if (node.southCapInk !== true) return;
  addPoint(box, node.x + node.width, node.y + node.height);
}

/** One node's own ink contribution (recurses into composite children AND
 *  this node's own nested `.transitions` — `state-composite-geo.ts`
 *  already positions both in the SAME absolute coordinate space
 *  `StateGeometry.states` uses, no re-basing needed here. Mission G4 S5:
 *  a composite node's own pass edges live on `node.transitions` now (the
 *  transition-nesting mechanism), not a separate flat array threaded in by
 *  the caller — walking them here keeps every ink-box call site's own
 *  signature unchanged while still covering the SAME ink this recursion
 *  covered before the restructuring (previously via a flat
 *  `outTransitions` accumulator merged into the top-level `transitions`
 *  array by the caller). */
/** The core lines a composite's inner result draws: its own pass's, or each region's. */
function innerLinesOf(node: StateNodeGeo): FlatSvekLines[] {
  const regions = (node.concurrentRegions ?? []).flatMap((r) => (r.svekLines === undefined ? [] : [r.svekLines]));
  return node.svekLines === undefined ? regions : [node.svekLines, ...regions];
}

/** What is inside a composite: its children, and the inner pass's lines as core drew them (ssd T10: `LimitFinder` walks
 *  `InnerStateAutonom#drawU` into them). */
function addInnerInk(box: InkBox, node: StateNodeGeo): void {
  for (const child of node.children) addNodeInk(box, child);
  for (const lines of innerLinesOf(node)) addLinesInk(box, { linesInk: flatLinesInk(lines) });
}

function addNodeInk(box: InkBox, node: StateNodeGeo): void {
  // A region's leaf is its bare `SvekResult`, whose `drawU` draws its content and no box (`SvekResult.java:69-95`).
  // A hidden cluster's `drawU` returns at once (`Cluster.java:311-313`), while its nodes and links are still measured.
  if (node.regionLeaf === true || (node.hidden === true && node.children.length > 0)) {
    addInnerInk(box, node);
    return;
  }
  // A leaf's image is core's: the pass's own ink walk measured it where it stands (`state-svek-lines.ts#flatLinesOf`).
  if (node.coreLeaf === true) return;
  if (node.kind === 'note') {
    addNoteInk(box, node.x, node.y, node.width, node.height);
    return;
  }
  {
    // A composite's own outer box draws no divider line, but this call is
    // deliberately left at the pre-existing `hasDivider: true` ink: the
    // composite reuse is flagged NOT-jar-verified in this module's own doc
    // comment, and flipping it is a separate, separately-evidenced change.
    // stdd T6c: a `frame` cluster is one `URectangle` (`USymbolFrame`, through `ClusterDecoration`), whose
    // ink is `x - 1 .. x + w - 1` (`LimitFinder.java:184-188`) with no uninset line -- tucotu-42's canvas 128.
    addStateBoxInk(box, node, node.usymbol === undefined);
    // G9/T8: a border-point composite reserves ink OUTSIDE the frame it draws
    // -- jar's ink/draw passes frontier it against different child rectangles.
    // Same `-1`/`+0` insets as the rect ink above. See `StateNodeGeo.inkOverflow`.
    const over = node.inkOverflow;
    if (over !== undefined) {
      addPoint(box, node.x - over.left - 1, node.y - over.top - 1);
      addPoint(box, node.x + node.width + over.right, node.y + node.height + over.bottom - 1);
    }
    addSouthCapInk(box, node);
    // `ConcurrentStates.java:75-89` draws each separator as a `ULine` a `DASH`
    // past the content, past the composite's own box on a `||` stack;
    // `LimitFinder#drawULine` folds both ends with no inset.
    for (const sep of node.separators ?? []) {
      addPoint(box, sep.x1, sep.y1);
      addPoint(box, sep.x2, sep.y2);
    }
    addInnerInk(box, node);
  }
}

/** The shared ink-point accumulation walk {@link computeStateDocumentDims},
 *  {@link computeStateInkShift}, and {@link computeSvekResultGeometry} consume. */
function buildInkBox(states: readonly StateNodeGeo[], lines: InkLines): InkBox {
  const box = newInkBox();
  for (const n of states) addNodeInk(box, n);
  addLinesInk(box, lines);
  return box;
}

/**
 * lgm-T1c: the `LimitFinder` ink {@link computeStateDocumentDims} and
 * {@link computeStateInkShift} measure, un-reduced -- what a mainframe frames
 * (`BigFrame.java:77-91`, `DiagramChromeFactory.java:332-337`).
 */
export function computeStateInkBox(states: readonly StateNodeGeo[], lines: InkLines): InkBox {
  return buildInkBox(states, lines);
}

export interface StateDocumentDims {
  readonly width: number;
  readonly height: number;
}

/**
 * The `SvekResult`/`TextBlockExporter`/`SvgGraphics` recipe (see module doc
 * comment), applied to state's own plain-geometry `StateNodeGeo` tree and
 * its passes' core line ink instead of a klimt `UGraphic` draw pass. Returns
 * `{width: 0, height: 0}` for an empty diagram (no ink at all) rather than
 * `NaN` from an unbounded `Infinity` box.
 */
export function computeStateDocumentDims(
  states: readonly StateNodeGeo[],
  lines: InkLines,
  margin?: DocumentMargin,
): StateDocumentDims {
  const raw = svekDimension(buildInkBox(states, lines));
  // Empty diagram (no ink at all): stay {0, 0} rather than applying the
  // margin to nothing, which would yield 6x6. The pre-refactor code got this
  // from an early `return {width: 0, height: 0}` before the margin
  // arithmetic; sharing the recipe made the guard explicit:
  // a `{0, 0}` raw is the "no ink walked" sentinel, indistinguishable in
  // VALUE from 1x1 ink at the origin, and only the former skips the margin.
  if (raw.width === 0 && raw.height === 0) return raw;
  return applyCucaDocumentMargin(raw, margin);
}

export interface StateInkShift {
  readonly dx: number;
  readonly dy: number;
}

/**
 * `SvekResult#calculateDimension`'s `moveDelta(6 - minMax.getMinX(), 6 -
 * minMax.getMinY())` — the uniform translate applied to every state/
 * transition position (post-layout, pre-render) so the diagram's own ink
 * extent's top-left corner lands at `(JAR_INK_MARGIN, JAR_INK_MARGIN)`.
 * Returns `{dx: 0, dy: 0}` for an empty diagram.
 */
export function computeStateInkShift(states: readonly StateNodeGeo[], lines: InkLines): StateInkShift {
  return svekInkShift(buildInkBox(states, lines));
}

export interface SvekResultGeometry {
  readonly width: number;
  readonly height: number;
  readonly dx: number;
  readonly dy: number;
  /** The ink extent itself, before the delta and the move: what `minMaxOf` answers the core pass with (D4). */
  readonly ink: InkBox;
}

/**
 * `SvekResult#calculateDimension()`'s FULL mechanism (mission G4 S4,
 * mechanism 7 — the composite-wrapper sizing/position gap): upstream
 * derives BOTH the reported dimension (`minMax.getDimension().delta(15,
 * 15)`) AND the `moveDelta(6 - minMax.getMinX(), 6 - minMax.getMinY())`
 * position shift from the SAME `TextBlockUtils.getMinMax` ink-extent walk
 * over a wrapped child pass's own DRAWN content — NOT from a naive
 * geometric (node/edge-extent-only) bounding box. `state-composite-
 * cluster.ts#tightContentDimension`'s own S3 trial fix used the naive
 * geometric box and was jar-verified WRONG by exactly the leaf-state-box
 * ink rule's `-1` min-corner asymmetry ({@link addStateBoxInk}'s
 * `[x-1,...] x [y-1,...]`, see this module's own doc comment) — that trial
 * shrank two fixtures' own diff counts (evidence the mechanism was
 * directionally right) but never reached byte-exact and regressed two
 * pinned `size-backlog.json` entries, so it was reverted.
 *
 * This function reproduces the REAL upstream mechanism (both halves driven
 * by the SAME ink-extent bbox, not two independent formulas) — jar-verified
 * byte-exact width/height/child-position on `coteta-47-mare883` (1 nesting
 * level) and `lonuti-97-voko521` (2 levels) once wired through
 * `state-composite-autonom.ts#buildPlainAutonomPass`. See plans/g4-state-svg
 * /ledger.md S4 for the full hand-derivation (why the shift is `(7,7)`, not
 * the naively-expected `(6,6)`).
 *
 * The pass's lines fold as core drew them (`InkLines`, ssd T10).
 * @see ~/git/plantuml/.../svek/SvekResult.java:130-135
 */
export function computeSvekResultGeometry(states: readonly StateNodeGeo[], lines: InkLines): SvekResultGeometry {
  // The SAME `SvekResult#calculateDimension` recipe the document-level
  // functions above use — dimension and moveDelta together, which is what
  // that one upstream method returns. This was a third inline copy.
  const box = buildInkBox(states, lines);
  return { ...svekDimension(box), ...svekInkShift(box), ink: box };
}
