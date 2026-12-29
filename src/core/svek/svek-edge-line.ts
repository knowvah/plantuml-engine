/**
 * The construction half of upstream `SvekEdge`: what the constructor builds (the two DOT ends, `ltail`/`lhead`, the
 * four colours, the texts), `appendLine`, the dzetas and `solveLine`. `Bibliotekon` keeps these; the drawing half is
 * `SvekEdge.ts` (the shared klimt `SvekEdge#drawU`), built from a solved line by `svek-edge-input.ts#createSvekEdge`.
 * The split is the 500-line hook's (sdc D3): `SvekEdge.ts` does not grow.
 *
 * Port-only: the seam keys the line by `id` (`edge-<n>`, its `Bibliotekon#allLines` index, sdc survey convention 1).
 * `GraphvizVersion` is the modern one (convention 4): `useShieldForQuantifier` is false, so the constructor never
 * calls `ensureMargins` (`SvekEdge.java:232-239`).
 *
 * Mutable by contract, as upstream: `solveLine` stores the solved spline and label positions once.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:219-412, 675-824, 1283-1343
 */
import type { Entity } from '../abel/Entity.js';
import type { EntityPort } from '../abel/EntityPort.js';
import type { Link } from '../abel/Link.js';
import type { LinkType } from '../decoration/LinkType.js';
import { LinkArrow } from '../abel/LinkArrow.js';
import type { DotInputEdge } from '../graph-layout.types.js';
import type { DotLayoutResult } from '../graph-layout-result.types.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { IllegalArgumentException, IllegalStateException } from '../real/AbstractReal.js';
import type { Bibliotekon, BibliotekonLine } from './Bibliotekon.js';
import { CENTER_ID } from './Cluster.js';
import { usePortP } from '../abel/EntityPosition.js';
import type { ClusterLayout } from './cluster-layout.js';
import type { GuideLine } from './GuideLine.js';
import { Kal } from './Kal.js';
import type { DotPath } from '../klimt/shape/DotPath.js';
import { UTranslate, type Point2D } from '../klimt/UTranslate.js';
import type { SvekEdge } from './SvekEdge.js';
import { appendLine, type DotEnd } from './svek-edge-dot-line.js';
import { buildDotPathFromSplinePoints } from './svek-edge-geometry.js';
import { getHorizontalDzeta, getVerticalDzeta } from './svek-edge-dzeta.js';
import { orientedLine, solveLine, type SolvedLine } from './svek-edge-solve.js';
import { buildEdgeTexts, type EdgeTextContext, type EdgeTexts } from './svek-edge-texts.js';

/** DOT's `node:port:compass` separator. @see EntityPort.java:58-63 */
const PORT_SEPARATOR = ':';
/** The control points of one bezier. */
const SINGLE_BEZIER_POINTS = 4;

/**
 * Upstream throws a bare `IllegalArgumentException()`, which crashes the jar (`buildImage` catches only
 * `IllegalStateException`, `GraphvizImageBuilder.java:260`). The message is port-only: the crash page prints it, in
 * the port's `<Exception>: <where>` form.
 * @see SvekEdge.java:219-225
 */
function getCluster2(bibliotekon: Bibliotekon, entityMutable: Entity): ClusterLayout {
  for (const cl of bibliotekon.allCluster()) if (cl.getGroups().includes(entityMutable)) return cl;

  throw new IllegalArgumentException(`IllegalArgumentException: SvekEdge#getCluster2 (${entityMutable.getName()})`);
}

/**
 * One end for the seam, which takes a node id and a port apart: `getFullString` is DOT's `uid:port:compass`, the uid
 * carrying `:h` when the node is shielded (`Bibliotekon.java:124-138`) and the link's own port after it
 * (`Link.java:227-231`). A shielded node with a member port is `uid:h:p<md5>`: graphviz reads `h` as the port and
 * ignores the rest as an unknown compass point (`lib/common/shapes.c:2892-2897`, `poly_port`), so `h` is the port.
 *
 * A `usePortP` end has no port here: the seam writes its `P` from the node's `isPort`
 * (`graph-layout-build-edges.ts`, `svek-dot-emit.ts#edgeRef`).
 * @see EntityPort.java:50-75
 */
function dotEndOf(port: EntityPort, entity: Entity): DotEnd {
  const id = port.getPrefix();
  if (usePortP(entity.getEntityPosition())) return { id };
  const [portName] = port
    .getFullString()
    .slice(id.length + PORT_SEPARATOR.length)
    .split(PORT_SEPARATOR);
  return portName === undefined || portName === '' ? { id } : { id, port: portName };
}

