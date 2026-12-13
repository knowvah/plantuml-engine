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
import type { DotPath } from '../klimt/shape/DotPath.js';
import type { SvekEdge } from './SvekEdge.js';
import { appendLine, type DotEnd } from './svek-edge-dot-line.js';
import { buildDotPathFromSplinePoints } from './svek-edge-geometry.js';
import { getHorizontalDzeta, getVerticalDzeta } from './svek-edge-dzeta.js';
import { solveLine, type SolvedLine } from './svek-edge-solve.js';
import { buildEdgeTexts, type EdgeTextContext, type EdgeTexts } from './svek-edge-texts.js';
import { UnportedError } from './UnportedError.js';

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
  private solved: SolvedLine | undefined;
  /** Set while printing a cluster with entry/exit points; `solveLine` fits it first. @see SvekEdge.java:158 */
  private projectionCluster: ClusterLayout | undefined;
  /** @see SvekEdge.java:142 */
  private readonly stringBounder: StringBounder;
  /** @see SvekEdge.java:157 */
  private opale = false;
  /** The drawing half the label is being drawn by ({@link SvekEdgeLine#setDrawn}). */
  private drawn: Pick<SvekEdge, 'getArrowDirectionInRadianInternal'> | undefined;
  /** The translation `moveDelta` accumulates; the drawing half is drawn under it. @see SvekEdge.java:1272-1275 */
  private dx = 0;
  private dy = 0;

  /** @see SvekEdge.java:227-358 */
  constructor(id: string, link: Link, ctx: EdgeTextContext, bibliotekon: Bibliotekon) {
    const linkArg = link.getLinkArg();
    if (linkArg.getKal1() !== undefined || linkArg.getKal2() !== undefined)
      throw new UnportedError('Kal', 'SvekEdge.java:241-245');

    this.id = id;
    this.link = link;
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
   * before the path is clipped to `lhead`/`ltail` (`SvekEdge.java:712-722`).
   * @see SvekEdge.java:675-824
   */
  solveLine(edge: DotLayoutResult['edges'][number]): void {
    this.projectionCluster?.manageEntryExitPoint(this.stringBounder);
    this.solved = solveLine(edge, this.ltail, this.lhead);
    if (!this.isOpalisable()) this.setOpale(false);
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

  /** A rebuilt path (the label-node alignment); the read label positions stay. @see SvekEdge.java:1387-1390 */
  replaceDotPath(points: readonly { readonly x: number; readonly y: number }[]): void {
    if (this.solved === undefined) throw new IllegalStateException('IllegalStateException: the line is not solved');
    this.solved = { ...this.solved, points: points.map((p) => ({ x: p.x, y: p.y })) };
  }

  /** @see SvekEdge.java:1272-1275 */
  moveDelta(deltaX: number, deltaY: number): void {
    this.dx += deltaX;
    this.dy += deltaY;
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
