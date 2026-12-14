/** A svek pass's graph names its nodes by entity uid; tests read it by the entities' own names. */
import type { DotInputGraph } from '../../src/core/graph-layout.js';

/** `g` with every DOT id `names` knows (a node's uid, a group's special point) replaced by the name it maps to. */
export function graphRenamed(g: DotInputGraph, names: ReadonlyMap<string, string>): DotInputGraph {
  const id = (x: string): string => names.get(x) ?? x;
  return {
    ...g,
    nodes: g.nodes.map((n) => ({ ...n, id: id(n.id) })),
    edges: g.edges.map((e) => ({ ...e, from: id(e.from), to: id(e.to) })),
    ...(g.clusters === undefined
      ? {}
      : {
          clusters: g.clusters.map((c) => ({
            ...c,
            nodeIds: c.nodeIds.map(id),
            ...(c.portRanks === undefined
              ? {}
              : { portRanks: c.portRanks.map((r) => ({ ...r, nodeIds: r.nodeIds.map(id) })) }),
          })),
        }),
  };
}
