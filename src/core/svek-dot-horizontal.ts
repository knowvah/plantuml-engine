/**
 * The order in which one cluster declares its content so that a horizontal link (a single dash, `minlen=0`) keeps its
 * tail on the left of its head (upstream issue #1825).
 *
 * graphviz keeps the tail of a flat edge before its head only when both ends belong to the same cluster. When one end
 * sits in a sub-cluster, the plain nodes and the sub-clusters land in an order of graphviz's own. So the plain ends of
 * such links are wrapped in an anonymous cluster, `subgraph <clusterId>h<k> {label="";`, and the items of the level are
 * declared tail first. When no horizontal link reaches a sub-cluster, nothing changes.
 *
 * The result is extra `isTogether` entries (a bare subgraph that takes no colour and is never drawn) and a new sibling
 * order, so the emitter, the node-creation order and the layout builder all read the one structure
 * (`svek-dot-together.ts` has the same shape).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/HorizontalLinkOrder.java:55-215
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:550-564, 588-649
 */
import type { DotInputCluster, DotInputGraph } from './graph-layout.types.js';
import { togetherClusters } from './svek-dot-together.js';
import { normalPositionOf } from './svek-dot-top.js';

/** An item of one level: a plain node, or the child cluster whose subtree holds a uid. */
type Item = { readonly kind: 'node'; readonly id: string } | { readonly kind: 'cluster'; readonly id: string };
type Pair = readonly [tail: Item, head: Item];

/** What every cluster's order reads of the graph. */
interface Level {
  readonly items: readonly Item[];
  /** Every uid of the level, mapped to the item that declares it. */
  readonly itemOf: ReadonlyMap<string, Item>;
}

interface GraphIndex {
  readonly childrenOf: ReadonlyMap<string | undefined, readonly DotInputCluster[]>;
  readonly togetherOf: ReadonlyMap<string, string | undefined>;
  readonly isNormal: (id: string) => boolean;
  /** The special points, which are no `SvekNode` and so no member of `Cluster#getNodes`. */
  readonly anchors: ReadonlySet<string>;
}

function indexOf(input: DotInputGraph, clusters: readonly DotInputCluster[]): GraphIndex {
  const childrenOf = new Map<string | undefined, DotInputCluster[]>();
  const anchors = new Set<string>();
  for (const c of clusters) {
    childrenOf.set(c.parentId, [...(childrenOf.get(c.parentId) ?? []), c]);
    for (const id of [c.unwrappedNodeId, c.portAnchorId]) if (id !== undefined) anchors.add(id);
  }
  return {
    childrenOf,
    anchors,
    togetherOf: new Map(input.nodes.map((n) => [n.id, n.together] as const)),
    isNormal: normalPositionOf(input),
  };
}

/** @see HorizontalLinkOrder.java:153-159 */
function collectUids(cluster: DotInputCluster, item: Item, index: GraphIndex, itemOf: Map<string, Item>): void {
  for (const id of cluster.nodeIds) if (!index.anchors.has(id)) itemOf.set(id, item);
  for (const child of index.childrenOf.get(cluster.id) ?? []) collectUids(child, item, index, itemOf);
}

/** Items that belong to a together group are left alone: the group already orders them. */
function levelOf(cluster: DotInputCluster, index: GraphIndex): Level {
  const itemOf = new Map<string, Item>();
  const items: Item[] = [];
  for (const id of cluster.nodeIds) {
    if (!index.isNormal(id) || index.togetherOf.get(id) !== undefined || itemOf.has(id)) continue;
    const item: Item = { kind: 'node', id };
    itemOf.set(id, item);
    items.push(item);
  }
  for (const child of index.childrenOf.get(cluster.id) ?? []) {
    if (child.together !== undefined) continue;
    const item: Item = { kind: 'cluster', id: child.id };
    collectUids(child, item, index, itemOf);
    items.push(item);
  }
  return { items, itemOf };
}

/** The links of length 1 that join two items of the level. `minLen === 0` is `getLength() == 1`. */
function pairsOf(input: DotInputGraph, itemOf: ReadonlyMap<string, Item>): Pair[] {
  const pairs: Pair[] = [];
  for (const edge of input.edges) {
    if (edge.attributes?.minLen !== 0) continue;
    const tail = itemOf.get(edge.from);
    const head = itemOf.get(edge.to);
    if (tail !== undefined && head !== undefined && tail !== head) pairs.push([tail, head]);
  }
  return pairs;
}

