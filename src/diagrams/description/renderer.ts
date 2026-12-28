/**
 * The klimt-backed renderer of the description (component, use case, deployment) engine (T17): a laid-out body drawn
 * into a real `UGraphicSvg` document.
 *
 * The body draws in `SvekResult#drawU`'s order (`renderer-draw-sequence.ts`), or as the ELK maker's drawing.
 *
 * The document preamble is `TextBlockExporter#createUGraphicSVG`'s (`core/TextBlockExporter.java:393-424`): `minDim` is
 * the body's dimension plus the diagram's margin, `backcolor` the resolved background, and `rootAttributes` carries
 * `data-diagram-type` = `DiagramType.DESCRIPTION` (`DiagramType.java:45`). `version` stays the literal `$version$`, as
 * every jar golden has it. The page grows past `minDim` only where drawn ink does (`ensureVisible`).
 *
 * `measurer` is the one the layout sized every text with (cdd3-T28, E3-9), so `textLength` agrees with the boxes. It
 * reaches the drawing through `UGraphicSvg` alone: each image reads its string bounder off the `UGraphic`, as
 * upstream's
 * do. It defaults to `jarMeasurer` for a hand-built geometry.
 */

import { UGraphicHandwritten } from '../../core/klimt/drawing/hand/UGraphicHandwritten.js';
import { muteColorMapper } from '../../core/klimt/color/ColorMapper.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import type { Theme } from '../../core/theme.js';
import { DEGENERATED_DELTA } from '../../core/svek/EntityImageDegenerated.js';
import type { DescriptionGeometry } from './layout.js';
import { basicSvgOption, type SvgOption } from '../../core/klimt/drawing/svg/svg-graphics.js';
import { lengthAdjustOverride } from '../../core/klimt/drawing/svg/svg-option.js';
import { UGraphicSvg } from '../../core/klimt/drawing/svg/u-graphic-svg.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { jarMeasurer } from '../../core/measurer-jar.js';
import { drawBody } from './renderer-draw-sequence.js';
import { driverBounderFor } from '../../core/klimt/drawing/ink-walk.js';
import { resolveScaleFactor } from '../../core/scale-command.js';
import { CUCA_DOCUMENT_MARGIN, calculateMargin, type DocumentMargin } from '../../core/document-margin.js';
import { drawDiagramBorder } from '../../core/diagram-border.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { extractViewBoxDims, extractFlatContent, VERSION_PLACEHOLDER } from '../../core/klimt/document-shell.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import { splitLeadingBackgroundRect, URL_PAINT_PREFIX } from '../../core/assemble-svg-backcolor.js';

/** `net.sourceforge.plantuml.core.DiagramType#DESCRIPTION` — verified
 *  against `DiagramType.java:45` and every cached jar description-diagram
 *  fixture's `data-diagram-type` attribute. */
const DIAGRAM_TYPE_DESCRIPTION = 'DESCRIPTION';

/**
 * A lone leaf with no group and no link, drawn as `EntityImageDegenerated` and never laid out
 * (`GraphvizImageBuilder.java:213-222`). The layout says so: the predicate counts what a `remove` hides
 * (`dot/DotData.java:69-71`), which the surviving geometry no longer shows (codd-T4).
 */
function isDegenerateGeo(geo: DescriptionGeometry): boolean {
  return geo.degenerate === true;
}

/**
 * `EntityImageDegenerated#calculateDimension` (`svek/EntityImageDegenerated
 * .java:73-75`, `orig.calculateDimension(sb).delta(delta * 2, delta * 2)`)
 * plus the exporter margin (`TextBlockExporter#calculateFinalDimension`,
 * `:310-314`). The layout's `geo.totalWidth` bakes in the cuca default margin,
 * so a style `Margin` is applied from the leaf's own
 * size instead.
 */
function degenerateDims(geo: DescriptionGeometry, margin: DocumentMargin): DocumentBody['dims'] {
  if (margin === CUCA_DOCUMENT_MARGIN) return { width: geo.totalWidth, height: geo.totalHeight };
  const leaf = geo.nodes[0]!;
  return {
    width: leaf.width + DEGENERATED_DELTA * 2 + margin.left + margin.right,
    height: leaf.height + DEGENERATED_DELTA * 2 + margin.top + margin.bottom,
  };
}

