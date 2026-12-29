/**
 * `SvekResult#drawU`'s sequence over a laid-out description diagram: every cluster, every leaf, every line, each in
 * the order the solved pass holds them
 * (`SvekResult.java:69-102`). The ink walk and the real draw run the same sequence, as upstream's one
 * `drawU` serves both.
 *
 * Core draws the clusters (`Cluster#drawU`, #302) and the lines (dsd D3); description's own renderer draws the leaves
 * until #303.
 */
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import type { Theme } from '../../core/theme.js';
import { drawCluster, drawLines, drawnClusters, type SolvedSvekPass } from '../../core/svek/solved-svek-pass.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';
import { drawEntity } from './renderer-entity.js';
import { UGraphicHidden } from '../../core/klimt/drawing/UGraphicHidden.js';

/** A laid-out body and what it is drawn with. */
export interface DescriptionBody {
  readonly nodes: readonly DescriptionNodeGeo[];
  /** Absent for a degenerate diagram, whose one leaf is all there is (`EntityImageDegenerated.java:87-93`). */
  readonly lines?: SolvedSvekPass | undefined;
  readonly theme: Theme;
  readonly sprites?: SpriteRegistry | undefined;
  /** `DescriptionGeometry.smetanaDrawOrder`. */
  readonly smetanaDrawOrder?: boolean | undefined;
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

/** `allNodes()` (`SvekResult.java:82-91`). */
function leavesInOrder(body: DescriptionBody): readonly DescriptionNodeGeo[] {
  if (body.lines === undefined) return body.nodes;
  const { bibliotekon, entityOf } = body.lines;
  const geos = byUid(body.nodes);
  // `readNodes` made one geo per node, keyed by these same uids.
  const leaves = bibliotekon.allNodes().map((node) => geos.get(entityOf.get(node)!.getUid())!);
  return body.smetanaDrawOrder === true ? rootLeavesFirst(leaves, body.nodes) : leaves;
}

/**
 * Draws the body. `respectHidden` is false for the ink walk: `LimitFinder`'s `getParam()` is a `UParamNull`
 * (`UParamNull.java:58-60`), so it measures a hidden leaf and a hidden line in full. A hidden cluster is skipped in
 * both, since `Cluster#drawU` tests the group itself (`Cluster.java:312-313`).
 */
export function drawBody(ug: UGraphic, body: DescriptionBody, respectHidden: boolean): void {
  const { lines, theme, sprites } = body;
  // `allCluster()` without the packed groups (`SvekResult.java:71-79`); a degenerate diagram has no pass and no group.
  if (lines !== undefined) for (const cluster of drawnClusters(lines.bibliotekon)) drawCluster(ug, lines, cluster);
  for (const node of leavesInOrder(body)) {
    // `ug.apply(UHidden.HIDDEN)` (`SvekResult.java:84`) keeps the image's `<!--entity X-->` comment and nothing else.
    const target = respectHidden && node.hidden === true ? new UGraphicHidden(ug) : ug;
    drawEntity(target, node, theme, sprites);
  }
  if (lines !== undefined) drawLines(ug, lines, respectHidden);
}
