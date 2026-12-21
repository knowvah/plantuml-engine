/**
 * cdd4-T6 (E3-10b): the layout-builder half of `ClusterDotString`'s
 * `hasPort()` branch.
 *
 * That is a cluster whose own children include a genuine PORTIN/PORTOUT port (`DotInputCluster.portRanks` + `portAnchorId`, WITHOUT
 * `portRanksLabelOnEe`; `svek/cluster-dot-string.ts`). Split out of ./graph-layout-build.ts for the 500-line
 * file cap, the same way ./graph-layout-build-borderpoint.ts holds the
 * `!hasPort()` border-point family.
 *
 * The Svek-DOT TEXT emitter already writes this shape
 * (`svek-dot-emit-clusters.ts#portClusterBlock`), but the graph handed to
 * @knowvah/dot-engine did not: it kept `label=<title>` on the cluster, had no
 * `ee` subgraph, laid the anchor out as a fixedsize point-sized box, and had
 * none of `printRanks`' chain edges -- so `sokevu-87-toce485`'s node cluster
 * came out 247x227 where the jar's is 261x260.
 *
 * Upstream, `ClusterDotString.printInternal` for this branch (non-kermor,
 * non-packed; `protection0`/`protection1` are forced off at `:109-112`):
 *
 *     sb.append("subgraph " + cluster.getClusterId() + " {");   // :117
 *     ...labeljust only; `label` is kept for later...            // :121-133
 *     printRanks(Cluster.RANK_SOURCE, ...);                      // :136
 *     printRanks(Cluster.RANK_SINK, ...);                        // :137
 *     if (hasPort()) subgraphClusterNoLabel(sb, ID_EE);          // :138-139
 *     ...
 *     cluster.printCluster1(...); cluster.printCluster2(...);   // :174-176
 *     if (hasPort()) {
 *         sb.append(empty() + " [shape=rect,width=.01,height=.01,label=");
 *         sb.append(label);                                      // :178-181
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDotString.java
 */

import type { GvGraphBuilder } from '@knowvah/dot-engine';
import type { DotInputCluster, DotInputNode } from './graph-layout.types.js';
import type { DotInputPortRank } from './graph-layout-cluster.types.js';
import type { ClusterHandles } from './graph-layout-build-borderpoint.js';
import { NO_LABEL } from './svek-dot-wrappers.js';

/** Sizing-irrelevant BGCOLOR for the layout copy of the anchor's title table
 *  (the jar paints it from its ColorSequence; graphviz never draws it here). */
const LAYOUT_TITLE_BGCOLOR = '#000000';

/** `ClusterDotString#hasPort()` (`:228-234`) as this port models it: the
 *  generic (not border-point) rank family, with the `empty()` anchor that
 *  only the non-kermor path creates (`svek/cluster-dot-string.ts`
 *  leaves `portAnchorId` unset under kermor, whose `ClusterDotStringKermor`
 *  has no such branch). */
export function isHasPortCluster(c: DotInputCluster): boolean {
  return c.portRanksLabelOnEe !== true && c.portAnchorId !== undefined && (c.portRanks?.length ?? 0) > 0;
}

/** The anchor's `label` -- `SvekEdge.appendTable(sblabel, w, h - 5, color)`
 *  (`ClusterDotString.java:123-126`, `SvekEdge.java:504-523`), whose `(int)`
 *  casts truncate. `titleLabelHeight` already carries the `- 5`
 *  (`svek/cluster-dot-string.ts#titleTableOf`). */
function anchorTitleTable(width: number, height: number): string {
  return (
    `<TABLE BGCOLOR="${LAYOUT_TITLE_BGCOLOR}" FIXEDSIZE="TRUE" WIDTH="${Math.trunc(width)}" ` +
    `HEIGHT="${Math.trunc(height)}"><TR><TD></TD></TR></TABLE>`
  );
}

/** `ClusterDotString.java:178-181`: `empty() [shape=rect,width=.01,
 *  height=.01,label=<title table>]` -- no `fixedsize`, so graphviz grows the
 *  node to the table plus its padding. The plain `shape=point` declaration
 *  `:149` writes first when the group is also an edge end
 *  (`groupAnchorAlsoPoint`) is overridden attribute-for-attribute by this
 *  redeclaration in the same `ee` scope, so the engine only needs this one. */
export function addTitledAnchorNode(b: GvGraphBuilder, n: DotInputNode): void {
  b.addNode(n.id, { shape: 'rect', width: '.01', height: '.01' }).setHtmlAttr(
    'label',
    anchorTitleTable(n.titleLabelWidth!, n.titleLabelHeight!),
  );
}

type Ends = readonly [from: string, to: string];

/** The hops of a multi-hop `A->B->C [arrowhead=none]` statement. */
function chainOf(nodeIds: readonly string[]): Ends[] {
  return nodeIds.slice(1).map((id, i) => [nodeIds[i]!, id] as const);
}

/** The invisible edges that push a `same` group's portouts below the content. @see PortoutRanking.java:116-121 */
function pushesOf(rank: DotInputPortRank): Ends[] {
  const { contentIds, portoutIds } = rank.below ?? { contentIds: [], portoutIds: [] };
  return contentIds.flatMap((inside) => portoutIds.map((port) => [inside, port] as const));
}