/**
 * The margin-less block `DiagramChromeFactory.create` receives for a degenerate geometry:
 * `EntityImageDegenerated#calculateDimension` (`svek/EntityImageDegenerated.java:73-75`), i.e. the leaf plus
 * `delta * 2` -- no document margin (`UgDiagram.java:123-135` adds that after chrome).
 */
export function degenerateBlockDims(geo: DescriptionGeometry): { width: number; height: number } {
  const leaf = geo.nodes[0]!;
  return { width: leaf.width + DEGENERATED_DELTA * 2, height: leaf.height + DEGENERATED_DELTA * 2 };
}

/** What a body contributes to the document: its draw pass and its dimension. */
interface DocumentBody {
  readonly draw: (target: UGraphic) => void;
  readonly dims: { readonly width: number; readonly height: number };
}

/** `TextBlockExporter#calculateFinalDimension` (`:310-314`): the block's own dimension plus the exporter margin. */
function marginedDims(width: number, height: number, margin: DocumentMargin): DocumentBody['dims'] {
  return { width: width + margin.left + margin.right, height: height + margin.top + margin.bottom };
}

/**
 * The svek body: `SvekResult#drawU` (`renderer-draw-sequence.ts#drawBody`). The layout's ink walk has already measured
 * it (`SvekResult#calculateDimension`, `SvekResult.java:126-135`).
 */
function svekBody(geo: DescriptionGeometry, theme: Theme, margin: DocumentMargin): DocumentBody {
  const { nodes, lines, sprites, smetanaDrawOrder } = geo;
  const body = { nodes, lines, theme, sprites, smetanaDrawOrder };
  return {
    draw: (target) => drawBody(target, body, true),
    dims: isDegenerateGeo(geo)
      ? degenerateDims(geo, margin)
      : marginedDims(geo.preChromeWidth ?? 0, geo.preChromeHeight ?? 0, margin),
  };
}

/**
 * The ELK body: `MyElkDrawing#drawU` (clusters, nodes, edges; `MyElkDrawing.java:110-114`) with the document
 * dimension the geometry already carries (`MyElkDrawing#calculateDimension` plus the `CucaDiagram` margins).
 */
function elkBody(
  elk: NonNullable<DescriptionGeometry['elk']>,
  geo: DescriptionGeometry,
  margin: DocumentMargin,
): DocumentBody {
  const dims =
    margin === CUCA_DOCUMENT_MARGIN
      ? { width: geo.totalWidth, height: geo.totalHeight }
      : {
          width: geo.totalWidth - CUCA_DOCUMENT_MARGIN.left - CUCA_DOCUMENT_MARGIN.right + margin.left + margin.right,
          height: geo.totalHeight - CUCA_DOCUMENT_MARGIN.top - CUCA_DOCUMENT_MARGIN.bottom + margin.top + margin.bottom,
        };
  return { draw: (target) => elk.drawU(target), dims };
}

/** `interactiveBaseFilename = "default"` for a non-sequence diagram (`TextBlockExporter.java:300`). */
const INTERACTIVE_BASE_FILENAME = 'default';

/**
 * A description diagram ready to be drawn, before any backend exists: the options of its document, and the
 * drawing itself. Port-only seam (upstream builds the backend and draws in one method,
 * `TextBlockExporter#exportTo`), so that the SVG backend and the xdot backends (ADR-004) draw the same picture.
 */
export interface DescriptionPicture {
  /** The options `UGraphicSvg.build` takes; a backend for another format reads its colours from them. */
  readonly option: SvgOption;
  /** The size of the page before `scale`: `option.minDim`. */
  readonly dims: { readonly width: number; readonly height: number };
  /** Draws the border and the body into `ug`, a backend at the origin of the page. */
  draw(ug: UGraphic): void;
}

