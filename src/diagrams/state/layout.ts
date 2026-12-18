/**
 * State diagram layout engine (ssd T10): the core svek driver lays every pass of the parsed diagram out
 * (`CucaDiagramFileMakerSvek`), flat or composite alike, and `./state-svek-composite.ts` reads the solved passes back
 * in state's ids; `./state-composite-geo.ts` maps their positions to `StateNodeGeo`.
 */

import type { StateDiagramAST } from './ast.js';
import { filterRemovedEntities } from './state-directives.js';
import { applyHiddenFlags, hiddenIdsOf, passLinesOf } from './state-hidden.js';
import { attachLinkedNotes } from './state-note-attach.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { flatLinesInk, shiftFlatLines } from './state-svek-lines.js';
import type { InkLines } from './layout-ink-transition.js';
import { layoutComposite } from './state-composite-geo.js';
import { layoutCompositeThroughCore, withCompositeLines } from './state-svek-composite.js';
import type { StateNodeGeo, StateGeometry, StateRegionGeo } from './state-geo-types.js';

export type { StateNodeGeo, StateGeometry } from './state-geo-types.js';
import { computeStateDocumentDims, computeStateInkBox, computeStateInkShift } from './layout-ink-extent.js';
import { svekDimension } from '../../core/svek/SvekResult.js';
import { applyCucaDocumentMargin } from '../../core/TextBlockExporter.js';
import type { DocumentMargin } from '../../core/document-margin.js';
import { isDisplayPositionedNull } from '../../core/annotations/index.js';
import { withAnchorPseudoStyles } from './state-pseudo-style.js';

/** ssd T9: what the ink walk folds for the lines, `(dx, dy)` on: the root pass's core-drawn ink. */
function inkLinesOf(geo: StateGeometry, dx: number, dy: number): InkLines {
  return { linesInk: geo.flatLines === undefined ? undefined : flatLinesInk(shiftFlatLines(geo.flatLines, dx, dy)) };
}

/**
 * ssd T9: the root pass's draw inputs, moved with the drawing. `frameCorrection` is what the root's lines take for
 * the `moveDelta` state performs on them rather than core (`svek-result-edges.ts#autoLinkDx`): core moves a group's
 * cluster box and corrects by `originShift.x`, so a root moved by `dx` here draws its group auto-links
 * `dx - originShift.x` further (`SvekEdge.java:914-920`); none under a mainframe, where no `moveDelta` runs.
 */
