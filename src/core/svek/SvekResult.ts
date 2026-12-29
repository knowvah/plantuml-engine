/**
 * SvekResult: the `SvekResult` class a solved svek pass answers (legacy activity and Chen EER draw through it, sdc T8),
 * and the two constants its `calculateDimension` applies to every svek diagram's ink extent (`INK_DELTA`,
 * `JAR_INK_MARGIN`) with the ink-extent helpers built on them. The constants are the single owner for all engines:
 * class, description and state read them while they keep their own pipelines (sdc D7).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java
 *
 * ```java
 * public XDimension2D calculateDimension(StringBounder stringBounder) {
 *     if (minMax == null) {
 *         minMax = TextBlockUtils.getMinMax(this, stringBounder, false);
 *         clusterManager.moveDelta(6 - minMax.getMinX(), 6 - minMax.getMinY());
 *     }
 *     return minMax.getDimension().delta(15, 15);
 * }
 * ```
 *
 * Upstream applies this to the shared `SvekResult`, so the class,
 * description and state engines are all reading the SAME two numbers off
 * the SAME method. They previously each declared their own copy — four
 * declarations of two constants — and the drift that predicts had already
 * started.
 *
 * **Why these are shared and `HACK_X_FOR_POLYGON` is not.** The ink modules
 * carry a stated klimt-free-module convention that duplicates
 * `HACK_X_FOR_POLYGON` rather than importing it, and that reason is real
 * and specific: `core/klimt/drawing/LimitFinder.ts` keeps that constant
 * PRIVATE, so there is nothing to import. It does not extend to these two —
 * they are `SvekResult`'s, not `LimitFinder`'s privates, and nothing ever
 * blocked sharing them. The convention had been applied by association.
 */

import { UHidden } from '../klimt/shape/UHidden.js';
import type { Entity } from '../abel/Entity.js';
import type { IEntityImage } from '../abel/IEntityImage.js';
import type { HColor } from '../abel/Colors.js';
import type { DotData } from '../dot/DotData.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { MinMax } from '../klimt/geom/MinMax.js';
import { XDimension2D } from '../klimt/geom/XDimension2D.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { DotStringFactory } from './DotStringFactory.js';
import { Margins } from './image/EntityImageDescriptionSupport.js';
import { ShapeType } from './ShapeType.js';
import type { SvekEdgeInput } from './SvekEdge.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import type { PassVisitor } from './SvekNode.js';
import { drawEdges, edgeInputsOf } from './svek-result-edges.js';
import { drawKermorNotes } from './cluster-kermor-notes.js';
import { buildCluster } from './svek-result-cluster.js';
import type { ClusterLayout } from './cluster-layout.js';
import { drawUntranslated } from './svek-result-untranslated.js';
import { useSwimlanes, type SvekSkinParam } from './svek-skin-param.js';

/** `SvekResult#calculateDimension`'s `.delta(15, 15)` padding. */
export const INK_DELTA = 15;

/** `SvekResult#calculateDimension`'s `moveDelta(6 - minMax.getMinX(),
 *  6 - minMax.getMinY())` — the origin the ink extent is shifted to. */
export const JAR_INK_MARGIN = 6;

