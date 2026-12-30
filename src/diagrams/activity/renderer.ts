/**
 * Activity diagram SVG renderer.
 *
 * Pure function: ActivityGeometry + Theme → SVG string.
 * No DOM, no async.
 */

import { activityShadowFilterDef } from './activity-shadow.js';
import type { ActivityGeometry } from './layout/tile-layout.js';
import type { Theme } from '../../core/theme.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import type { SvgDimensionStyleFlag } from '../../core/klimt/document-shell.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import {} from '../../core/latex.js';
import { drawNodesDispatchingGotos } from './activity-renderer-terminals.js';
import { drawCrossLaneDecorations, drawEdge } from './activity-renderer-edges.js';
import { openActivityGraphic } from './activity-ug.js';
import { drawSwimlaneChrome, drawSwimlaneTitles } from './activity-renderer-swimlanes.js';
import { withSeparationSpace } from './activity-rainbow.js';
import {
  applyColorMapperToFragment,
  colorMapperOf,
  mapDocumentBackground,
} from '../../core/klimt/color/fragment-color-mapper.js';
import { SVG_CANVAS_CEIL, activityDocumentMargin } from './activity-layout-constants.js';
import { withActivityMeasurer } from './activity-string-bounder.js';
import { withDeferredFormat } from '../../core/svg-format.js';
import { diagramBorderOf } from '../../core/diagram-border.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The `data-diagram-type` root attribute value the jar stamps on every
 *  exported activity document -- `net.sourceforge.plantuml.core.DiagramType`
 *  (`DiagramType.java:45`), written by `TextBlockExporter
 *  #createUGraphicSVG` (`core/TextBlockExporter.java:293`). Setting it is
 *  what routes this fragment through `core/assemble-svg.ts`'s klimt document
 *  shell instead of the generic `svgRoot`, mirroring the per-engine constant
 *  class/state/description/json each declare for the same purpose. */
export const DIAGRAM_TYPE_ACTIVITY = 'ACTIVITY';

/**
 * T3j (journal row 36) / b3-T3a (family E): the RAW (pre-margin, pre-floor)
 * dims chrome centres against -- `svek/DecorateEntityImage.java:144-150`'s
 * `getTextX` aligns title/header/footer text against this exact un-floored
 * span, not the floored `totalWidth`/`totalHeight`. `geo.rawWidth`/
 * `rawHeight` (`canvas-origin.ts#computeCanvasOrigin`'s own `ink +
 * RECENTRED_ENLARGE`, the SAME smaller pre-document-margin padding term
 * `activity-layout-constants.ts#RECENTRED_ENLARGE`'s own doc cites) now
 * carries that value exactly (`ActivityGeometry.rawWidth`'s own doc) --
 * T3j's own margin-subtraction fallback (`totalWidth/Height - margin`,
 * which loses the ink span's fractional part whenever it does not already
 * land on the integer grid) is kept only for hand-built `ActivityGeometry`
 * test fixtures that bypass `finalizeGeometry` and so never populate it.
 */
