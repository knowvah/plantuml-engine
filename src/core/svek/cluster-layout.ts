/**
 * The layout half of upstream `Cluster`: the tree of clusters one svek pass opens (`ClusterManager#openCluster`),
 * the nodes printed into each, the four `ColorSequence` values each consumes, and the box and title position
 * `DotStringFactory#solve` reads back. The drawing half is `Cluster.ts` (the shared klimt `Cluster#drawU`), built
 * from this one at draw time by `cluster-layout-draw.ts`; the split is the 500-line hook's (sdc D3), as `SvekEdge`'s.
 *
 * Mutable by contract, as upstream: `addNode`/`createChild` during the print phase, `setPosition`/`setTitlePosition`
 * during `solve`, `moveDelta` once from `SvekResult#calculateDimension`.
 *
 * Port-only: the box is held as the read's corner and size (the `DotLayoutResult` cluster entry), which is what the
 * drawing half takes; `RectangleArea` has no core port. The DOT id the seam keys a cluster by is assigned by
 * `DotStringFactory` from `Bibliotekon#allCluster` order (sdc survey, convention 1); `getClusterId` keeps
 * upstream's colour-based answer.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:112-300, 546-548, 707-739
 */
import type { Entity } from '../abel/Entity.js';
import { EntityPosition } from '../abel/EntityPosition.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import type { LineLocation } from '../tim/LineLocation.js';
import type { Pragma } from '../skin/Pragma.js';
import type { Position } from '../abel/Position.js';
import type { LeafImageSkinParam } from './image/AbstractEntityImage.js';
import { EntityImageNoteLink } from './image/EntityImageNoteLink.js';
import { getStyleName } from './diagram-type-style-name.js';
import { Cluster } from './Cluster.js';
import type { ClusterHeaderResult } from './ClusterHeader.js';
import type { ColorSequence } from './ColorSequence.js';
import { IllegalStateException, NullPointerException } from '../real/AbstractReal.js';
import { useSwimlanes, type SvekSkinParam } from './svek-skin-param.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { manageEntryExitPoint, type FrontierNode } from './cluster-layout-frontier.js';

/** What a cluster reads of the diagram: its type and its skin param (`group.getColors().mute(...)` is not applied). */
export interface ClusterLayoutDiagram {
  getDiagramType(): DiagramType;
  /** `root.diagram.getPragma()`, read by `DotStringFactory` (kermor). */
  getPragma(): Pragma;
  getSkinParam(): Pick<SvekSkinParam, 'getCurrentStyleBuilder' | 'swimlanes' | 'getRankdir'>;
}

/** What a cluster reads of a node. @see SvekNode.java:76-88 */
export interface ClusterLayoutNode extends FrontierNode {
  /** The DOT id `ClusterDotString` lists the node under. @see SvekNode.java:346-351 */
  getUid(): string;
  getEntityPosition(): EntityPosition;
  setCluster(cluster: ClusterLayout): void;
}

/** `Cluster#getRectangleArea`: the solved box's top-left corner and size. @see Cluster.java:283-285 */
export interface ClusterRectangleArea {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A point of the read (`XPoint2D`), in the frame of the `DotLayoutResult`. */
export interface ClusterPoint {
  readonly x: number;
  readonly y: number;
}

/** @see Cluster.java:112 */
export class ClusterLayout {
  private readonly parentCluster: ClusterLayout | undefined;
  private readonly group: Entity;
  private readonly nodes: ClusterLayoutNode[] = [];
  private readonly children: ClusterLayout[] = [];
  private readonly color: number;
  private readonly colorTitle: number;
  private readonly colorNoteTop: number;
  private readonly colorNoteBottom: number;
  readonly diagram: ClusterLayoutDiagram;
  private clusterHeader: ClusterHeaderResult | undefined;
  private xyTitle: ClusterPoint | undefined;
  private xyNoteTop: ClusterPoint | undefined;
  private xyNoteBottom: ClusterPoint | undefined;
  /** `rectangleArea`: the box's top-left corner and size (module comment). */
  private box: { x: number; y: number; readonly width: number; readonly height: number } | undefined;
  private readonly location: LineLocation | undefined;

  /** The root cluster of a pass. @see Cluster.java:161-163 */
  static root(
    location: LineLocation | undefined,
    diagram: ClusterLayoutDiagram,
    colorSequence: ColorSequence,
    root: Entity,
  ): ClusterLayout {
    return new ClusterLayout(location, diagram, undefined, colorSequence, root);
  }