/** An accumulated ink extent. `minX` is `Infinity` when nothing was drawn. */
export interface InkExtent {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * `SvekResult#calculateDimension`'s return: the ink extent plus
 * {@link INK_DELTA} on each axis.
 *
 * T3a/jititi (`unknown/jititi-15-maxe512`, `class A / class B / remove *;
 * restore A` — cdd5-T5d's cascade fix leaves ALL three entities removed):
 * an empty ink box is NOT a `{width: 0, height: 0}` sentinel. Upstream's
 * `LimitFinder#getMinMax` (`klimt/drawing/LimitFinder.java:217-221`)
 * converts the "nothing drawn" infinity sentinel to `MinMax.getEmpty(true)`
 * = `(0,0,0,0)`, and `SvekResult#calculateDimension` (`svek/SvekResult.java
 * :130-135`) applies `.delta(15, 15)` to THAT unconditionally — there is no
 * Java branch that skips the delta for an empty walk. So the real jar
 * result for zero ink is `(15, 15)`, not `(0, 0)` — confirmed against
 * jititi's own oracle SVG (`width="21px" height="21px" viewBox="0 0 21
 * 21"`: `(15,15)` ink + `CucaDiagram`'s `(0,5,5,0)` margin +
 * `SvgGraphics#ensureVisible`'s truncating `+1` = `21x21`, `core/
 * TextBlockExporter.ts#applyCucaDocumentMargin`). Both `class` and `state`
 * (the two consumers) previously hand-rolled the WRONG `{0, 0}` early
 * return here (to dodge `NaN` from an unbounded `Infinity` box) — this
 * substitutes the same `(0,0,0,0)` MinMax the jar itself falls back to,
 * so `.delta`/`INK_DELTA` still applies, matching upstream exactly.
 */
export function svekDimension(box: InkExtent): { width: number; height: number } {
  const minX = Number.isFinite(box.minX) ? box.minX : 0;
  const minY = Number.isFinite(box.minY) ? box.minY : 0;
  const maxX = Number.isFinite(box.maxX) ? box.maxX : 0;
  const maxY = Number.isFinite(box.maxY) ? box.maxY : 0;
  return {
    width: maxX - minX + INK_DELTA,
    height: maxY - minY + INK_DELTA,
  };
}

/**
 * `SvekResult#calculateDimension`'s `moveDelta(6 - minX, 6 - minY)` — the
 * translation that puts the drawn ink's min corner at
 * ({@link JAR_INK_MARGIN}, {@link JAR_INK_MARGIN}).
 *
 * `{dx: 0, dy: 0}` for an empty extent, same guard as {@link svekDimension}.
 */
export function svekInkShift(box: InkExtent): { dx: number; dy: number } {
  if (!Number.isFinite(box.minX)) return { dx: 0, dy: 0 };
  return { dx: JAR_INK_MARGIN - box.minX, dy: JAR_INK_MARGIN - box.minY };
}

/** The seam that measures the ink of a drawing: `TextBlockUtils.getMinMax(this, stringBounder, false)`. */
export type InkWalk = (draw: (ug: UGraphic) => void) => MinMax;

/** What `SvekResult` reads besides its dot data and factory: the ink walk and the edge inputs' context. */
export interface SvekResultSeams {
  readonly inkWalk: InkWalk;
  /** Port-only (ssd D4, `svek-driver-seams.ts#MinMaxOf`): the extent in place of the ink walk. */
  readonly minMaxOf?: (result: SvekResult) => MinMax;
  readonly skinParam: SvekSkinParam;
  /** The bounder the edge inputs measure their texts with. */
  readonly stringBounder: StringBounder;
}

function inkOf(minMax: MinMax): InkExtent {
  return { minX: minMax.getMinX(), minY: minMax.getMinY(), maxX: minMax.getMaxX(), maxY: minMax.getMaxY() };
}

/**
 * SvekResult: the text block a solved svek pass draws. `drawU` is upstream's sequence (every cluster not packed,
 * every node image at its corner, then `computeKal` and every line, `svek-result-edges.ts#drawEdges`); `calculateDimension` measures that drawing's ink once and
 * moves every node, line and cluster in place by `moveDelta(6 - minX, 6 - minY)`, answering the ink plus 15.
 *
 * Port-only: positions are the svek frame less `originShift`. Off swimlanes the ink shift cancels it; under swimlanes
 * (`useSwimlanes`) everything is drawn `originShift` further, since the lane lines start at the svek frame's y = 0
 * (`Cluster#drawSwinLinesState`), and a swimlane only takes the x of `moveDelta` (`Cluster.java:129-136, 438-446`). A
 * hidden node is skipped where upstream applies `UHidden.HIDDEN`.
 *
 * Mutable by contract, as upstream: `calculateDimension` moves the factory's `Bibliotekon` once.
 *
 * Merged from `activity-legacy/renderer-svek-result.ts` and `cheneer/renderer-svek-result.ts` (sdc T8).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:59-152
 */
export class SvekResult implements IEntityImage {
  readonly __iEntityImageBrand?: never;
  private readonly dotData: DotData;
  private readonly clusterManager: DotStringFactory;
  private readonly seams: SvekResultSeams;
  private minMax: InkExtent | undefined;
  // Code review: svek layout mutates the AST (overrideImage, simplifier) and
  // SvekResult caches edge inputs on first drawU, so a second layout or draw of
  // the same diagram is not supported, as upstream. Revisit if a caller re-lays
  // out the same diagram object.
  private inputs: Map<SvekEdgeLine, SvekEdgeInput> | undefined;

  /** @see SvekResult.java:64-67 */
  constructor(dotData: DotData, clusterManager: DotStringFactory, seams: SvekResultSeams) {
    this.dotData = dotData;
    this.clusterManager = clusterManager;
    this.seams = seams;
  }

  /**
   * Port-only read of the solved pass (upstream keeps `clusterManager` private): what the DOT tests read, where the
   * jar's `svek-N.dot` dump is the observable.
   */
  getDotStringFactory(): DotStringFactory {
    return this.clusterManager;
  }

  /** The group this pass lays out, `dotData.getTopParent()` (port-only accessor, as `getDotStringFactory`). */
  getTopParent(): Entity {
    return this.dotData.getTopParent();
  }

  private swimlanes(): boolean {
    return useSwimlanes(this.dotData.geDiagramType(), this.seams.skinParam);
  }

  /** The translation of the svek frame: `originShift` under swimlanes, else none (class comment). */
  private origin(): UTranslate {
    const shift = this.clusterManager.getOriginShift();
    return this.swimlanes() && shift !== undefined ? new UTranslate(shift.x, shift.y) : UTranslate.none();
  }

  /** @see SvekResult.java:69-100 */
  drawU(ug: UGraphic): void {
    this.drawAll(ug);
  }

  /** `Cluster#drawU` for one cluster of this pass. @see Cluster.java:311-351 */
  private drawCluster(cluster: ClusterLayout, ug: UGraphic): void {
    const group = cluster.getGroup();
    const { skinParam } = this.seams;
    // Its kermor notes first, ahead of the comment and the group (Cluster.java:315-320).
    drawKermorNotes(ug, cluster, skinParam);
    // A group that became a leaf after it was printed: `Cluster#getStyle` throws in `drawU`'s `try`, so the frame and
    // its header are not drawn (Cluster.java:341-344, 407-413, Entity.java:358-372).
    if (!group.isGroup()) return;
    // The frame is refitted onto its border points on every walk, the ink walk's included, unless the group is hidden
    // (Cluster.java:312-313, 342). The drawn half is built from the box that refit leaves.
    if (!group.isHidden()) cluster.fitToEntryExitPoints(ug.getStringBounder());
    buildCluster(cluster, this.dotData.geDiagramType(), skinParam).drawU(ug);
  }

  /**
   * `drawU`. A hidden node or line is drawn through `UHidden.HIDDEN` (`SvekResult.java:84,97`), which the
   * `LimitFinder` of the ink walk takes and still measures (`LimitFinder.java:79`).
   */
  private drawAll(ug: UGraphic): void {
    const bibliotekon = this.clusterManager.getBibliotekon();
    const diagramType = this.dotData.geDiagramType();
    const { skinParam, stringBounder } = this.seams;
    // Before the images draw: a line tells a half lollipop which way it opens.
    const originShift = this.clusterManager.getOriginShift();
    this.inputs ??= edgeInputsOf(bibliotekon, { diagramType, skinParam, stringBounder, originShift });
    const origin = this.origin();
    const ugO = ug.apply(origin);
    const clusterUg = this.swimlanes() ? ug.apply(UTranslate.dx(origin.getDx())) : ugO;
    for (const cluster of bibliotekon.allCluster()) {
      if (!cluster.getGroup().isPacked()) this.drawCluster(cluster, clusterUg);
    }

    for (const node of bibliotekon.allNodes()) {
      const ug2 = node.isHidden() ? ugO.apply(UHidden.HIDDEN) : ugO;
      node.getImage().drawU(ug2.apply(new UTranslate(node.getMinX(), node.getMinY())));
      drawUntranslated(ugO, node, { diagramType, skinParam });
    }

    drawEdges(ugO, bibliotekon, this.inputs, this.frameCorrection());
  }

  /**
   * Port-only: this pass, then each pass a node image draws, at the corner `drawU` draws it (`drawAll`: the svek
   * frame's origin, then the node's corner).
   */
  walkPasses(x: number, y: number, stringBounder: StringBounder, visit: PassVisitor): void {
    visit(this, x, y);
    const origin = this.origin();
    for (const node of this.clusterManager.getBibliotekon().allNodes())
      node
        .getImage()
        .walkPasses?.(x + origin.getDx() + node.getMinX(), y + origin.getDy() + node.getMinY(), stringBounder, visit);
  }

  /** Port-only: {@link drawEdges}' frame correction for this pass's lines (an engine drawing them itself, ssd D3). */
  getFrameCorrection(): number {
    return this.frameCorrection();
  }

  /** {@link drawEdges}' frame correction: `originShift.x` once moved, off swimlanes (`svek-result-edges.ts`). */
  private frameCorrection(): number {
    if (this.minMax === undefined || this.swimlanes()) return 0;
    return this.clusterManager.getOriginShift()?.x ?? 0;
  }

  /** The document style's background. @see SvekResult.java:117-121 */
  getBackcolor(): HColor | null {
    const style = this.seams.skinParam.getCurrentStyleBuilder().getMergedStyle(StyleQueries.DOCUMENT);
    return style?.value('BackGroundColor').asColor(this.seams.skinParam.getIHtmlColorSet()) ?? null;
  }

  /**
   * The ink walk, or the engine's extent where its images cannot draw (`minMaxOf`, ssd D4), then the one move.
   * @see SvekResult.java:126-135
   */
  calculateDimension(_stringBounder: StringBounder): XDimension2D {
    if (this.minMax === undefined) {
      const { minMaxOf } = this.seams;
      this.minMax = inkOf(minMaxOf === undefined ? this.seams.inkWalk((ug) => this.drawAll(ug)) : minMaxOf(this));
      const { dx, dy } = svekInkShift(this.minMax);
      this.clusterManager.moveDelta(dx, dy);
    }
    const { width, height } = svekDimension(this.minMax);
    return new XDimension2D(width, height);
  }

  /** @see SvekResult.java:137-139 */
  getShapeType(): ShapeType {
    return ShapeType.RECTANGLE;
  }

  /** @see SvekResult.java:141-143 */
  getShield(_stringBounder: StringBounder): Margins {
    return Margins.NONE;
  }

  /** @see SvekResult.java:145-147 */
  isHidden(): boolean {
    return false;
  }

  /** @see SvekResult.java:149-151 */
  getOverscanX(_stringBounder: StringBounder): number {
    return 0;
  }
}
