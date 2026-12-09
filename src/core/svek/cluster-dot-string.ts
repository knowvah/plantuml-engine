/**
 * `ClusterDotString#printInternal`, as the seam takes it: one `DotInputCluster` per opened cluster (in
 * `Bibliotekon#allCluster` order, parented by `getParentCluster`), the nodes printed into it, its title table, its
 * wrappers, and the special point of a group some line names. The seam's emitter writes the `subgraph` text and the
 * swimlane `minPoint`/`maxPoint` scaffolding (`manageMinMaxCluster`) from these fields.
 *
 * Port-only, by the seam (sdc survey convention 1): a cluster's id is `cluster<n>`, `n` its 1-based
 * `allCluster` position, not upstream's colour (`Cluster#getClusterId`). A cluster holding entry/exit points
 * (a non-`NORMAL` entity position) takes `printRanks` and the `ee` subgraph (`portRanks`, `portRanksLabelOnEe`); one
 * holding a port (`PORTIN`/`PORTOUT`, `hasPort`) throws `unported:` until description reaches it (#335).
 * `labeljust` (`packageTitleAlignment`) is not carried; the emitter writes none.
 *
 * Moved from `activity-legacy-dot.ts#dotClusterOf`/`finishClusters` and `activity-legacy-dot-ends.ts` (sdc T6).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDotString.java:73-200, 299-323
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDotStringKermor.java:69-196
 */
import type { Entity } from '../abel/Entity.js';
import { EntityPosition, getInputs, getOutputs, isPort } from '../abel/EntityPosition.js';
import { Position } from '../abel/Position.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import type { DotInputCluster } from '../graph-layout-cluster.types.js';
import type { DotInputNode } from '../graph-layout.types.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { Bibliotekon } from './Bibliotekon.js';
import { getSpecialPointId } from './Cluster.js';
import type { ClusterLayout } from './cluster-layout.js';
import type { LeafImageSkinParam } from './image/AbstractEntityImage.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import { UnportedError } from './UnportedError.js';

/** `SvekEdge#appendTable`'s `-5` on the title height. @see ClusterDotString.java:123-125 */
const TITLE_TABLE_HEIGHT_REDUCTION = 5;
/** `Cluster.RANK_SOURCE`/`RANK_SINK`. @see Cluster.java:115-116 */
const RANK_SOURCE = 'source' as const;
const RANK_SINK = 'sink' as const;
/** `width=.01` (inches) of the special point, in DOT points. @see ClusterDotString.java:149 */
const SPECIAL_POINT_SIZE = 0.01 * 72;

/** The seam id of an opened cluster: `cluster` + its 1-based `allCluster` position (module comment). */
export function clusterIdOf(bibliotekon: Bibliotekon, cluster: ClusterLayout): string {
  return `cluster${bibliotekon.allCluster().indexOf(cluster) + 1}`;
}

/** @see ClusterDotString.java:317-323 */
function isThereALinkFromOrToGroup(lines: readonly SvekEdgeLine[], group: Entity): boolean {
  return lines.some((line) => line.isLinkFromOrTo(group));
}

/** `<id> [shape=point,width=.01,label=""]`, declared in the base cluster. @see ClusterDotString.java:148-149 */
function specialPointNode(id: string): DotInputNode {
  return { id, width: SPECIAL_POINT_SIZE, height: SPECIAL_POINT_SIZE, shape: 'point' };
}

/** @see ClusterDotString.java:289-297 */
function entityPositionsExceptNormal(cluster: ClusterLayout): Set<EntityPosition> {
  const result = new Set<EntityPosition>();
  for (const sh of cluster.getNodes())
    if (sh.getEntityPosition() !== EntityPosition.NORMAL) result.add(sh.getEntityPosition());
  return result;
}

/** The uids of the nodes at one of `positions`, in node order. @see ClusterDotString.java:289-297 (`withPosition`) */
function withPosition(cluster: ClusterLayout, positions: ReadonlySet<EntityPosition>): string[] {
  return cluster
    .getNodes()
    .filter((sh) => positions.has(sh.getEntityPosition()))
    .map((sh) => sh.getUid());
}

/**
 * `printCluster2`'s `added`: the last NORMAL node not moved to the top by an inverted line, or none.
 * @see Cluster.java:231-252, 588-603
 */