  /** Four colours, in this order, at construction. @see Cluster.java:165-180 */
  private constructor(
    location: LineLocation | undefined,
    diagram: ClusterLayoutDiagram,
    parentCluster: ClusterLayout | undefined,
    colorSequence: ColorSequence,
    group: Entity,
  ) {
    this.location = location;
    this.parentCluster = parentCluster;
    this.group = group;
    this.diagram = diagram;
    this.color = colorSequence.getValue();
    this.colorTitle = colorSequence.getValue();
    this.colorNoteTop = colorSequence.getValue();
    this.colorNoteBottom = colorSequence.getValue();
  }

  /** @see Cluster.java:140-152 */
  moveDelta(deltaX: number, deltaY: number): void {
    if (this.xyNoteTop !== undefined) this.xyNoteTop = move(this.xyNoteTop, deltaX, deltaY);
    if (this.xyNoteBottom !== undefined) this.xyNoteBottom = move(this.xyNoteBottom, deltaX, deltaY);
    if (this.xyTitle !== undefined) this.xyTitle = move(this.xyTitle, deltaX, deltaY);
    if (this.box !== undefined) this.box = moveArea(this.box, deltaX, deltaY);
  }

  /** @see Cluster.java:187-189 */
  getParentCluster(): ClusterLayout | undefined {
    return this.parentCluster;
  }

  /** @see Cluster.java:191-194 */
  addNode(node: ClusterLayoutNode): void {
    this.nodes.push(node);
    node.setCluster(this);
  }

  /** @see Cluster.java:196-198 */
  getNodes(): readonly ClusterLayoutNode[] {
    return this.nodes;
  }

  /** @see Cluster.java:254-256 */
  getChildren(): readonly ClusterLayout[] {
    return this.children;
  }

  /** @see Cluster.java:258-264 */
  createChild(
    location: LineLocation | undefined,
    clusterHeader: ClusterHeaderResult,
    colorSequence: ColorSequence,
    g: Entity,
  ): ClusterLayout {
    const child = new ClusterLayout(location, this.diagram, this, colorSequence, g);
    child.clusterHeader = clusterHeader;
    this.children.push(child);
    return child;
  }

  /** `Collections.singleton(group)`. @see Cluster.java:266-268 */
  getGroups(): readonly Entity[] {
    return [this.group];
  }

  /** @see Cluster.java:270-272 */
  getGroup(): Entity {
    return this.group;
  }

  /** The header the cluster was opened with; the root cluster has none. */
  getClusterHeader(): ClusterHeaderResult {
    if (this.clusterHeader === undefined) throw new IllegalStateException('the root cluster has no header');
    return this.clusterHeader;
  }

  /** `max(header width, ceil(MinimumWidth))` of the group's style. @see Cluster.java:274-277, 407-413 */
  getTitleAndAttributeWidth(): number {
    const builder = this.diagram.getSkinParam().getCurrentStyleBuilder();
    const style = Cluster.getStyle(
      builder,
      getStyleName(this.diagram.getDiagramType()),
      this.group.getUSymbol(),
      this.group.getGroupType(),
      this.group.getStereotype(),
    );
    if (style === undefined) throw new NullPointerException('NullPointerException: no group style merged');
    const minimumWidth = style.value('MinimumWidth').asDouble();
    return Math.max(this.getClusterHeader().titleAndAttributeWidth, Math.trunc(Math.ceil(minimumWidth)));
  }

  /** @see Cluster.java:279-281 */
  getTitleAndAttributeHeight(): number {
    return this.getClusterHeader().titleAndAttributeHeight;
  }

  /** The solved box, `undefined` before `solve`. @see Cluster.java:283-285 */
  getRectangleArea(): ClusterRectangleArea | undefined {
    return this.box;
  }

  /** @see Cluster.java:287-289 */
  setTitlePosition(pos: ClusterPoint): void {
    this.xyTitle = pos;
  }

  /** The title table's min corner `solve` read, `undefined` for a cluster with no title. */
  getTitlePosition(): ClusterPoint | undefined {
    return this.xyTitle;
  }

  /** The TOP note's min corner `solve` read under kermor, `undefined` without one; `drawU` reads it. @see Cluster.java:316-317 */
  getNoteTopPosition(): ClusterPoint | undefined {
    return this.xyNoteTop;
  }

  /** The BOTTOM note's min corner `solve` read under kermor. @see Cluster.java:318-319 */
  getNoteBottomPosition(): ClusterPoint | undefined {
    return this.xyNoteBottom;
  }