function flatDrawFields(
  geo: StateGeometry,
  dx: number,
  dy: number,
  frameCorrection = 0,
): Pick<StateGeometry, 'flatLines'> {
  const moved = geo.flatLines === undefined ? undefined : shiftFlatLines(geo.flatLines, dx, dy);
  return moved === undefined ? {} : { flatLines: frameCorrection === 0 ? moved : { ...moved, frameCorrection } };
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
  return {
    ...g,
    x: g.x + dx,
    y: g.y + dy,
    children,
    ...(g.svekLines === undefined ? {} : { svekLines: shiftFlatLines(g.svekLines, dx, dy) }),
    // mission G4 S6, mechanism 13: the document-margin shift (mechanism 4)
    // walks EVERY top-level state -- a concurrent-region-owning composite's
    // own `concurrentRegions`/`separators` must shift IDENTICALLY, and must
    // be REBUILT from the already-shifted `children` above
    // (not independently re-shifted) so object identity survives this
    // final document-level shift too (`state-composite-geo.ts#shiftGeo`'s
    // own doc comment has the full identity-sharing rationale).
    ...(g.concurrentRegions !== undefined
      ? { concurrentRegions: resliceStateRegions(g.concurrentRegions, children, { dx, dy }) }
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
  shift: { readonly dx: number; readonly dy: number },
): StateRegionGeo[] {
  const out: StateRegionGeo[] = [];
  let childCursor = 0;
  for (const region of original) {
    out.push({
      children: shiftedChildren.slice(childCursor, childCursor + region.children.length),
      ...(region.svekLines === undefined ? {} : { svekLines: shiftFlatLines(region.svekLines, shift.dx, shift.dy) }),
    });
    childCursor += region.children.length;
  }
  return out;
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
    inkLinesOf(geo, m.x, m.y),
  );
  const dx = m.x + (margin?.left ?? 0);
  const dy = m.y + (margin?.top ?? 0);
  const states = geo.states.map((n) => shiftStateNode(n, dx, dy));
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
    ...flatDrawFields(geo, dx, dy),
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
  const lines = inkLinesOf(geo, 0, 0);
  const dims = computeStateDocumentDims(geo.states, lines, margin);
  const ink = computeStateInkShift(geo.states, lines);
  const shift = { dx: ink.dx + (margin?.left ?? 0), dy: ink.dy + (margin?.top ?? 0) };
  const block = svekDimension(computeStateInkBox(geo.states, lines));
  return {
    totalWidth: dims.width,
    totalHeight: dims.height,
    ...(dims.width === 0 && dims.height === 0 ? {} : { preChromeWidth: block.width, preChromeHeight: block.height }),
    ...(margin === undefined ? {} : { documentMargin: margin }),
    states: geo.states.map((n) => shiftStateNode(n, shift.dx, shift.dy)),
    // stdd T6b: a group self-link takes the `moveDelta` a second time (`SvekEdge.java:863-869`): core draws it with
    // this frame correction; under a mainframe no `moveDelta` runs (`applyMainframePlacement`), so none is passed there.
    ...flatDrawFields(geo, shift.dx, shift.dy, (geo.originShift?.x ?? 0) - ink.dx),
  };
}

/** A composite diagram: core lays every pass out, state's builders read them back, and each pass's lines ride on
 *  the node or region that draws them (`state-svek-composite.ts`). */
function layoutCompositeGeometry(ast: StateDiagramAST, theme: Theme, measurer: StringMeasurer): StateGeometry {
  const composite = layoutCompositeThroughCore(ast, theme, measurer);
  return withCompositeLines(layoutComposite(composite, theme), composite.lines);
}

/**
 * A parsed state diagram laid out through the core svek driver. `ast.diagram` is the `StateDiagram` `parseState`
 * projected the AST from: an AST without it (hand-built) lays out only when it has no state and no transition, and
 * throws otherwise (`state-svek-composite.ts#layoutCompositeThroughCore`). The layout consumes `ast.diagram` (core's
 * `Entity#overrideImage` rewrites its groups), so each parsed AST is laid out once.
 */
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

  if (effAst.states.length === 0 && effAst.rootRegions === undefined && effAst.transitions.length === 0) {
    return { totalWidth: 0, totalHeight: 0, states: [] };
  }

  const laid = layoutCompositeGeometry(effAst, theme, measurer);
  // ssq T6: the synthesised `[*]` circles read the `*start*`/`*end*` entities' style off the document builder.
  const raw = withAnchorPseudoStyles(laid, ast.styleBuilder, theme);

  // mission G4 S14: thread `ast.concurrentGlobalIds` through unchanged --
  // see `StateGeometry.concurrentGlobalIds`'s own doc comment for why this
  // is a single end-of-pipeline merge rather than plumbing through every
  // intermediate flat/composite/margin-shift helper.
  // stdd T5a: `hide X` keeps the entity in the layout and marks it for `UHidden`, as core's passes answer it
  // (`state-hidden.ts`).
  const geo: StateGeometry = {
    ...applyStateDocumentMargin(
      raw,
      ast.annotations !== undefined && !isDisplayPositionedNull(ast.annotations.mainFrame),
      theme.diagramMargin,
    ),
    concurrentGlobalIds: effAst.concurrentGlobalIds ?? new Map(),
    measurer,
    ...(ast.sprites !== undefined ? { sprites: ast.sprites } : {}),
    ...(ast.scale !== undefined ? { scale: ast.scale } : {}),
  };
  return applyHiddenFlags(geo, hiddenIdsOf(passLinesOf(geo)));
}
