/**
 * ssd T9 (D3): a state pass's lines, drawn by core `SvekEdge` as `SvekResult#drawU`'s line loop draws them: the flat
 * diagram's one pass (T9), and every pass of a composite one (T10, `state-svek-composite.ts#withCompositeLines`).
 *
 * Each pass keeps its solved `Bibliotekon` and each line's `SvekEdgeInput`, built once
 * from the unmoved pass (`svek-result-edges.ts#edgeInputsOf`). State's layout then moves the whole drawing (the
 * `moveDelta` ink shift and the document margin, `layout.ts#applyStateDocumentMargin`); {@link shiftFlatLines} carries
 * that move, and {@link drawFlatLines} draws every line under it, in `Bibliotekon#allLines` order with one shared id
 * set, through core `drawEdges`: path, extremities, label (its emoji and creole atoms, #201, #254), the `note on link`
 * merged into it and the quantifiers.
 *
 * State ports none of `SvekResult` here: the line loop is core's port of it (`SvekResult.java:91-100`).
 *
 * @see src/core/svek/svek-result-edges.ts (`drawEdges`)
 */
import { renderDrawableToFragment } from '../../core/klimt/document-shell-fragment.js';
import type { UDrawable } from '../../core/klimt/shape/UDrawable.js';
import type { UGraphic, UGraphicWithUrl } from '../../core/klimt/UGraphic.js';
import { withContentGradientIds } from '../../core/svg-defs.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { UHidden } from '../../core/klimt/shape/UHidden.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Bibliotekon } from '../../core/svek/Bibliotekon.js';
import type { SvekEdgeInput } from '../../core/svek/SvekEdge.js';
import type { SvekNode, SvekNodeImage } from '../../core/svek/SvekNode.js';
import { AbstractEntityImage } from '../../core/svek/image/AbstractEntityImage.js';
import { EntityImageJson } from '../../core/svek/image/EntityImageJson.js';
import { EntityImageMap } from '../../core/svek/image/EntityImageMap.js';
import { EntityImageNoteSized } from '../../core/svek/image/EntityImageNoteSized.js';
import type { SvekEdgeLine } from '../../core/svek/svek-edge-line.js';
import { drawEdges } from '../../core/svek/svek-result-edges.js';
import { drawKermorNotes } from '../../core/svek/cluster-kermor-notes.js';
import type { ClusterLayout } from '../../core/svek/cluster-layout.js';
import type { SvekSkinParam } from '../../core/svek/svek-skin-param.js';
import { buildCluster } from '../../core/svek/svek-result-cluster.js';
import { DiagramType as UpstreamDiagramType } from '../../core/diagram-type-set.js';
import { driverBounderFor, runInkWalkDrawn } from '../../core/klimt/drawing/ink-walk.js';
import type { InkBox } from './layout-ink-transition.js';
import { type DocumentShadow, onDocumentShadow } from './state-shadow.js';

/**
 * The solved flat pass's lines, and the move from the svek frame to the drawn one.
 *
 * Port-only coupling: the geometry carries the live core pass (`Bibliotekon`, the `SvekEdgeInput`s, the clusters'
 * `ClusterLayout`). Core draws each cluster (#302), each leaf image (#303) and each line (D3), but state's renderer
 * still walks the pass, because it draws the notes (#304) and the composites' own boxes (`InnerStateAutonom`,
 * `ConcurrentStates`) itself. It goes when those move and the whole pass draws through `SvekResult#drawU`.
 */
export interface FlatSvekLines {
  readonly bibliotekon: Bibliotekon;
  /** Each entity uid of the diagram, by the state id the geometry keys it by, read before the driver mutes a group
   *  into a leaf (`state-svek-composite.ts#entityNamesOf`): the pass's nodes and clusters in state ids. */
  readonly names: ReadonlyMap<string, string>;
  /** The diagram's skin param, which a cluster and its kermor notes are built with (`svek-result-cluster.ts`,
   *  `cluster-kermor-notes.ts`). */
  readonly skinParam: SvekSkinParam;
  readonly inputs: ReadonlyMap<SvekEdgeLine, SvekEdgeInput>;
  /** The lines' `LimitFinder` ink in the svek frame, `undefined` when they draw nothing ({@link flatLinesOf}). */
  readonly ink: InkBox | undefined;
  readonly dx: number;
  readonly dy: number;
  /**
   * `drawEdges`' frame correction (`svek-result-edges.ts#autoLinkDx`): a nested pass's `SvekResult#getFrameCorrection`
   * once moved; the root's is set where state performs its `moveDelta` (`layout.ts`). Absent: 0.
   */
  readonly frameCorrection?: number;
}

