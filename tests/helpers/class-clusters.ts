/**
 * The clusters of a solved class layout, read off the core passes that draw them (`Cluster#drawU`): class keeps no
 * cluster geometry of its own since #302.
 */
import { clusterBox, drawnClusters } from '../../src/core/svek/solved-svek-pass.js';
import type { ClassGeometry } from '../../src/diagrams/class/layout.js';

/** One drawn cluster: its group's qualified name and uid, and the box graphviz gave it. */
export interface ClassClusterBox {
  readonly id: string;
  readonly uid: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Every drawn cluster of every page, in `Bibliotekon#allCluster` order. */
export function classClusters(geo: ClassGeometry): ClassClusterBox[] {
  return (geo.passes ?? []).flatMap((pass) =>
    pass === undefined
      ? []
      : drawnClusters(pass.bibliotekon).map((cluster) => {
          const group = cluster.getGroup();
          return { id: group.getQuark().getQualifiedName(), uid: group.getUid(), ...clusterBox(cluster) };
        }),
  );
}
