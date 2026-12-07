/**
 * `ClusterDotString#printInternal`, as the seam takes it: one `DotInputCluster` per opened cluster (in
 * `Bibliotekon#allCluster` order, parented by `getParentCluster`), the nodes printed into it, its title table, its
 * wrappers, and the special point of a group some line names. The seam's emitter writes the `subgraph` text and the
 * swimlane `minPoint`/`maxPoint` scaffolding (`manageMinMaxCluster`) from these fields.
 *
 * Port-only, by the seam (sdc survey convention 1): a cluster's id is `cluster<n>`, `n` its 1-based
 * `allCluster` position, not upstream's colour (`Cluster#getClusterId`). A cluster holding a non-`NORMAL` entity
 * position (ports, entry/exit points) takes `printRanks`/`empty()`, which no legacy activity group has: it throws
 * `unported:`. `labeljust` (`packageTitleAlignment`) is not carried; the emitter writes none.
 *
 * Moved from `activity-legacy-dot.ts#dotClusterOf`/`finishClusters` and `activity-legacy-dot-ends.ts` (sdc T6).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDotString.java:73-200, 299-323
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDotStringKermor.java:69-196
 */
import type { Entity } from '../abel/Entity.js';
import { EntityPosition } from '../abel/EntityPosition.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import type { DotInputCluster } from '../graph-layout-cluster.types.js';
import type { DotInputNode } from '../graph-layout.types.js';
import type { Bibliotekon } from './Bibliotekon.js';
import { getSpecialPointId } from './Cluster.js';
import type { ClusterLayout } from './cluster-layout.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import { UnportedError } from './UnportedError.js';

/** `SvekEdge#appendTable`'s `-5` on the title height. @see ClusterDotString.java:123-125 */
const TITLE_TABLE_HEIGHT_REDUCTION = 5;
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

/** `entityPositionsExceptNormal().size() > 0`. @see ClusterDotString.java:98-101, 289-297 */
function requireNormalPositions(cluster: ClusterLayout): void {
  for (const node of cluster.getNodes())
    if (node.getEntityPosition() !== EntityPosition.NORMAL)
      throw new UnportedError('ClusterDotString#printRanks for a cluster with ports', 'ClusterDotString.java:131-137');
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

/**
 * One cluster's `DotInputCluster` and, when a line names its group, the special point declared in it.
 * `protection0`/`protection1` (`p0`/`p1`) are off under swimlanes, which add the lane's rank scaffolding instead.
 * @see ClusterDotString.java:89-170
 */
function printInternal(
  bibliotekon: Bibliotekon,
  cluster: ClusterLayout,
  diagramType: DiagramType,
  kermor: boolean,
  specialPoints: DotInputNode[],
): DotInputCluster {
  requireNormalPositions(cluster);
  const parent = cluster.getParentCluster();
  const dot: DotInputCluster = {
    id: clusterIdOf(bibliotekon, cluster),
    nodeIds: cluster.getNodes().map((node) => node.getUid()),
    ...(parent === undefined || parent.getParentCluster() === undefined
      ? {}
      : { parentId: clusterIdOf(bibliotekon, parent) }),
    ...titleFields(cluster),
  };
  const swimlane = cluster.getMinPoint(diagramType) !== undefined;
  if (swimlane) dot.swimlane = true;

  // `thereALinkFromOrToGroup1`: true for every graphviz version (`useProtectionWhenThereALinkFromOrToGroup`).
  // Kermor's printer never computes it (ClusterDotStringKermor.java:69-165).
  const linked = !kermor && isThereALinkFromOrToGroup(bibliotekon.allLines(), cluster.getGroup());
  // Levels of protection wrapper: "p0"/"p1" always off a swimlane (protection0/1, ClusterDotString.java:105-115,
  // 154-155), plus "a"/"i" when linked (thereALinkFromOrToGroup1, :96-97, 151-152); graph-layout-cluster.types.ts.
  if (!swimlane) dot.innerMarginLevels = linked ? 2 : 1;
  if (linked) {
    const point = getSpecialPointId(cluster.getGroup());
    dot.unwrappedNodeId = point;
    dot.nodeIds.push(point);
    specialPoints.push(specialPointNode(point));
  }
  return dot;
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
): { clusters: DotInputCluster[]; specialPoints: DotInputNode[] } {
  const specialPoints: DotInputNode[] = [];
  const clusters = bibliotekon
    .allCluster()
    .map((cl) => printInternal(bibliotekon, cl, diagramType, kermor, specialPoints));
  if (kermor) specialPoints.push(...implicitSpecialPoints(bibliotekon.allLines()));
  return { clusters, specialPoints };
}
