/**
 * dsd T13 (D3): a description pass's lines, drawn by core `SvekEdge` as `SvekResult#drawU`'s line loop draws them
 * (`SvekResult.java:96-100`, core `drawEdges`).
 * The geometry carries the live core pass, because core draws the lines at render while description's renderer still
 * draws the leaves and clusters (state's `FlatSvekLines`, ssd D3). Retired by #302/#303.
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { Bibliotekon } from '../../core/svek/Bibliotekon.js';
import type { ClusterLayout } from '../../core/svek/cluster-layout.js';
import type { SvekNode } from '../../core/svek/SvekNode.js';
import type { LeafImageSkinParam } from '../../core/svek/image/AbstractEntityImage.js';
import type { SvekEdgeInput } from '../../core/svek/SvekEdge.js';
import type { SvekEdgeLine } from '../../core/svek/svek-edge-line.js';
import { drawKermorNotes } from '../../core/svek/cluster-kermor-notes.js';
import { drawEdges } from '../../core/svek/svek-result-edges.js';

/** A solved pass's lines, where core holds them: each moved with the pass (`SvekEdgeLine#getDelta`). */
export interface DescriptionSvekLines {
  readonly bibliotekon: Bibliotekon;
  /** Each line's input, built once from the unmoved pass (`svek-result-edges.ts#edgeInputsOf`). */
  readonly inputs: ReadonlyMap<SvekEdgeLine, SvekEdgeInput>;
  /** The diagram's skin param, which a kermor cluster note is built with. */
  readonly noteSkinParam: LeafImageSkinParam;
  /** Each node's entity, built once for the pass: `Bibliotekon#getLeaf` scans every node. */
  readonly entityOf: ReadonlyMap<SvekNode, Entity>;
  /** Each cluster by its group's uid, built once for the pass. */
  readonly clusterOfUid: ReadonlyMap<string, ClusterLayout>;
}

/** The pass is laid out in the jar's svek frame (`svek-driver-seams.ts`), so a group's link to itself needs no
 *  correction (`svek-result-edges.ts#autoLinkDx`). */
const FRAME_CORRECTION = 0;

/** Every line of the pass. `respectHidden` false is the ink walk (`LimitFinder.java:79`). */
export function drawLines(ug: UGraphic, lines: DescriptionSvekLines, respectHidden: boolean): void {
  drawEdges(ug, lines.bibliotekon, lines.inputs, FRAME_CORRECTION, respectHidden);
}

/** The kermor notes of the cluster whose group has the uid `uid`, drawn before it by core (`Cluster.java:300-309`). */
export function drawGroupNotes(ug: UGraphic, lines: DescriptionSvekLines, uid: string | undefined): void {
  const cluster = uid === undefined ? undefined : lines.clusterOfUid.get(uid);
  if (cluster !== undefined) drawKermorNotes(ug, cluster, lines.noteSkinParam);
}
