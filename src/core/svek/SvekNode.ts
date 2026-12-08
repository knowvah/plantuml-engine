/**
 * SvekNode: one leaf of a svek pass. It takes a `ColorSequence` value at construction, answers the leaf image's size
 * and shape, writes the node the DOT names (`appendShape`), and holds the corner `DotStringFactory#solve` reads back
 * (`moveDelta`) and, for an octagon or hexagon, the polygon graphviz drew.
 *
 * Port-only, by the dot-engine seam (sdc D2 and survey convention 1):
 * - `appendShape` returns the `DotInputNode` the seam takes instead of appending DOT text. The colour is not carried:
 *   `svek-dot-sequence.ts` replays the counter for the DOT-text view.
 * - `getUid` is the entity's uid, the id every `DotInputGraph` keys a node by, not upstream's `sh%04d` of the colour
 *   (`SvekNode.java:111`); the colour is still consumed here, so every later value keeps upstream's number.
 * - the solved corner comes from the `DotLayoutResult` (`graph-layout-svek-read.ts`), not from SVG text.
 *
 * Mutable by contract, as upstream: `setCluster` while printing, `moveDelta`/`setPolygon` while solving, `moveDelta`
 * again from `SvekResult`.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekNode.java:60-513
 */
import type { Entity } from '../abel/Entity.js';
import { usePortP, type EntityPosition } from '../abel/EntityPosition.js';
import type { Kal } from '../abel/Kal.js';
import type { Together } from '../abel/Together.js';
import { Direction } from '../abel/Direction.js';
import type { DotInputNode, DotInputNodeShape } from '../graph-layout.types.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../klimt/geom/MagneticBorderNone.js';
import type { XDimension2D } from '../klimt/geom/XDimension2D.js';
import { UPolygon } from '../klimt/shape/UPolygon.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { UTranslate } from '../klimt/UTranslate.js';
import { ClassCastException, IllegalStateException, UnsupportedOperationException } from '../real/AbstractReal.js';
import type { ColorSequence } from './ColorSequence.js';
import type { ClusterLayout } from './cluster-layout.js';
import type { Margins } from './image/EntityImageDescriptionSupport.js';
import type { Ports } from './Ports.js';
import { ShapeType } from './ShapeType.js';
import { UnportedError } from './UnportedError.js';

/** `IEntityImage`, as far as a svek node reads it. @see IEntityImage.java:46-60 */
export interface SvekNodeImage {
  calculateDimension(stringBounder: StringBounder): XDimension2D;
  /** `IEntityImage#drawU`: `SvekResult` draws the image at the node's corner. */
  drawU(ug: UGraphic): void;
  getShapeType(): ShapeType;
  getShield(stringBounder: StringBounder): Margins;
  getOverscanX(stringBounder: StringBounder): number;
  isHidden(): boolean;
  /** `TextBlock#getMagneticBorder`, `MagneticBorderNone` when absent. */
  getMagneticBorder?(): MagneticBorder;
  /** `WithPorts#getPorts`: `RECTANGLE_HTML_FOR_PORTS` images. */
  getPorts?(stringBounder: StringBounder): Ports;
  /** `EntityImagePort`/`EntityImageStateBorder` (no core port): `RECTANGLE_PORT` images. */
  getMaxWidthFromLabelForEntryExit?(stringBounder: StringBounder): number;
  /** `EntityImageLollipopInterface#addImpact`. */
  addImpact?(angle: number): void;
  /** Port-only: each nested svek pass this image draws, at the corner `drawU` draws it (`PassVisitor`). Retired by
   *  #302/#303 with it. */
  walkPasses?(x: number, y: number, stringBounder: StringBounder, visit: PassVisitor): void;
}

/**
 * Port-only: called once per nested svek pass with the corner its `drawU` translates it to, relative to where the
 * walk started. An engine whose images cannot draw yet (state, ssd D3) draws each pass's lines there. Retired by
 * #302/#303, when state's clusters and leaves draw through core and `drawU` reaches every pass itself.
 */
export type PassVisitor = (pass: SvekNodeImage, x: number, y: number) => void;

/** `appendShapeInternal`'s shapes. @see SvekNode.java:313-338 */
const DOT_SHAPE: Partial<Record<ShapeType, DotInputNodeShape>> = {
  [ShapeType.RECTANGLE]: 'rect',
  [ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE]: 'rect',
  [ShapeType.FOLDER]: 'rect',
  [ShapeType.OCTAGON]: 'octagon',
  [ShapeType.HEXAGON]: 'hexagon',
  [ShapeType.DIAMOND]: 'diamond',
  [ShapeType.CIRCLE]: 'circle',
  [ShapeType.OVAL]: 'ellipse',
  [ShapeType.ROUND_RECTANGLE]: 'rounded',
};