/**
 * A leaf image core built and draws (`GeneralImageBuilder.java:104-242`): not a note, which state still draws (#304),
 * and not a group's override image (`InnerStateAutonom`, `ConcurrentStates`, a region's `SvekResult`).
 */
export function isCoreLeafImage(image: SvekNodeImage): boolean {
  if (image instanceof EntityImageNoteSized) return false;
  return image instanceof AbstractEntityImage || image instanceof EntityImageMap || image instanceof EntityImageJson;
}

/** The leaves core draws, each at its corner, as core `SvekResult#drawU`'s node loop draws them (`SvekResult.java:81-86`);
 *  a note and a composite stay state's until the whole pass draws through it (module comment). */
function drawCoreLeaves(ug: UGraphic, bibliotekon: Bibliotekon): void {
  for (const node of bibliotekon.allNodes()) {
    const image = node.getImage();
    if (isCoreLeafImage(image)) image.drawU(ug.apply(new UTranslate(node.getMinX(), node.getMinY())));
  }
}

/**
 * The lines of a solved pass, with their ink: the `LimitFinder` walk of `SvekResult#calculateDimension` over the line
 * loop, a hidden line measured whole (`LimitFinder.java:79`): `SvekResult.java:126-135`, walked by core.
 * @see src/core/klimt/drawing/ink-walk.ts (`runInkWalkDrawn`)
 */
export function flatLinesOf(
  bibliotekon: Bibliotekon,
  inputs: ReadonlyMap<SvekEdgeLine, SvekEdgeInput>,
  measurer: StringMeasurer,
  pass: Pick<FlatSvekLines, 'names' | 'skinParam'>,
  frameCorrection = 0,
): FlatSvekLines {
  const walked = runInkWalkDrawn(
    (ug) => {
      // `SvekResult#calculateDimension` walks `drawU`: each cluster's kermor notes, the nodes, then the lines
      // (`:70-100`). A hidden node is measured whole (`LimitFinder.java:79`).
      for (const cluster of bibliotekon.allCluster()) drawKermorNotes(ug, cluster, pass.skinParam);
      drawCoreLeaves(ug, bibliotekon);
      drawEdges(ug, bibliotekon, inputs, frameCorrection);
    },
    driverBounderFor(measurer),
    measurer,
  );
  const ink =
    walked === undefined
      ? undefined
      : { minX: walked.getMinX(), minY: walked.getMinY(), maxX: walked.getMaxX(), maxY: walked.getMaxY() };
  return { bibliotekon, ...pass, inputs, ink, dx: 0, dy: 0, ...(frameCorrection === 0 ? {} : { frameCorrection }) };
}

/**
 * A pass's lines as they stand when called: the ink walk runs then, so before the pass's `moveDelta` it measures the
 * unmoved lines (`SvekResult#calculateDimension`'s walk) and after it the moved ones (each line's `getDelta`).
 */
export type PassLinesOf = () => FlatSvekLines;

/** The lines' ink where they are drawn, `undefined` when they draw nothing. */
export function flatLinesInk(lines: FlatSvekLines): InkBox | undefined {
  const { ink, dx, dy } = lines;
  return ink === undefined
    ? undefined
    : { minX: ink.minX + dx, minY: ink.minY + dy, maxX: ink.maxX + dx, maxY: ink.maxY + dy };
}

/** The same lines, drawn `(dx, dy)` further on. */
export function shiftFlatLines(lines: FlatSvekLines, dx: number, dy: number): FlatSvekLines {
  return { ...lines, dx: lines.dx + dx, dy: lines.dy + dy };
}

/** An entity's open link, as the SVG driver's `startUrl` takes it. */
export interface ActiveUrl {
  readonly url: string;
  readonly tooltip: string;
}

/** The fragment uid of a pass's lines and kermor notes, as `renderDrawableToFragment` takes it. */
const FLAT_LINES_UID = 'state-flat-lines';

/** What the fragments of one document are drawn with, and the shadow they report to it. */
export interface FragmentPaint {
  readonly measurer: StringMeasurer;
  readonly shadow: DocumentShadow;
  /** The furthest point a fragment made visible (`SvgGraphics#ensureVisible`), which the document grows to. */
  readonly canvas: { width: number; height: number };
}

/**
 * `drawable` rendered as a fragment of the pass: one `SvgGraphics` numbers the gradients upstream; the fragment's
 * own ride inline under content ids, for the document pass to lift and number (`svg-defs.ts#withContentGradientIds`).
 */
