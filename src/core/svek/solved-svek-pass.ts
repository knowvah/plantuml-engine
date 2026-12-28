/**
 * A solved svek pass, as an engine reads it back while its own renderer still draws the leaves and the clusters
 * (dsd D3, csd D3): the live `Bibliotekon`, each line's input, and the maps the engine looks its entities up by.
 * Core draws the lines and the kermor notes; both follow the pass where it was moved (`SvekEdgeLine#getDelta`).
 *
 * Port-only: upstream's `SvekResult` draws the whole pass. Retired by #302/#303.
 *
 * @see src/core/svek/SvekResult.ts
 */
import type { Entity } from '../abel/Entity.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { IllegalStateException } from '../real/AbstractReal.js';
import type { Bibliotekon } from './Bibliotekon.js';
import { drawKermorNotes } from './cluster-kermor-notes.js';
import type { ClusterLayout } from './cluster-layout.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { buildCluster } from './svek-result-cluster.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import type { SvekEdgeInput } from './SvekEdge.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import type { SvekNode } from './SvekNode.js';
import { drawEdges } from './svek-result-edges.js';

export interface SolvedSvekPass {
  readonly bibliotekon: Bibliotekon;
  /** Each line's input, built once from the unmoved pass (`svek-result-edges.ts#edgeInputsOf`). */
  readonly inputs: ReadonlyMap<SvekEdgeLine, SvekEdgeInput>;
  /** The diagram's skin param, which a cluster and its kermor notes are built with. */
  readonly skinParam: SvekSkinParam;
  /** `diagram.getUmlDiagramType()`, which `Cluster#drawU` is called with (`SvekResult.java:74`). */
  readonly diagramType: DiagramType;
  /** Each node's entity, built once for the pass: `Bibliotekon#getLeaf` scans every node. */
  readonly entityOf: ReadonlyMap<SvekNode, Entity>;
  /** Each cluster by its group's uid, built once for the pass. */
  readonly clusterOfUid: ReadonlyMap<string, ClusterLayout>;
}

/** A solved cluster's box. */
export interface ClusterBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The clusters `SvekResult#drawU` draws: every one whose group is not packed (`SvekResult.java:71-74`). */
export function drawnClusters(bibliotekon: Bibliotekon): ClusterLayout[] {
  return bibliotekon.allCluster().filter((cluster) => !cluster.getGroup().isPacked());
}

/** One `Cluster#drawU` walk's refit onto the entry and exit points (`Cluster.java:342, 437-440`). */
export function fitClusters(bibliotekon: Bibliotekon, stringBounder: StringBounder): void {
  for (const cluster of drawnClusters(bibliotekon)) cluster.fitToEntryExitPoints(stringBounder);
}

export function clusterBox(cluster: ClusterLayout): ClusterBox {
  const area = cluster.getRectangleArea();
  if (area === undefined) throw new IllegalStateException('the cluster is not solved');
  return { ...area };
}

/** The maps one pass is read by, built once: both `Bibliotekon` lookups scan their whole registry. Every node must
 *  belong to one of `entities`, the engine's own records. */
export function indexPass(
  bibliotekon: Bibliotekon,
  entities: Iterable<Entity>,
): Pick<SolvedSvekPass, 'entityOf' | 'clusterOfUid'> {
  const entityOf = new Map<SvekNode, Entity>();
  for (const entity of entities) {
    const node = bibliotekon.getNode(entity);
    if (node !== undefined) entityOf.set(node, entity);
  }
  for (const node of bibliotekon.allNodes())
    if (!entityOf.has(node)) throw new IllegalStateException(`the node ${node.getUid()} has no AST record`);
  const clusterOfUid = new Map(bibliotekon.allCluster().map((cluster) => [cluster.getGroup().getUid(), cluster]));
  return { entityOf, clusterOfUid };
}

/** The pass is laid out in the jar's svek frame (`svek-driver-seams.ts`), so a group's link to itself needs no
 *  correction (`svek-result-edges.ts#autoLinkDx`). */
const FRAME_CORRECTION = 0;

/** Every line of the pass. `respectHidden` false is the ink walk (`LimitFinder.java:79`). */
export function drawLines(ug: UGraphic, pass: SolvedSvekPass, respectHidden: boolean): void {
  drawEdges(ug, pass.bibliotekon, pass.inputs, FRAME_CORRECTION, respectHidden);
}

/** The kermor notes of the cluster whose group has the uid `uid`, drawn before it by core (`Cluster.java:315-320`). */
export function drawGroupNotes(ug: UGraphic, pass: SolvedSvekPass, uid: string | undefined): void {
  const cluster = uid === undefined ? undefined : pass.clusterOfUid.get(uid);
  if (cluster !== undefined) drawKermorNotes(ug, cluster, pass.skinParam);
}

/**
 * `cluster.drawU(ug, diagram.getUmlDiagramType())` (`SvekResult.java:74`): the kermor notes, then the cluster's frame
 * and header (`Cluster.java:311-351`).
 */
export function drawCluster(ug: UGraphic, pass: SolvedSvekPass, cluster: ClusterLayout): void {
  drawKermorNotes(ug, cluster, pass.skinParam);
  buildCluster(cluster, pass.diagramType, pass.skinParam).drawU(ug);
}