/** The shapes a non-zero shield may have. @see SvekNode.java:218-220 */
const SHIELDABLE: ReadonlySet<ShapeType> = new Set([
  ShapeType.RECTANGLE,
  ShapeType.RECTANGLE_HTML_FOR_PORTS,
  ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE,
]);

/**
 * `appendLabelHtmlSpecialForPort`: a label wider than this takes the HTML table, padded by the label less this and
 * floored at {@link MIN_PORT_PAD}; a narrower one, the plain rect. The jar's pin (`oracle/pin.json`, `b066ee08c31`
 * `SvekNode.java:180-186`) has the gate; upstream `3ab290b8c93` (#1236) removed it after the pin.
 */
// Code review: SvekNode.ts mixes Java line numbers from oracle pin b066ee08c31 (port-label gate) with working-tree
// numbers elsewhere. Revisit if oracle/pin.json advances past 3ab290b8c93; drop the gate and re-point all cites then.
const PORT_LABEL_INSET = 40;
/** @see SvekNode.java:190-191 (at the pin) */
const MIN_PORT_PAD = 10;

/** `drawKals`' order. @see SvekNode.java:438-441 */
const KAL_DIRECTIONS = [Direction.DOWN, Direction.UP, Direction.LEFT, Direction.RIGHT] as const;

/** @see SvekNode.java:60 */
export class SvekNode {
  private readonly type: ShapeType;
  private dimImage: XDimension2D | undefined;
  private readonly uid: string;
  private readonly color: number;
  private minX = 0;
  private minY = 0;
  private shieldValue: Margins | undefined;
  private readonly entityPosition: EntityPosition;
  private readonly image: SvekNodeImage;
  private readonly stringBounder: StringBounder;
  private cluster: ClusterLayout | undefined;
  private readonly leaf: Entity;
  private polygon: UPolygon | undefined;

  /** @see SvekNode.java:103-112 */
  constructor(ent: Entity, image: SvekNodeImage, colorSequence: ColorSequence, stringBounder: StringBounder) {
    this.stringBounder = stringBounder;
    this.entityPosition = ent.getEntityPosition();
    this.image = image;
    this.type = image.getShapeType();

    this.color = colorSequence.getValue();
    this.uid = ent.getUid();
    this.leaf = ent;
  }

  /** @see SvekNode.java:76-78 */
  getEntityPosition(): EntityPosition {
    return this.entityPosition;
  }

  /** @see SvekNode.java:82-84 */
  getCluster(): ClusterLayout | undefined {
    return this.cluster;
  }

  /** @see SvekNode.java:86-88 */
  setCluster(cluster: ClusterLayout): void {
    this.cluster = cluster;
  }

  /** @see SvekNode.java:97-101 */
  getTogether(): Together | undefined {
    return this.leaf.getTogether();
  }

  /** The colour this node took from the sequence (upstream's `sh%04d` suffix and `color=` value). */
  getColor(): number {
    return this.color;
  }

  /** @see SvekNode.java:114-118 */
  private getDimImage(): XDimension2D {
    this.dimImage ??= this.image.calculateDimension(this.stringBounder);
    return this.dimImage;
  }

  /** @see SvekNode.java:120-122 */
  getType(): ShapeType {
    return this.type;
  }

  /** @see SvekNode.java:124-126 */
  getWidth(): number {
    return this.getDimImage().getWidth();
  }

  /** @see SvekNode.java:128-130 */
  getHeight(): number {
    return this.getDimImage().getHeight();
  }

  /**
   * The node the DOT names for this leaf (module comment). Port-only, by the seam: a `usePortP` entity carries
   * `isPort`, so the emitter writes the `:P` the jar's `Link#getEntityPort` puts on its line ends
   * (`Link.java:227-231`) whatever its shape.
   * @see SvekNode.java:132-172
   */
  appendShape(stringBounder: StringBounder): DotInputNode {
    const node = this.appendShapeOfType(stringBounder);
    return usePortP(this.entityPosition) ? { ...node, isPort: true } : node;
  }

  /** @see SvekNode.java:132-172 */
  private appendShapeOfType(stringBounder: StringBounder): DotInputNode {
    if (this.type === ShapeType.RECTANGLE_HTML_FOR_PORTS) return this.appendLabelHtmlSpecialForLink(stringBounder);
    if (this.type === ShapeType.RECTANGLE_PORT) return this.appendLabelHtmlSpecialForPort(stringBounder);
    if (this.type === ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE) return this.appendHtml();
    if (this.type === ShapeType.RECTANGLE && this.isShielded()) return this.appendHtml();
    return { id: this.uid, width: this.getWidth(), height: this.getHeight(), shape: this.appendShapeInternal() };
  }