/** @see SvekEdge.java:110 */
export class SvekEdgeLine implements BibliotekonLine, GuideLine {
  readonly id: string;
  readonly link: Link;
  readonly texts: EdgeTexts;
  readonly startUid: string;
  readonly endUid: string;
  /** `startUid.getPrefix()`. @see SvekEdge.java:551-553 */
  readonly startUidPrefix: string;
  /** The two ends as the seam takes them. */
  readonly dotStart: DotEnd;
  readonly dotEnd: DotEnd;
  readonly ltail: ClusterLayout | undefined;
  readonly lhead: ClusterLayout | undefined;
  readonly lineColor: number;
  readonly noteLabelColor: number;
  readonly startTailColor: number;
  readonly endHeadColor: number;
  /** The qualifier boxes of the two ends. @see SvekEdge.java:386-387 */
  readonly kal1: Kal | undefined;
  readonly kal2: Kal | undefined;
  private solved: SolvedLine | undefined;
  /**
   * The spline as graphviz routed it, before the cluster clip and the decorations: a qualifier box hangs on its ends.
   * `moveStartPoint` moves it, so the second pass starts from what the first left. @see SvekEdge.java:145, 709-710
   */
  private dotPathInit: DotPath | undefined;
  /** Port-only: what `moveStartPoint` did to `dotPath`, which the drawing half rebuilds (`SvekEdgeInput.startMoves`). */
  private readonly startMoves: { readonly x: number; readonly y: number }[] = [];
  /** Set while printing a cluster with entry/exit points; `solveLine` fits it first. @see SvekEdge.java:158 */
  private projectionCluster: ClusterLayout | undefined;
  /** @see SvekEdge.java:142 */
  private readonly stringBounder: StringBounder;
  /** @see SvekEdge.java:157 */
  private opale = false;
  /**
   * The type the two extremities are built from, read while the link is still marked opale: an opale link answers
   * `NONE` for both ends (`Link.java:234-236`), and the mark is only cleared after (`SvekEdge.java:821-822`), so a
   * note's one link whose fold is refused is drawn with no arrowhead. @see SvekEdge.java:729
   */
  private extremityType: LinkType | undefined;
  /** The drawing half the label is being drawn by ({@link SvekEdgeLine#setDrawn}). */
  private drawn: Pick<SvekEdge, 'getArrowDirectionInRadianInternal'> | undefined;
  private drawnPath: (() => DotPath) | undefined;
  /** The translation `moveDelta` accumulates; the drawing half is drawn under it. @see SvekEdge.java:1272-1275 */
  private dx = 0;
  private dy = 0;
  private moved = false;
  private readonly bibliotekon: Bibliotekon;

  /** @see SvekEdge.java:227-358 */
  constructor(id: string, link: Link, ctx: EdgeTextContext, bibliotekon: Bibliotekon) {
    this.id = id;
    this.link = link;
    const linkArg = link.getLinkArg();
    this.kal1 = this.kalOf(linkArg.getKal1(), link.getEntity1(), ctx);
    this.kal2 = this.kalOf(linkArg.getKal2(), link.getEntity2(), ctx);

    const port1 = link.getEntityPort1(bibliotekon);
    const port2 = link.getEntityPort2(bibliotekon);
    this.startUid = port1.getFullString();
    this.startUidPrefix = port1.getPrefix();
    this.endUid = port2.getFullString();
    this.dotStart = dotEndOf(port1, link.getEntity1());
    this.dotEnd = dotEndOf(port2, link.getEntity2());
    this.ltail = this.startUid.startsWith(CENTER_ID) ? getCluster2(bibliotekon, link.getEntity1()) : undefined;
    this.lhead = this.endUid.startsWith(CENTER_ID) ? getCluster2(bibliotekon, link.getEntity2()) : undefined;

    const colorSequence = bibliotekon.getColorSequence();
    this.lineColor = colorSequence.getValue();
    this.noteLabelColor = colorSequence.getValue();
    this.startTailColor = colorSequence.getValue();
    this.endHeadColor = colorSequence.getValue();
    this.texts = buildEdgeTexts(link, ctx, this);
    this.stringBounder = ctx.stringBounder;
    this.bibliotekon = bibliotekon;
  }

