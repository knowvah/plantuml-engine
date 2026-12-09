/**
 * The KERMOR branch of `Cluster#drawU`: under `!pragma kermor`, the group's first TOP and BOTTOM notes
 * (`Entity#addNote`), each drawn as its `EntityImageNoteLink` at the min corner `DotStringFactory#solve` read for it
 * (`DotStringFactory.java:468-478`). Drawn before the cluster's comment and group, and only for a visible group.
 *
 * `solve` sets a note position only under kermor, so a position present is the pragma's `isTrue(KERMOR)` here.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:300-309 (at b066ee08c31)
 */
import type { UGraphic } from '../klimt/UGraphic.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { Position } from '../abel/Position.js';
import type { LeafImageSkinParam } from './image/AbstractEntityImage.js';
import type { ClusterLayout } from './cluster-layout.js';

/** @see Cluster.java:300-309 */
export function drawKermorNotes(ug: UGraphic, cluster: ClusterLayout, skinParam: LeafImageSkinParam): void {
  if (cluster.getGroup().isHidden()) return;
  const top = cluster.getNoteTopPosition();
  if (top !== undefined) cluster.getCucaNote(Position.TOP, skinParam)?.drawU(ug.apply(new UTranslate(top.x, top.y)));
  const bottom = cluster.getNoteBottomPosition();
  if (bottom !== undefined)
    cluster.getCucaNote(Position.BOTTOM, skinParam)?.drawU(ug.apply(new UTranslate(bottom.x, bottom.y)));
}
