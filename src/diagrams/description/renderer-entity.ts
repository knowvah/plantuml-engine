/**
 * Draws one leaf of a laid-out description diagram at its corner (`SvekResult.java:87`:
 * `image.drawU(ug2.apply(new UTranslate(minX, minY)))`, flat and absolute).
 *
 * The leaf's image is core's, built by `GeneralImageBuilder` and held by the pass's node (#303), a note's included
 * (#304).
 */
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';

/** Draws one leaf, translated to its absolute layout position. */
export function drawEntity(ug: UGraphic, node: DescriptionNodeGeo): void {
  const translated = ug.apply(new UTranslate(node.x, node.y));
  if (node.image === undefined) throw new IllegalStateException(`description leaf ${node.id} has no image`);
  node.image.drawU(translated);
}