/** The picture of a geometry of {@link layoutDescription}. */
export function descriptionPicture(geo: DescriptionGeometry, theme: Theme): DescriptionPicture {
  const margin = calculateMargin(theme, CUCA_DOCUMENT_MARGIN);
  const body = geo.elk === undefined ? svekBody(geo, theme, margin) : elkBody(geo.elk, geo, margin);
  const { dims } = body;
  const { width, height } = dims;

  // Mission G1 I-scale: `geo.scale` (the `scale ...` directive, if any) is
  // resolved against the UNSCALED document dims above -- mirrors
  // `TextBlockExporter#computeScaleFactor(dim)` reading
  // `calculateFinalDimension()`'s own pre-scale result (see
  // `scale-command.ts`'s module doc for the full mechanism). The resulting
  // factor is applied ONLY inside `SvgGraphicsCore#format`/
  // `#finalizeRootAttributes` (already-faithful, pre-existing code -- see
  // that module's own doc comment) -- `minDim` itself stays unscaled,
  // matching upstream's `ensureVisible(minDim.getWidth(), minDim.getHeight())`.
  // cdd-T30: `theme.dpi` -- `skinParam.getDpi()`
  // (`core/TextBlockExporter.java:206`), default 96 when `skinparam dpi` was
  // never declared (`Theme.dpi`'s own doc comment).
  // codd-T4: a chromed geometry is scaled AFTER chrome (`assemble-svg.ts#finalizeDescriptionFragment`), as the jar
  // scales the chrome-composed block (`TextBlockExporter.java:159-177`).
  const scale = geo.chromed === true ? 1 : resolveScaleFactor(geo.scale, width, height, theme.dpi);

  const option = basicSvgOption({
    minDim: { width, height },
    // dbp-T2b: the gradient when there is one -- `calculateBackColor` hands `SvgOption` an `HColorGradient`
    // and the constructor takes its gradient branch (`SvgGraphics.java:178-183`); `background` is then
    // the raw `red/blue` spelling, which `toSvgPaint` would read as a (garbage) solid colour.
    backcolor: theme.colors.backgroundGradient ?? theme.colors.background,
    scale,
    colorMapper: muteColorMapper(theme),
    interactiveBaseFilename: geo.svgInteractive === true ? INTERACTIVE_BASE_FILENAME : null,
    // `option.withSvgDimensionStyle(skinParam.svgDimensionStyle())` (`TextBlockExporter.java:420`).
    svgDimensionStyle: theme.svgDimensionStyle !== false,
    rootAttributes: new Map([['data-diagram-type', DIAGRAM_TYPE_DESCRIPTION]]),
    // lad-T2b: `TextBlockExporter.java:306-307` (`option.withLengthAdjust(skinParam.getlengthAdjust())`);
    // unset keeps `basicSvgOption`'s SPACING default (D4).
    ...lengthAdjustOverride(theme.lengthAdjust),
  });
  return {
    option,
    dims,
    draw(ug: UGraphic): void {
      // A chromed document draws its border after the chrome (`assemble-svg.ts#finalizeDescriptionFragment`).
      if (geo.chromed !== true) drawDiagramBorder(ug, theme, dims);
      // `TextBlockExporter#exportTo`: `ug.apply(new UTranslate(margin.getLeft(), margin.getTop()))`.
      const translated = ug.apply(new UTranslate(margin.left, margin.top));
      // `if (isHandwritten) ug = new UGraphicHandwritten(ug)` (`TextBlockExporter.java:284-286`); the ink walk above is not.
      body.draw(theme.handwritten === true ? new UGraphicHandwritten(translated) : translated);
    },
  };
}

/**
 * Renders a geometry of {@link layoutDescription} into an SVG document. Every gradient and shadow id is seeded from
 * `geo.seed`.
 */
export function renderDescription(
  geo: DescriptionGeometry,
  theme: Theme,
  measurer: StringMeasurer = jarMeasurer,
): string {
  const picture = descriptionPicture(geo, theme);
  const ug = UGraphicSvg.build(
    geo.seed ?? 0n,
    picture.option,
    VERSION_PLACEHOLDER,
    driverBounderFor(measurer),
    measurer,
  );
  picture.draw(ug);
  return ug.getSvgString();
}