/** The link of a `source`/`sink` group's last entry to `empty()`, on the `hasPort()` branch only. */
function anchorLinkOf(c: DotInputCluster, rank: DotInputPortRank): Ends[] {
  const last = rank.nodeIds.at(-1);
  return rank.below !== undefined || last === undefined || !isHasPortCluster(c) ? [] : [[last, c.portAnchorId!]];
}

/** Every edge one rank group adds to the graph, in creation order; a border-point cluster's groups add none. */
export function rankEdgesOf(c: DotInputCluster, rank: DotInputPortRank): Ends[] {
  const chained = rank.below !== undefined || isHasPortCluster(c);
  return [...(chained ? chainOf(rank.nodeIds) : []), ...pushesOf(rank), ...anchorLinkOf(c, rank)];
}

function addChain(main: GvGraphBuilder, nodeIds: readonly string[]): void {
  for (const [from, to] of chainOf(nodeIds)) main.addEdge(from, to, { arrowhead: 'none' });
}

/**
 * The `{rank=X;…}` group (a bare, non-`cluster`-prefixed subgraph -- issue 08) and each entry declared in the cluster,
 * which is all both printers' `printRanks` share. A `same` group then chains its ports and pushes the portouts below
 * the cluster's content with invisible edges, on both printers (`PortoutRanking.java:91-121`).
 */
export function printRankGroup(main: GvGraphBuilder, rank: DotInputPortRank, subName: string): void {
  const rankSub = main.addSubgraph(subName, { rank: rank.rank });
  for (const id of rank.nodeIds) {
    rankSub.addNode(id);
    main.addNode(id);
  }
  if (rank.below === undefined) return;
  addChain(main, rank.nodeIds);
  for (const [inside, port] of pushesOf(rank)) main.addEdge(inside, port, { style: 'invis' });
}

/** One `printRanks` call (`ClusterDotString.java:254-287`): the
 *  `{rank=X;…}` group (a bare, non-`cluster`-prefixed subgraph -- issue 08),
 *  each entry declared in the cluster (`:263-264`), then the `hasPort()`
 *  chain (`:267-284`):
 *
 *      for (SvekNode sh : entries) { if (arrow) sb.append("->"); ... }
 *      if (arrow) sb.append(" [arrowhead=none]");
 *      ...
 *      sb.append(node + "->" + empty() + ";");
 *
 *  A single-entry rank writes `A [arrowhead=none];` -- a NODE statement, no
 *  edge -- so only consecutive pairs become `arrowhead=none` edges; the
 *  last entry's link to the anchor is bare. */
function printRanks(main: GvGraphBuilder, c: DotInputCluster, rank: DotInputPortRank, subName: string): void {
  if (rank.nodeIds.length === 0) return;
  printRankGroup(main, rank, subName);
  if (rank.below !== undefined) return;
  addChain(main, rank.nodeIds);
  for (const [last, anchorId] of anchorLinkOf(c, rank)) main.addEdge(last, anchorId);
}

/**
 * Builds one `hasPort()` cluster and returns `{ main, innermost: ee }`.
 * `main` carries NO `label` (`:121-133` keeps it for the anchor, `:135-141`
 * never writes it on the cluster); `ee` is `subgraphClusterNoLabel`
 * (`:245-252`, `label=""`), inside which `printCluster1`/`printCluster2`
 * place the non-port members and every child cluster (`:174-176`).
 * `nextRankSubId` is `addClusters`' shared `__portrank_N` counter.
 */
export function buildHasPortClusterHandles(
  c: DotInputCluster,
  outerName: string,
  parentInnermost: GvGraphBuilder,
  nextRankSubId: () => number,
): ClusterHandles {
  // T4b: `a` wraps the base cluster (`ClusterDotString.java:98-99`) and `i`
  // opens inside `ee` (`:151-152`), both on `thereALinkFromOrToGroup1`;
  // `p0`/`p1` are forced off for a port family (`:109-112`).
  const linked = c.borderPointAncestorWrap === true;
  const host = linked ? parentInnermost.addSubgraph(`${outerName}a`, NO_LABEL) : parentInnermost;
  const main = host.addSubgraph(outerName, {});
  // `isHasPortCluster` guarantees `portRanks`/`portAnchorId` here.
  for (const pr of c.portRanks!) printRanks(main, c, pr, `__portrank_${nextRankSubId()}`);
  const ee = main.addSubgraph(`${outerName}ee`, NO_LABEL);
  if (!linked) return { main, innermost: ee };
  return { main, innermost: ee.addSubgraph(`${outerName}i`, NO_LABEL), ee };
}

/** Where `addClusters` declares a `hasPort()` cluster's direct members: every
 *  port in `main` (`printRanks` already did the ranked ones; an unranked port
 *  follows the text emitter's `unrankedPortLines`), everything else -- the
 *  anchor and any NORMAL member -- in `ee` (`printCluster1`, `:174`). */
export function placeHasPortMembers(c: DotInputCluster, handles: ClusterHandles, portIds: ReadonlySet<string>): void {
  const ranked = new Set(c.portRanks!.flatMap((r) => r.nodeIds));
  // `:148-152`: the special point is declared in `ee` before `i` opens, then the `empty()`
  // rect re-declares it inside `i`: dot assigns the node to the innermost.
  if (handles.ee !== undefined && c.portAnchorId !== undefined) handles.ee.addNode(c.portAnchorId);
  for (const id of c.nodeIds) {
    if (ranked.has(id)) continue;
    (portIds.has(id) ? handles.main : handles.innermost).addNode(id);
  }
}