  /**
   * The group's first note at `position`, as the `EntityImageNoteLink` kermor sizes and draws, else `undefined`.
   * Port-only: the skin param is a parameter. Upstream reads the cluster's own (`Cluster.java:418-419`), the
   * diagram's; `ClusterLayout` holds the svek slice, so `DotStringFactory` passes the diagram's.
   * @see Cluster.java:415-422
   */
  getCucaNote(position: Position, skinParam: LeafImageSkinParam): EntityImageNoteLink | undefined {
    const notes = this.group.getNotes(position);
    if (notes.length === 0) return undefined;
    const note = notes[0]!;
    return new EntityImageNoteLink(note.getDisplay(), note.getColors(), skinParam, skinParam.getCurrentStyleBuilder());
  }

  /** @see Cluster.java:291-293 */
  setNoteTopPosition(pos: ClusterPoint): void {
    this.xyNoteTop = pos;
  }

  /** @see Cluster.java:295-297 */
  setNoteBottomPosition(pos: ClusterPoint): void {
    this.xyNoteBottom = pos;
  }

  /**
   * Moves the frame onto the entry and exit points on its border, as drawing does; for a caller that needs the final
   * frame before anything is drawn.
   * @see Cluster.java:437-440
   */
  fitToEntryExitPoints(stringBounder: StringBounder): void {
    if (this.nodes.some((sh) => sh.getEntityPosition() !== EntityPosition.NORMAL))
      this.manageEntryExitPoint(stringBounder);
  }

  /** The box `FrontierCalculator` suggests, and the title centred on it. @see Cluster.java:442-465 */
  manageEntryExitPoint(stringBounder: StringBounder): void {
    if (this.box === undefined) throw new NullPointerException('NullPointerException: the cluster is not solved');
    const { box, xyTitle } = manageEntryExitPoint({
      box: this.box,
      nodes: this.nodes,
      children: this.children.map((child) => child.getRectangleArea()),
      rankdir: this.diagram.getSkinParam().getRankdir(),
      titleAndAttributeWidth: this.getTitleAndAttributeWidth(),
      titleAndAttributeHeight: this.getTitleAndAttributeHeight(),
      widthTitle: this.getClusterHeader().title.calculateDimension(stringBounder).getWidth(),
    });
    this.box = box;
    this.xyTitle = xyTitle;
  }

  /** `RectangleArea.build(min, max)`, held as corner and size (module comment). @see Cluster.java:546-548 */
  setPosition(x: number, y: number, width: number, height: number): void {
    this.box = { x, y, width, height };
  }

  /** @see Cluster.java:707-709 */
  getClusterId(): string {
    return `cluster${this.color}`;
  }

  /** @see Cluster.java:715-720 */
  getMinPoint(type: DiagramType): string | undefined {
    return useSwimlanes(type, this.diagram.getSkinParam()) ? `minPoint${this.color}` : undefined;
  }

  /** @see Cluster.java:722-727 */
  getMaxPoint(type: DiagramType): string | undefined {
    return useSwimlanes(type, this.diagram.getSkinParam()) ? `maxPoint${this.color}` : undefined;
  }

  /** @see Cluster.java:729-731 */
  isLabel(): boolean {
    return this.getTitleAndAttributeHeight() > 0 || this.getTitleAndAttributeWidth() > 0;
  }

  /** @see Cluster.java:733-735 */
  getColor(): number {
    return this.color;
  }

  /** @see Cluster.java:737-739 */
  getTitleColor(): number {
    return this.colorTitle;
  }

  /** @see Cluster.java (`getColorNoteTop`) */
  getColorNoteTop(): number {
    return this.colorNoteTop;
  }

  /** @see Cluster.java (`getColorNoteBottom`) */
  getColorNoteBottom(): number {
    return this.colorNoteBottom;
  }

  /** The source line the cluster was opened from. */
  getLocation(): LineLocation | undefined {
    return this.location;
  }
}

/** `XPoint2D#move`. */
function move(p: ClusterPoint, dx: number, dy: number): ClusterPoint {
  return { x: p.x + dx, y: p.y + dy };
}

/** `RectangleArea#move`: both corners move, and the size is their difference. @see RectangleArea.java:60-70 */
function moveArea(box: ClusterRectangleArea, dx: number, dy: number): ClusterRectangleArea {
  const x = box.x + dx;
  const y = box.y + dy;
  return { ...box, x, y, width: box.x + box.width + dx - x, height: box.y + box.height + dy - y };
}