export function preChromeDims(geo: ActivityGeometry, theme: Theme): { width: number; height: number } {
  if (geo.rawWidth !== undefined && geo.rawHeight !== undefined) {
    return { width: geo.rawWidth, height: geo.rawHeight };
  }
  const m = activityDocumentMargin(theme);
  return {
    width: geo.totalWidth - (m.left + m.right + SVG_CANVAS_CEIL),
    height: geo.totalHeight - (m.top + m.bottom + SVG_CANVAS_CEIL),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** The theme a laid-out activity diagram is drawn with: the layout's sprites, its measurer and its arrow spacing. */
export function activityDrawTheme(geo: ActivityGeometry, skinTheme: Theme): Theme {
  // unwind2-S11: the layout's `sprite` map (`layoutActivity`), so the draw
  // resolves a label's `<$sprite>` exactly as the sizer did.
  const spriteTheme = geo.sprites === undefined ? skinTheme : { ...skinTheme, sprites: geo.sprites };
  // isw-T2-act F1: draw through the layout's own bounder (`Swimlanes.java:239,246`).
  const measured = geo.measurer === undefined ? spriteTheme : withActivityMeasurer(spriteTheme, geo.measurer);
  return withSeparationSpace(measured, geo.colorArrowSeparationSpace);
}

/** Whether the lanes are drawn: with zero or one lane there is no chrome (`Swimlanes.java:254-255`). */
export function hasSwimlaneChrome(geo: ActivityGeometry): boolean {
  return geo.swimlanes.length > 1;
}

/**
 * Render an activity diagram geometry into an SVG string.
 *
 * Draw order (D5 of `plans/activity-swimlane-rendering/decisions.md`):
 * with chrome (`swimlanes.length > 1`), the band/per-lane-nodes/dividers
 * come from `drawSwimlaneChrome` (`activity-renderer-swimlanes.ts`),
 * then any cross-lane immediate decoration (T3h, `drawCrossLaneDecorations`
 * -- the Cross pass, before the deferred-`Snake` flush), then every edge,
 * then titles LAST. With zero or one lane there is no chrome to draw
 * (`Swimlanes.java:254-255`) and the output is the plain node-then-edge order,
 * byte-identical to a diagram with no swimlanes.
 */
export function renderActivity(geo: ActivityGeometry, skinTheme: Theme): RenderFragment & SvgDimensionStyleFlag {
  const theme = activityDrawTheme(geo, skinTheme);
  // isw-T2c-scale: scaled => formatted once, by the scale pass (SvgGraphics.java:468-475).
  const deferred = geo.exportScaled === true;
  // The whole body on one `UGraphicSvg` (`Swimlanes.java:238`), serialised once.
  const drawn = withDeferredFormat(deferred, () => {
    const graphic = openActivityGraphic(theme);
    drawActivityBody(graphic.ug, geo, theme);
    return graphic.finish();
  });
  const raw = preChromeDims(geo, theme);
  return {
    ...(deferred ? { numbersDeferred: true as const } : {}),
    // add4-T3d: `TitledDiagram#muteColorMapper` maps EVERY drawn colour
    // (`ColorMapper.java:80-91`), applied once to the assembled body.
    body: applyColorMapperToFragment(drawn.body, colorMapperOf(theme)),
    width: geo.totalWidth,
    height: geo.totalHeight,
    // ubt-T2a: the graphic's `ensureVisible` fold, which every composer shifts with the body;
    // `finalizeActivityFragment` canvases on it.
    drawnMaxX: drawn.maxX,
    drawnMaxY: drawn.maxY,
    // smc-T3a: the root background through the same mapper (`SvgGraphics.java:181-182`).
    background: mapDocumentBackground(theme.colors.background, colorMapperOf(theme)),
    // T2d-a pass 2 (row DOCGRAD): `skinparam backgroundColor <c1>-<c2>` --
    // see `theme.colors.backgroundGradient`'s own doc comment. Omitted
    // entirely (not `undefined`, `exactOptionalPropertyTypes`) for the
    // common case, mirroring `preserveAspectRatio` below.
    ...(theme.colors.backgroundGradient !== undefined ? { backgroundGradient: theme.colors.backgroundGradient } : {}),
    diagramType: DIAGRAM_TYPE_ACTIVITY,
    ...diagramBorderOf(theme),
    // `SvgGraphics#manageShadow`: the one shadow filter, once a shadowed box is drawn (`activity-shadow.ts`).
    ...(drawn.shadowed ? { extraDefs: activityShadowFilterDef() } : {}),
    // lad-T2a: `TextBlockExporter.java:306-307` -- `skinparam lengthAdjust`; spread
    // only when set so unset output stays byte-identical (D4).
    ...(theme.lengthAdjust !== undefined ? { lengthAdjust: theme.lengthAdjust } : {}),
    // sds T2: `TextBlockExporter.java:418-421` -- `skinParam.svgDimensionStyle()` on the `SvgOption`; `false` drops
    // the root `style`/`width`/`height` (`SvgGraphics.java:795-799`). The shell's spread carries it (D1).
    ...(theme.svgDimensionStyle === false ? { svgDimensionStyle: false as const } : {}),
    // T3j: `index.ts#applyAnnotationChrome`'s activity branch undoes the
    // document-margin shift baked into `body` above, composes chrome around
    // the result at these RAW dims, then re-applies the margin to the
    // chrome-decorated whole -- see `preChromeDims`'s own doc comment for
    // the exact inverse this subtracts.
    preChromeWidth: raw.width,
    preChromeHeight: raw.height,
    // add2 T3e (family G): `theme.preserveAspectRatio` (`core/theme-root-
    // fields.ts`) forwarded verbatim -- `RenderFragment.preserveAspectRatio`
    // reaches `document-shell.ts#assembleDocumentShell` unchanged (add2 T2d
    // plumbing; this is the first producer to set it). Omitted entirely
    // (not `undefined`, `exactOptionalPropertyTypes`) when no `skinparam
    // preserveAspectRatio` was declared, which already takes
    // `DEFAULT_PRESERVE_ASPECT_RATIO` ('none') at that consumer.
    ...(theme.preserveAspectRatio !== undefined ? { preserveAspectRatio: theme.preserveAspectRatio } : {}),
  };
}

/**
 * {@link renderActivity}'s draw, in its documented order, on any `UGraphic`.
 *
 * NO background rect here: the jar paints it from `SvgGraphics`'s
 * constructor, guarded (`SvgGraphics.java:186-192`: white, black and
 * transparent paint nothing) and sized to the FINAL canvas -- both in
 * `core/assemble-svg-activity.ts#finalizeActivityFragment`. The colour
 * still reaches the root `style` (`SvgGraphics.java:805-806`).
 */
export function drawActivityBody(ug: UGraphic, geo: ActivityGeometry, theme: Theme): void {
  const hasChrome = hasSwimlaneChrome(geo);

  if (hasChrome) {
    drawSwimlaneChrome(ug, geo, theme);
  } else {
    // add4-T3d: `TextBlockInterceptorUDrawable` (single lane only,
    // `Swimlanes.java:251-258`) -- goto lines drawn as the nodes are.
    drawNodesDispatchingGotos(ug, geo.nodes, theme);
  }

  // T3h: `Swimlanes.java:350-352`'s Cross pass draws a cross-lane
  // connection's own non-`Snake` decoration immediately, BEFORE
  // `cross.flushUg()` drains every deferred `Snake` below -- see
  // `drawCrossLaneDecorations`'s own doc.
  drawCrossLaneDecorations(ug, geo, theme);

  for (const edge of geo.edges) drawEdge(ug, edge, theme);

  if (hasChrome) drawSwimlaneTitles(ug, geo, theme);
}