  /**
   * Smetana's maker builds a `SmetanaEdge`, which has no qualifier box and reserves no margin for one
   * (`CucaDiagramFileMakerSmetana.java:279-288`). @see SvekEdge.java:241-246
   */
  private kalOf(text: string | undefined, entity: Entity, ctx: EdgeTextContext): Kal | undefined {
    return text === undefined || entity.getDiagram().isUseSmetana()
      ? undefined
      : new Kal(this, text, { entity, link: this.link }, ctx);
  }

  /**
   * Port-only: the drawing half, before it draws. It holds the path shortened for its extremities, which upstream's
   * one object reads a magic arrow's direction from.
   */
  setDrawn(drawn: Pick<SvekEdge, 'getArrowDirectionInRadianInternal'>): void {
    this.drawn = drawn;
  }

  /** @see SvekEdge.java:200-206 */
  getArrowDirectionInRadian(): number {
    if (this.drawn === undefined) throw new IllegalStateException('IllegalStateException: the line is not drawn');
    const internal = this.drawn.getArrowDirectionInRadianInternal();
    return this.link.getLinkArrow() === LinkArrow.BACKWARD ? Math.PI + internal : internal;
  }

  /** @see SvekEdge.java:1309-1312 */
  setProjectionCluster(cluster: ClusterLayout): void {
    this.projectionCluster = cluster;
  }

  /** @see SvekEdge.java:409-411 */
  hasNoteLabelText(): boolean {
    return this.texts.labelDim !== undefined;
  }

  /** The `DotInputEdge` of this line. @see SvekEdge.java:417-506 */
  appendLine(xlabel: boolean, stringBounder: StringBounder): DotInputEdge {
    return appendLine(this, xlabel, stringBounder);
  }

  /** @see SvekEdge.java:1190-1210 */
  getHorizontalDzeta(stringBounder: StringBounder): number {
    return getHorizontalDzeta(this, stringBounder);
  }

  /** @see SvekEdge.java:1216-1234 */
  getVerticalDzeta(stringBounder: StringBounder): number {
    return getVerticalDzeta(this, stringBounder);
  }

  /**
   * Reads this line's spline and label positions from the layout. The projection cluster takes its entry/exit box
   * before the path is clipped to `lhead`/`ltail` (`SvekEdge.java:712-722`). A line graphviz lost has no points and
   * stays unsolved, as upstream's `dotPath` stays null (`:679-681`).
   * @see SvekEdge.java:675-824
   */
  solveLine(edge: DotLayoutResult['edges'][number]): void {
    if (edge.points.length === 0) return;

    this.projectionCluster?.manageEntryExitPoint(this.stringBounder);
    const oriented = { ...edge, points: this.orient(edge.points) };
    this.dotPathInit = buildDotPathFromSplinePoints(oriented.points);
    this.solved = solveLine(oriented, this.ltail, this.lhead);
    this.extremityType = this.link.getType();
    if (!this.isOpalisable()) this.setOpale(false);
  }

  /** Two nodes' line from the first to the second, which graphviz sometimes inverts. @see SvekEdge.java:693-707 */
  private orient(points: DotLayoutResult['edges'][number]['points']): DotLayoutResult['edges'][number]['points'] {
    const svekNode1 = this.bibliotekon.getNode(this.link.getEntity1());
    const svekNode2 = this.bibliotekon.getNode(this.link.getEntity2());
    if (svekNode1 === undefined || svekNode2 === undefined) return points;
    return orientedLine(points, svekNode1.getRectangleArea(), svekNode2.getRectangleArea());
  }

  /** `dotPath.getBeziers().size() <= 1`: a spline is `1 + 3n` control points. @see SvekEdge.java:856-858 */
  private isOpalisable(): boolean {
    return this.solved !== undefined && this.solved.points.length <= SINGLE_BEZIER_POINTS;
  }

  /** @see SvekEdge.java:1287-1290 */
  setOpale(opale: boolean): void {
    this.link.setOpale(opale);
    this.opale = opale;
  }

  /** @see SvekEdge.java:1293-1295 */
  isOpale(): boolean {
    return this.opale;
  }

  /** `linkType` of `solveLine`, which the extremities are built from. @see SvekEdge.java:729 */
  getExtremityType(): LinkType {
    if (this.extremityType === undefined)
      throw new IllegalStateException('IllegalStateException: the line is not solved');
    return this.extremityType;
  }