// ---------------------------------------------------------------------------
// T7 -- klimt CompleteSvg -> RenderFragment unwrap (decisions.md D2 "klimt
// fragment feasibility" evidence)
// ---------------------------------------------------------------------------

/**
 * `unwrapKlimtSvg` -- T7 chrome integration evidence (`plans/g0b-annotations/
 * batch-3/T7-pipeline-integration.md`, item 2 / decisions.md D2's
 * description footnote): `SvgGraphicsCore#createXml` (`svg-graphics-core.ts`)
 * unconditionally roots a `<svg>` document via `getRootNode` -- there is no
 * "emit body without document" mode anywhere in `u-graphic-svg.ts` /
 * `svg-graphics.ts` / `svg-graphics-core.ts` to call instead (confirmed by
 * reading all three per the task's read-set). Reworking `SvgGraphicsCore` to
 * add one would touch klimt's own emission behavior, which the task's
 * quality bar explicitly flags as a stop condition ("if klimt fragment
 * extraction requires touching svg-graphics-core.ts emission behavior, STOP
 * and journal the options").
 *
 * So this is the sanctioned fallback: a narrow, string-level unwrap of the
 * complete document `renderDescription` already produces, turning it into a
 * `RenderFragment` `applyChrome` + `assembleSvg` (`src/index.ts`) can compose
 * exactly like every other engine's fragment -- decorate once via the SAME
 * chrome geometry/blocks (`src/core/annotations/`), no third implementation.
 *
 * Only ever invoked when the diagram carries annotations (T7's
 * `applyAnnotationChrome` short-circuits on `isEmpty` first) -- every
 * annotation-free description fixture, including the golden ratchet
 * (`tests/oracle/svg-conformance/description.golden.ratchet.test.ts`),
 * never reaches this function at all, so D5 byte-stability holds trivially.
 *
 * Scoped to the EXACT shape `SvgGraphicsCore#createXml`/`#getRootNode`/
 * `#finalizeRootAttributes` are known to emit -- see `core/klimt/
 * document-shell.ts`'s own doc comments (`extractViewBoxDims`/
 * `extractFlatContent`, extracted from this function during mission G2 N1
 * so the class engine can reuse the same extraction machinery) for the
 * exact producer shape this stays scoped to.
 *
 * `background` is threaded through explicitly (mirrors every other engine's
 * `RenderFragment.background = theme.colors.background`, e.g.
 * `class/renderer.ts`) rather than left unset: klimt's own background rect
 * is already embedded IN `body` (sized to the ORIGINAL canvas, via
 * `SvgGraphicsCore#paintBackcolor`), so `svgRoot`'s own bg rect -- drawn
 * first, full new-canvas-sized -- is what actually covers the area chrome
 * adds (title/legend/caption/header/footer bands); leaving it unset would
 * fall through to `svgRoot`'s hardcoded `#FFFFFF` default regardless of
 * theme.
 */
export function unwrapKlimtSvg(svg: string, background: string): RenderFragment {
  const { width, height } = extractViewBoxDims(svg);
  const { body: klimtBody, extraDefs } = extractFlatContent(svg);
  const { body, documentBackgroundRect } = splitLeadingBackgroundRect(klimtBody);
  // The root `style="...background:"` carries the resolved hex the jar writes
  // (`gray` -> `#808080`), as class's own resolve-before-shell convention (N4).
  // A gradient (a `url(#id)` rect, def already in `extraDefs`) has NO root background:
  // `backcolorString = null` (`SvgGraphics.java:178-183`), the canonical transparent hex
  // `document-shell.ts#hasBackgroundStyle` omits (`background` is the raw `red/blue` here).
  background =
    documentBackgroundRect?.startsWith(URL_PAINT_PREFIX) === true ? '#00000000' : resolveColorToSvgHex(background);
  const fragment: RenderFragment = { body, width, height, background, diagramType: DIAGRAM_TYPE_DESCRIPTION };
  if (extraDefs.length > 0) fragment.extraDefs = extraDefs;
  if (documentBackgroundRect !== undefined) fragment.documentBackgroundRect = documentBackgroundRect;
  return fragment;
}
