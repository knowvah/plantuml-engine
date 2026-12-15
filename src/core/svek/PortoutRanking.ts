/**
 * Ranking of the portouts of a cluster, shared by both cluster printers (upstream issues #2457, #1602, #2032).
 *
 * `{rank=sink}` is a version-dependent post-pass in graphviz: it can silently violate outgoing `minlen` edges. So a
 * cluster that really holds portouts over content gets a plain `{rank=same}` plus an invisible edge from every content
 * leaf of its subtree to every portout, and no link to the title anchor. Content covers the plain leaves of the
 * cluster and every leaf below it: a nested cluster of ports only still occupies the container. Without content, or
 * without any portout, the caller keeps its `{rank=sink}` group.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/PortoutRanking.java:40-147
 */
import type { DotInputPortRank } from '../graph-layout-cluster.types.js';

/** One output of a cluster, as the ranking reads it. */
export interface PortoutCandidate {
  readonly id: string;
  /** `getEntityPosition() == EntityPosition.PORTOUT`. */
  readonly portout: boolean;
}

/** A cluster of the subtree: its leaves and its child clusters. */
export interface PortoutContentCluster {
  /** `getNodes()`, each with whether its position is `NORMAL`. */
  readonly nodes: readonly { readonly id: string; readonly normal: boolean }[];
  readonly children: readonly PortoutContentCluster[];
}

/**
 * The own-level ports are the objects being placed, not content, so only the plain leaves of this cluster count here;
 * below it every leaf counts, whatever its position.
 * @see PortoutRanking.java:133-145
 */
function collectContentNodes(cluster: PortoutContentCluster, ownLevel: boolean): string[] {
  return [
    ...cluster.nodes.filter((node) => !ownLevel || node.normal).map((node) => node.id),
    ...cluster.children.flatMap((child) => collectContentNodes(child, false)),
  ];
}

/** The outputs' rank group, or `undefined` when the caller's `{rank=sink}` group stays. @see PortoutRanking.java:79-123 */
export function portoutRanking(
  outputs: readonly PortoutCandidate[],
  cluster: PortoutContentCluster,
): DotInputPortRank | undefined {
  const portoutIds = outputs.filter((output) => output.portout).map((output) => output.id);
  if (portoutIds.length === 0) return undefined;

  const contentIds = collectContentNodes(cluster, true);
  if (contentIds.length === 0) return undefined;

  return { rank: 'same', nodeIds: outputs.map((output) => output.id), below: { contentIds, portoutIds } };
}