  // Code review: getLayoutWidth throws for any image exposing
  // getMaxWidthFromLabelForEntryExit, but upstream (SvekNode.java:175-176)
  // widens only EntityImagePort; a state border must return getWidth().
  // Unreachable today (no caller; Smetana-only). Revisit if a layoutWidth
  // caller is wired or EntityImagePort is ported.
  /**
   * Smetana's node width: a port's marker widened to its label. `image instanceof EntityImagePort` needs a class
   * core has not ported (a state border answers the same member and is not widened), so that arm throws.
   * @see SvekNode.java:174-179
   */
  getLayoutWidth(): number {
    if (this.image.getMaxWidthFromLabelForEntryExit !== undefined)
      throw new UnportedError('EntityImagePort', 'SvekNode.java:182, Smetana only');

    return this.getWidth();
  }

  /** @see SvekNode.java:188-198 */
  private getMaxWidthFromLabelForEntryExit(stringBounder: StringBounder): number {
    if (this.image.getMaxWidthFromLabelForEntryExit === undefined)
      throw new UnsupportedOperationException('UnsupportedOperationException: no entry/exit label width');

    return this.image.getMaxWidthFromLabelForEntryExit(stringBounder);
  }

  /** @see SvekNode.java:180-186 (at the pin, {@link PORT_LABEL_INSET}) */
  private appendLabelHtmlSpecialForPort(stringBounder: StringBounder): DotInputNode {
    const width2 = Math.trunc(this.getMaxWidthFromLabelForEntryExit(stringBounder));
    if (width2 > PORT_LABEL_INSET) return this.appendLabelHtmlSpecialForPortHtml(width2 - PORT_LABEL_INSET);
    return this.appendLabelHtmlSpecialForPortBasic();
  }

  /** `PORT="P"` cell between two blank rows `fullWidth` wide. @see SvekNode.java:189-205 (at the pin) */
  private appendLabelHtmlSpecialForPortHtml(width: number): DotInputNode {
    const fullWidth = Math.max(width, MIN_PORT_PAD);
    return {
      id: this.uid,
      width: this.getWidth(),
      height: this.getHeight(),
      shape: 'plaintext',
      isPort: true,
      portPad: fullWidth,
    };
  }

  /** `shape=rect,label=""` at the image's size. @see SvekNode.java:207-220 (at the pin) */
  private appendLabelHtmlSpecialForPortBasic(): DotInputNode {
    return { id: this.uid, width: this.getWidth(), height: this.getHeight(), shape: 'rect' };
  }

  /** @see SvekNode.java:215-224 */
  private shield(): Margins {
    if (this.shieldValue === undefined) {
      this.shieldValue = this.image.getShield(this.stringBounder);
      if (!this.shieldValue.isZero() && !SHIELDABLE.has(this.type)) throw new IllegalStateException(this.type);
    }
    return this.shieldValue;
  }

  /**
   * The 3x3 table whose centre `PORT="h"` cell is the node and whose outer cells are the shield; an edge names the
   * centre (`:h`) only when the node is shielded (`Bibliotekon#getNodeUid`).
   * @see SvekNode.java:226-260
   */
  private appendHtml(): DotInputNode {
    const s = this.shield();
    return {
      id: this.uid,
      width: this.getWidth(),
      height: this.getHeight(),
      shape: 'plaintext',
      ...(this.isShielded() ? { qualifierShielded: true as const } : {}),
      shieldMargins: { x1: s.getX1(), x2: s.getX2(), y1: s.getY1(), y2: s.getY2() },
    };
  }

  /** One row per port band; the seam's emitter writes the `appendTr` rows from them. @see SvekNode.java:262-311 */
  private appendLabelHtmlSpecialForLink(stringBounder: StringBounder): DotInputNode {
    if (this.image.getPorts === undefined) throw new ClassCastException('ClassCastException: the image has no ports');

    const ports = this.image.getPorts(stringBounder);
    return {
      id: this.uid,
      width: this.getWidth(),
      height: this.getHeight(),
      shape: 'plaintext',
      portRows: ports
        .getAllPortGeometry()
        .map((geom) => ({ id: geom.getId(), position: geom.getPosition(), height: geom.getHeight() })),
    };
  }

  /** @see SvekNode.java:313-338 */
  private appendShapeInternal(): DotInputNodeShape {
    if (this.type === ShapeType.RECTANGLE && this.isShielded())
      throw new UnsupportedOperationException('UnsupportedOperationException: a shielded rectangle is an HTML node');
    if (this.type === ShapeType.RECTANGLE_HTML_FOR_PORTS)
      throw new UnsupportedOperationException('UnsupportedOperationException: a port table is an HTML node');

    const shape = DOT_SHAPE[this.type];
    if (shape === undefined) throw new IllegalStateException(this.type);
    return shape;
  }

  /** @see SvekNode.java:340-345 */
  getUid(): string {
    return this.uid;
  }