  /** A rebuilt path (the label-node alignment); the read label positions stay. @see SvekEdge.java:1387-1390 */
  replaceDotPath(points: readonly { readonly x: number; readonly y: number }[]): void {
    if (this.solved === undefined) throw new IllegalStateException('IllegalStateException: the line is not solved');
    this.solved = { ...this.solved, points: points.map((p) => ({ x: p.x, y: p.y })) };
    this.dotPathInit = buildDotPathFromSplinePoints(points);
  }

  /** Anchors both boxes on `dotPathInit`, at the start of every drawing pass. @see SvekEdge.java:1100-1109 */
  computeKal(): void {
    if (this.kal1 === undefined && this.kal2 === undefined) return;
    if (this.dotPathInit === undefined)
      throw new IllegalStateException('IllegalStateException: the line is not solved');
    const start = this.dotPathInit.getStartPoint();
    const end = this.dotPathInit.getEndPoint();
    const delta = new UTranslate(this.dx, this.dy);
    this.kal1?.setTranslate(new UTranslate(start.x, start.y).compose(delta));
    this.kal2?.setTranslate(new UTranslate(end.x, end.y).compose(delta));
  }

  /** @see SvekEdge.java:1377-1380 (`moveEndPoint`, `:1382-1385`, has no caller upstream) */
  moveStartPoint(dx: number, dy: number): void {
    this.startMoves.push({ x: dx, y: dy });
    this.dotPathInit?.moveStartPoint(dx, dy);
  }

  /** Port-only: what `moveStartPoint` has moved so far, to be put back before the pass is drawn again
   *  (`svek-draw-state.ts`). */
  keepStart(): () => void {
    const moves = this.startMoves.length;
    const dotPath = this.dotPathInit?.copy();
    return () => {
      this.startMoves.length = moves;
      this.dotPathInit = dotPath?.copy();
    };
  }

  /** The live list {@link moveStartPoint} grows. */
  getStartMoves(): readonly { readonly x: number; readonly y: number }[] {
    return this.startMoves;
  }

  /** @see SvekEdge.java:1272-1275 */
  moveDelta(deltaX: number, deltaY: number): void {
    this.dx += deltaX;
    this.dy += deltaY;
    this.moved = true;
  }

  /** Port-only: whether {@link moveDelta} ran, after which the drawing stands in the jar's frame. */
  isMoved(): boolean {
    return this.moved;
  }

  /** The accumulated `moveDelta`. */
  getDelta(): { readonly x: number; readonly y: number } {
    return { x: this.dx, y: this.dy };
  }

  /** The solved path moved by the accumulated `moveDelta`. @see SvekEdge.java:1277-1281 */
  getDotPath(): DotPath {
    if (this.solved === undefined) throw new IllegalStateException('IllegalStateException: the line is not solved');
    const result = buildDotPathFromSplinePoints(this.solved.points);
    result.moveDelta(this.dx, this.dy);
    return result;
  }

  /** Port-only: how the drawing half answers `dotPath`, which its decorations shorten (`edgeInputsOf`). */
  setDrawnPath(drawnPath: () => DotPath): void {
    this.drawnPath = drawnPath;
  }

  /** @see SvekEdge.java:1345-1355 */
  getStartContactPoint(): Point2D | undefined {
    return this.contactPoint((dotPath) => dotPath.getStartPoint());
  }

  /** @see SvekEdge.java:1357-1366 */
  getEndContactPoint(): Point2D | undefined {
    return this.contactPoint((dotPath) => dotPath.getEndPoint());
  }

  private contactPoint(endOf: (dotPath: DotPath) => Point2D): Point2D | undefined {
    if (this.drawnPath === undefined) return undefined;
    const end = endOf(this.drawnPath());
    return { x: end.x + this.dx, y: end.y + this.dy };
  }

  /** What `solveLine` read; `undefined` before. */
  getSolved(): SolvedLine | undefined {
    return this.solved;
  }

  /** @see SvekEdge.java:1283-1285 */
  getLength(): number {
    return this.link.getLength();
  }

  /** @see SvekEdge.java:1301-1303 */
  isLinkFromOrTo(group: Entity): boolean {
    return this.link.getEntity1() === group || this.link.getEntity2() === group;
  }

  /** @see SvekEdge.java:1318-1320 */
  sameConnections(other: BibliotekonLine): boolean {
    return other instanceof SvekEdgeLine && this.link.sameConnections(other.link);
  }

  /** @see SvekEdge.java:1341-1343 */
  isLink(link: Link): boolean {
    return this.link === link;
  }

  /** The link this line draws. */
  getLink(): Link {
    return this.link;
  }
}
