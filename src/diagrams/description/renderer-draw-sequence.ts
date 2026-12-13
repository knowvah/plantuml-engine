/**
 * `SvekResult#drawU`'s sequence over a laid-out description diagram: every cluster, every leaf, every line, each in
 * the order the solved pass holds them
 * (`SvekResult.java:69-102`). The ink walk and the real draw run the same sequence, as upstream's one
 * `drawU` serves both.
 *
 * Description's own renderers draw the clusters and leaves until #302/#303; core draws the lines (dsd D3).
 */
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import type { Theme } from '../../core/theme.js';
import { drawGroupNotes, drawLines, type DescriptionSvekLines } from './description-svek-lines.js';
import { drawnClusters } from './description-svek-read.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';
import { buildCluster } from './renderer-cluster.js';
import { drawEntity } from './renderer-entity.js';
import { UGraphicHidden } from './renderer-hidden-graphic.js';

/** A laid-out body and what it is drawn with. */
export interface DescriptionBody {
  readonly nodes: readonly DescriptionNodeGeo[];
  /** Absent for a degenerate diagram, whose one leaf is all there is (`EntityImageDegenerated.java:87-93`). */
  readonly lines?: DescriptionSvekLines | undefined;
  readonly theme: Theme;
  readonly sprites?: SpriteRegistry | undefined;
  /** `DescriptionGeometry.smetanaDrawOrder`. */
  readonly smetanaDrawOrder?: boolean | undefined;
}

interface DrawOrder {
  readonly clusters: readonly DescriptionNodeGeo[];
  readonly leaves: readonly DescriptionNodeGeo[];
}

function byUid(nodes: readonly DescriptionNodeGeo[], out = new Map<string, DescriptionNodeGeo>()) {
  for (const node of nodes) {
    out.set(node.uid, node);
    byUid(node.children, out);
  }
  return out;
}

/**
 * Smetana's `nodes` map: the root leaves first, then the groups' (`CucaDiagramFileMakerSmetana.java:287, 495,
 * 629-630`).
 */
function rootLeavesFirst(leaves: readonly DescriptionNodeGeo[], roots: readonly DescriptionNodeGeo[]) {
  const root = new Set(roots);
  return [...leaves.filter((leaf) => root.has(leaf)), ...leaves.filter((leaf) => !root.has(leaf))];
}

/** `allCluster()` without the packed groups, then `allNodes()` (`SvekResult.java:71-91`). */
function drawOrder(body: DescriptionBody): DrawOrder {
  if (body.lines === undefined) return { clusters: [], leaves: body.nodes };
  const { bibliotekon, entityOf } = body.lines;
  const geos = byUid(body.nodes);
  // `readNodes` made one geo per drawn cluster and per node, keyed by these same uids.
  const leaves = bibliotekon.allNodes().map((node) => geos.get(entityOf.get(node)!.getUid())!);
  return {
    clusters: drawnClusters(bibliotekon).map((cluster) => geos.get(cluster.getGroup().getUid())!),
    leaves: body.smetanaDrawOrder === true ? rootLeavesFirst(leaves, body.nodes) : leaves,
  };
}

/**
 * Draws the body. `respectHidden` is false for the ink walk: `LimitFinder`'s `getParam()` is a `UParamNull`
 * (`UParamNull.java:58-60`), so it measures a hidden leaf and a hidden line in full. A hidden cluster is skipped in
 * both,
 * since `Cluster#drawU` tests the group itself (`Cluster.java:300-302`).
 */
export function drawBody(ug: UGraphic, body: DescriptionBody, respectHidden: boolean): void {
  const { clusters, leaves } = drawOrder(body);
  const { lines, theme, sprites } = body;
  for (const node of clusters) {
    if (node.hidden === true) continue;
    if (lines !== undefined) drawGroupNotes(ug, lines, node.uid);
    buildCluster(node, theme, sprites).drawU(ug);
  }
  for (const node of leaves) {
    // `ug.apply(UHidden.HIDDEN)` (`SvekResult.java:84`) keeps the image's `<!--entity X-->` comment and nothing else.
    const target = respectHidden && node.hidden === true ? new UGraphicHidden(ug) : ug;
    drawEntity(target, node, theme, sprites);
  }
  if (lines !== undefined) drawLines(ug, lines, respectHidden);
}