  /** @see SvekNode.java:347-349 */
  getMinX(): number {
    return this.minX;
  }

  /** @see SvekNode.java:351-353 */
  getMinY(): number {
    return this.minY;
  }

  /** @see SvekNode.java:355-357 */
  getImage(): SvekNodeImage {
    return this.image;
  }

  /** @see SvekNode.java:359-361 */
  getPosition(): { readonly x: number; readonly y: number } {
    return { x: this.minX, y: this.minY };
  }

  /** @see SvekNode.java:363-365 */
  getSize(): XDimension2D {
    return this.getDimImage();
  }

  /** `RectangleArea(minX, minY, maxX, maxY)`; `RectangleArea` has no core port. @see SvekNode.java:367-369 */
  getRectangleArea(): { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number } {
    return { minX: this.minX, minY: this.minY, maxX: this.minX + this.getWidth(), maxY: this.minY + this.getHeight() };
  }

  /**
   * A qualified end of some link of the diagram, or a non-zero shield. The link scan comes first so the shield is
   * not sized before every edge exists (upstream issue 1467).
   * @see SvekNode.java:371-386
   */
  isShielded(): boolean {
    for (const link of this.leaf.getDiagram().getLinks())
      if ((this.leaf === link.getEntity1() && link.hasKal1()) || (this.leaf === link.getEntity2() && link.hasKal2()))
        return true;

    return !this.shield().isZero();
  }

  /** @see SvekNode.java:388-391 */
  resetMove(): void {
    this.minX = 0;
    this.minY = 0;
  }

  /** @see SvekNode.java:393-396 */
  moveDelta(deltaX: number, deltaY: number): void {
    this.minX += deltaX;
    this.minY += deltaY;
  }

  /** @see SvekNode.java:398-400 */
  isHidden(): boolean {
    return this.image.isHidden();
  }

  /** The polygon graphviz drew, in the node's frame. @see SvekNode.java:404-406 */
  setPolygon(minX: number, minY: number, points: readonly { readonly x: number; readonly y: number }[]): void {
    this.polygon = new UPolygon(points).translate(-minX, -minY);
  }

  /** @see SvekNode.java:408-410 */
  getPolygon(): UPolygon | undefined {
    return this.polygon;
  }

  /** @see SvekNode.java:412-414 */
  getPoint2D(x: number, y: number): { readonly x: number; readonly y: number } {
    return { x: this.minX + x, y: this.minY + y };
  }

  /** @see SvekNode.java:416-418 */
  getOverscanX(stringBounder: StringBounder): number {
    return this.image.getOverscanX(stringBounder);
  }

  /** `((EntityImageLollipopInterface) image).addImpact(angle)`. @see SvekNode.java:420-422 */
  addImpact(angle: number): void {
    if (this.image.addImpact === undefined)
      throw new ClassCastException('ClassCastException: the image is no lollipop');
    this.image.addImpact(angle);
  }

  /** @see SvekNode.java:424-433 */
  drawKals(ug: UGraphic): void {
    for (const direction of KAL_DIRECTIONS) drawList(ug, this.leaf.getKals(direction));
  }

  /** @see SvekNode.java:435-441 */
  fixOverlap(): void {
    fixHoverlap(this.leaf.getKals(Direction.DOWN));
    fixHoverlap(this.leaf.getKals(Direction.UP));
  }

  /** The image's border, read in the node's frame. @see SvekNode.java:475-481 */
  getMagneticBorder(): MagneticBorder {
    return {
      getForceAt: (position: { readonly x: number; readonly y: number }, stringBounder?: StringBounder): UTranslate => {
        const orig = this.image.getMagneticBorder?.() ?? new MagneticBorderNone();
        return orig.getForceAt({ x: position.x - this.minX, y: position.y - this.minY }, stringBounder);
      },
    };
  }

  /** @see SvekNode.java:508-511 */
  getBestMatch(candidate: string): string | undefined {
    return this.leaf.getBestMatch(candidate);
  }
}

/**
 * `LineOfSegments` over the boxes, then `kal.moveX`. Core `Kal` is a stub (`abel/Kal.ts`) and no core path files
 * one (`Entity#addKal` has no core caller; class keeps its own copy in `class-kal-overlap.ts`, sdc D7), so a box
 * here is unported.
 * @see SvekNode.java:443-455
 */
function fixHoverlap(list: readonly Kal[]): void {
  if (list.length > 0) throw new UnportedError('Kal#moveX and LineOfSegments', 'SvekNode.java:443-455');
}

/** `kal.drawU(ug)` for each box; see {@link fixHoverlap}. @see SvekNode.java:457-460 */
function drawList(_ug: UGraphic, list: readonly Kal[]): void {
  if (list.length > 0) throw new UnportedError('Kal#drawU', 'SvekNode.java:457-460');
}