/**
 * Only a link that reaches a sub-cluster needs help. A plain node joined to a wrapped one by a horizontal link is
 * wrapped as well, otherwise their own flat edge would become an inter-cluster one and lose its order too.
 */
function involvedItems(pairs: readonly Pair[]): Set<Item> {
  const involved = new Set<Item>();
  for (const pair of pairs)
    if (pair.some((item) => item.kind === 'cluster')) for (const item of pair) involved.add(item);

  let changed = involved.size > 0;
  while (changed) {
    changed = false;
    for (const pair of pairs) {
      if (involved.has(pair[0]) === involved.has(pair[1])) continue;
      for (const item of pair) involved.add(item);
      changed = true;
    }
  }
  return involved;
}

/**
 * A stable topological sort: an item comes out as soon as every tail it is the head of has come out, otherwise the
 * declaration order is kept. A cycle of horizontal links cannot be satisfied, so it falls back to that order.
 * @see HorizontalLinkOrder.java:161-189
 */
function sort(start: readonly Item[], pairs: readonly Pair[]): Item[] {
  const pending = [...start];
  const result: Item[] = [];
  const hasPendingTail = (item: Item): boolean => pairs.some(([tail, head]) => head === item && pending.includes(tail));
  while (pending.length > 0) {
    const next = pending.find((candidate) => !hasPendingTail(candidate)) ?? pending[0]!;
    pending.splice(pending.indexOf(next), 1);
    result.push(next);
  }
  return result;
}

/** The wrapped nodes and the child clusters in declaration order; empty when the level needs no help. */
function horizontalLinkOrder(input: DotInputGraph, cluster: DotInputCluster, index: GraphIndex): Item[] {
  const { items, itemOf } = levelOf(cluster, index);
  const pairs = pairsOf(input, itemOf);
  const involved = involvedItems(pairs);
  if (involved.size === 0) return [];
  // Every node precedes every cluster in `items`, as upstream's two loops over it give.
  return sort(
    items.filter((item) => item.kind === 'cluster' || involved.has(item)),
    pairs,
  );
}

/** `sequence` as subgraphs: a cluster is itself, a node gets its own. @see Cluster.java#printInHorizontalLinkOrder */
function orderedSubgraphs(
  cluster: DotInputCluster,
  sequence: readonly Item[],
  moving: ReadonlyMap<string, DotInputCluster>,
): DotInputCluster[] {
  const result: DotInputCluster[] = [];
  let counter = 0;
  for (const item of sequence) {
    if (item.kind === 'cluster') {
      result.push(moving.get(item.id)!);
    } else {
      result.push({ id: `${cluster.id}h${counter}`, nodeIds: [item.id], isTogether: true, parentId: cluster.id });
      counter++;
    }
  }
  return result;
}

/** `clusters` with one level's wrapped nodes moved into their own subgraph and its siblings in `sequence` order. */
function applyOrder(
  clusters: DotInputCluster[],
  cluster: DotInputCluster,
  sequence: readonly Item[],
): DotInputCluster[] {
  const wrapped = new Set(sequence.filter((item) => item.kind === 'node').map((item) => item.id));
  const moving = new Map(
    clusters.filter((c) => sequence.some((i) => i.kind === 'cluster' && i.id === c.id)).map((c) => [c.id, c]),
  );
  const ordered = orderedSubgraphs(cluster, sequence, moving);
  const at = clusters.findIndex((c) => moving.has(c.id));
  const printed = [...clusters.slice(0, at), ...ordered, ...clusters.slice(at).filter((c) => !moving.has(c.id))];
  if (wrapped.size === 0) return printed;
  return printed.map((c) =>
    c.id === cluster.id
      ? { ...c, nodeIds: c.nodeIds.filter((id) => !wrapped.has(id)), hasMovedNodes: true as const }
      : c,
  );
}

/**
 * `input.clusters` as `Cluster#printCluster1`/`printCluster2` print them: the together subgraphs, then each level's
 * horizontal links in order. This applies inside a cluster and in top-to-bottom mode only: at the root the edges are
 * declared before any node, so the edge order decides. Kermor's printer does neither.
 */
export function printedClusters(input: DotInputGraph): DotInputCluster[] {
  let printed = togetherClusters(input);
  if (input.kermor === true || (input.rankDir ?? 'TB') !== 'TB') return printed;

  const clusters = input.clusters ?? [];
  const index = indexOf(input, clusters);
  for (const cluster of clusters) {
    const sequence = horizontalLinkOrder(input, cluster, index);
    if (sequence.length > 0) printed = applyOrder(printed, cluster, sequence);
  }
  return printed;
}