function passFragmentMarkup(drawable: UDrawable, { measurer, shadow, canvas }: FragmentPaint): string {
  const fragment = renderDrawableToFragment(drawable, { uid: FLAT_LINES_UID, width: 0, height: 0, measurer });
  canvas.width = Math.max(canvas.width, fragment.width);
  canvas.height = Math.max(canvas.height, fragment.height);
  const shadowed = onDocumentShadow(fragment, shadow);
  const lifted = withContentGradientIds(shadowed.defs, shadowed.body);
  return lifted.defs + lifted.body;
}

/**
 * Every line of one pass, under the enclosing entity's open link. Each line carries its pass's `moveDelta`
 * (`SvekEdgeLine#getDelta`, zero for the root, which state moves itself); `frameCorrection` takes a group auto-link
 * into the jar's frame (`svek-result-edges.ts#autoLinkDx`).
 */
export function drawFlatLines(lines: FlatSvekLines, paint: FragmentPaint, activeUrl?: ActiveUrl): string {
  const drawable = {
    drawU: (ug: UGraphic): void => {
      // The enclosing entity's link stays open while its inner result draws (`InnerStateAutonom.java:141-157`); the
      // SVG driver re-opens it inside each line's group (`SvgGraphics#addTopOpenedLinkIfNeeded`).
      const withUrl = ug as UGraphicWithUrl<ActiveUrl>;
      if (activeUrl !== undefined) withUrl.startUrl?.(activeUrl);
      drawEdges(
        ug.apply(new UTranslate(lines.dx, lines.dy)),
        lines.bibliotekon,
        lines.inputs,
        lines.frameCorrection ?? 0,
      );
      if (activeUrl !== undefined) withUrl.closeUrl?.();
    },
  };
  return passFragmentMarkup(drawable, paint);
}

/**
 * One node of a pass where the pass is drawn: its image at the node's corner (`SvekResult.java:81-86`), under the
 * enclosing entity's open link.
 */
export function drawPassNode(
  lines: FlatSvekLines,
  node: SvekNode,
  paint: FragmentPaint,
  activeUrl?: ActiveUrl,
): string {
  const corner = { x: lines.dx + node.getMinX(), y: lines.dy + node.getMinY(), hidden: node.isHidden() };
  return drawLeafImage(node.getImage(), corner, paint, activeUrl);
}

/**
 * A leaf image at `corner`, under the enclosing entity's open link. A hidden one draws through `UHidden.HIDDEN`
 * (`SvekResult.java:84`), which leaves its comment and the shadow filter its shapes define.
 */
export function drawLeafImage(
  image: SvekNodeImage,
  corner: { readonly x: number; readonly y: number; readonly hidden?: boolean },
  paint: FragmentPaint,
  activeUrl?: ActiveUrl,
): string {
  const drawable = {
    drawU: (ug: UGraphic): void => {
      const withUrl = ug as UGraphicWithUrl<ActiveUrl>;
      if (activeUrl !== undefined) withUrl.startUrl?.(activeUrl);
      const target = corner.hidden === true ? ug.apply(UHidden.HIDDEN) : ug;
      image.drawU(target.apply(new UTranslate(corner.x, corner.y)));
      if (activeUrl !== undefined) withUrl.closeUrl?.();
    },
  };
  return passFragmentMarkup(drawable, paint);
}

/**
 * One cluster of a pass where the pass is drawn, as `Cluster#drawU` draws it: its kermor notes, its comment, then its
 * group with the frame and the header (`Cluster.java:312-351`), under the enclosing entity's open link. Core builds the
 * cluster from the solved `ClusterLayout` (`svek-result-cluster.ts#buildCluster`), as `SvekResult#drawU` does.
 */
export function drawPassCluster(
  lines: FlatSvekLines,
  cluster: ClusterLayout,
  paint: FragmentPaint,
  activeUrl?: ActiveUrl,
): string {
  const drawable = {
    drawU: (ug: UGraphic): void => {
      const moved = ug.apply(new UTranslate(lines.dx, lines.dy));
      drawKermorNotes(moved, cluster, lines.skinParam);
      const withUrl = ug as UGraphicWithUrl<ActiveUrl>;
      if (activeUrl !== undefined) withUrl.startUrl?.(activeUrl);
      buildCluster(cluster, UpstreamDiagramType.STATE, lines.skinParam).drawU(moved);
      if (activeUrl !== undefined) withUrl.closeUrl?.();
    },
  };
  return passFragmentMarkup(drawable, paint);
}