function hasAddedNode(cluster: ClusterLayout, lines: readonly SvekEdgeLine[]): boolean {
  const tops = new Set(lines.filter((l) => l.getLink().isInverted()).map((l) => l.startUidPrefix));
  return cluster.getNodes().some((sh) => sh.getEntityPosition() === EntityPosition.NORMAL && !tops.has(sh.getUid()));
}

/** The title table: `appendTable(width, height - 5)`. @see ClusterDotString.java:117-127 */
function titleFields(cluster: ClusterLayout): Partial<DotInputCluster> {
  if (!cluster.isLabel()) return {};
  const width = cluster.getTitleAndAttributeWidth();
  const height = cluster.getTitleAndAttributeHeight() - TITLE_TABLE_HEIGHT_REDUCTION;
  return {
    label: cluster.getGroup().getDisplay().toString(),
    labelWidth: width,
    labelHeight: height,
    titleTableWidth: width,
    titleTableHeight: height,
  };
}

/** What sizes a kermor note table: `getCucaNote`'s skin param and the pass's string bounder. */
export interface ClusterNoteContext {
  readonly skinParam: LeafImageSkinParam;
  readonly stringBounder: StringBounder;
}

/** One `printClusters` call's inputs, shared by every cluster it prints; `specialPoints` collects. */
interface PrintContext {
  readonly bibliotekon: Bibliotekon;
  readonly diagramType: DiagramType;
  readonly kermor: boolean;
  readonly notes: ClusterNoteContext;
  readonly specialPoints: DotInputNode[];
}

/** A kermor note's table size: `appendTable((int) dim.getWidth(), (int) dim.getHeight(), ...)`. */
function noteTableOf(
  cluster: ClusterLayout,
  position: Position,
  notes: ClusterNoteContext,
): { width: number; height: number } | undefined {
  const dim = cluster.getCucaNote(position, notes.skinParam)?.calculateDimension(notes.stringBounder);
  return dim === undefined ? undefined : { width: Math.trunc(dim.getWidth()), height: Math.trunc(dim.getHeight()) };
}

/**
 * The `alpha` (TOP) and `beta` (BOTTOM) note tables; the seam emits `alpha` when either is set (`useAlphaAndBeta`).
 * Port-only, by the seam: the tables carry no `getColorNoteTop`/`getColorNoteBottom` colour; the result names their
 * boxes by `kermorNoteClusterId`.
 * @see ClusterDotStringKermor.java:81-115, 167-174
 */
function setKermorNotes(dot: DotInputCluster, cluster: ClusterLayout, notes: ClusterNoteContext): void {
  const top = noteTableOf(cluster, Position.TOP, notes);
  const bottom = noteTableOf(cluster, Position.BOTTOM, notes);
  if (top === undefined && bottom === undefined) return;
  dot.kermorNotes = { ...(top === undefined ? {} : { top }), ...(bottom === undefined ? {} : { bottom }) };
}

/**
 * One cluster's `DotInputCluster` and, when a line names its group, the special point declared in it.
 * `protection0`/`protection1` (`p0`/`p1`) are off under swimlanes, which add the lane's rank scaffolding instead.
 * @see ClusterDotString.java:89-170
 */
function printInternal(ctx: PrintContext, cluster: ClusterLayout): DotInputCluster {
  const { bibliotekon, diagramType, kermor } = ctx;
  const parent = cluster.getParentCluster();
  const dot: DotInputCluster = {
    id: clusterIdOf(bibliotekon, cluster),
    nodeIds: cluster.getNodes().map((node) => node.getUid()),
    ...(parent === undefined || parent.getParentCluster() === undefined
      ? {}
      : { parentId: clusterIdOf(bibliotekon, parent) }),
    ...titleFields(cluster),
  };
  if (kermor) setKermorNotes(dot, cluster, ctx.notes);
  const swimlane = cluster.getMinPoint(diagramType) !== undefined;
  if (swimlane) dot.swimlane = true;

  // `thereALinkFromOrToGroup1`: true for every graphviz version (`useProtectionWhenThereALinkFromOrToGroup`).
  // Kermor's printer never computes it (ClusterDotStringKermor.java:69-165).
  const linked = !kermor && isThereALinkFromOrToGroup(bibliotekon.allLines(), cluster.getGroup());
  const positions = entityPositionsExceptNormal(cluster);
  if (positions.size > 0) printEntryExit(ctx, cluster, dot, linked, positions);
  else printProtected(ctx, cluster, dot, linked, swimlane);
  return dot;
}

/**
 * A cluster with no entry/exit point. Levels of protection wrapper: "p0"/"p1" always off a swimlane
 * (protection0/1, ClusterDotString.java:105-115, 154-155), plus "a"/"i" when linked (thereALinkFromOrToGroup1,
 * :96-97, 151-152); graph-layout-cluster.types.ts. The special point sits outside "i" (:148-149).
 */
function printProtected(
  ctx: PrintContext,
  cluster: ClusterLayout,
  dot: DotInputCluster,
  linked: boolean,
  swimlane: boolean,
): void {
  if (!swimlane) dot.innerMarginLevels = linked ? 2 : 1;
  if (!linked) return;
  const point = getSpecialPointId(cluster.getGroup());
  dot.unwrappedNodeId = point;
  dot.nodeIds.push(point);
  ctx.specialPoints.push(specialPointNode(point));
}

/** The inputs ranked `source`, the outputs `sink`, each only when present. @see ClusterDotString.java:130-140 */
function portRanksOf(cluster: ClusterLayout): NonNullable<DotInputCluster['portRanks']> {
  const inputs = withPosition(cluster, getInputs());
  const outputs = withPosition(cluster, getOutputs());
  return [
    ...(inputs.length > 0 ? [{ rank: RANK_SOURCE, nodeIds: inputs }] : []),
    ...(outputs.length > 0 ? [{ rank: RANK_SINK, nodeIds: outputs }] : []),
  ];
}

/**
 * A cluster with entry/exit points: the lines linked to the group project onto it, protection0/1 are off, the
 * inputs rank `source` and the outputs `sink`, the title moves onto `ee`, "a"/"i" wrap when linked, and the special
 * point is declared when linked or as `empty()` when no NORMAL node was printed.
 * @see ClusterDotString.java:98-112, 130-140, 148-152, 172-180
 */
function printEntryExit(
  ctx: PrintContext,
  cluster: ClusterLayout,
  dot: DotInputCluster,
  linked: boolean,
  positions: ReadonlySet<EntityPosition>,
): void {
  if ([...positions].some(isPort))
    throw new UnportedError(
      'ClusterDotString#printRanks for a cluster with ports (#335)',
      'ClusterDotString.java:136-137',
    );
  const group = cluster.getGroup();
  const lines = ctx.bibliotekon.allLines();
  for (const line of lines) if (line.isLinkFromOrTo(group)) line.setProjectionCluster(cluster);

  dot.portRanks = portRanksOf(cluster);
  const point = getSpecialPointId(group);
  dot.portAnchorId = point;
  dot.portRanksLabelOnEe = true;
  if (linked) dot.borderPointAncestorWrap = true;
  if (linked || !hasAddedNode(cluster, lines)) {
    dot.nodeIds.push(point);
    ctx.specialPoints.push(specialPointNode(point));
  }
}

/**
 * Under kermor, the special points the lines name with no declaration: graphviz's implicit default nodes, in line
 * order (`ClusterDotStringKermor#printInternal` never declares one, its `empty()` is called nowhere).
 * @see ClusterDotStringKermor.java:69-165, 190-196
 */
function implicitSpecialPoints(lines: readonly SvekEdgeLine[]): DotInputNode[] {
  const ids = new Set(
    lines.flatMap((line) => [
      ...(line.ltail === undefined ? [] : [line.startUid]),
      ...(line.lhead === undefined ? [] : [line.endUid]),
    ]),
  );
  return [...ids].map((id) => ({ id, width: 0, height: 0, implicit: true as const }));
}

/** Every opened cluster's `DotInputCluster`, and the special points to declare. */
export function printClusters(
  bibliotekon: Bibliotekon,
  diagramType: DiagramType,
  kermor: boolean,
  notes: ClusterNoteContext,
): { clusters: DotInputCluster[]; specialPoints: DotInputNode[] } {
  const specialPoints: DotInputNode[] = [];
  const ctx: PrintContext = { bibliotekon, diagramType, kermor, notes, specialPoints };
  const clusters = bibliotekon.allCluster().map((cl) => printInternal(ctx, cl));
  if (kermor) specialPoints.push(...implicitSpecialPoints(bibliotekon.allLines()));
  return { clusters, specialPoints };
}
