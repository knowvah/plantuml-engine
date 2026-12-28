/**
 * Draws one leaf of a laid-out description diagram at its corner (`SvekResult.java:87`:
 * `image.drawU(ug2.apply(new UTranslate(minX, minY)))`, flat and absolute).
 *
 * The leaf's image is core's, built by `GeneralImageBuilder` and held by the pass's node (#303). A note is still drawn
 * by `renderer-note.ts` until #304.
 */
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import type { Theme } from '../../core/theme.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';
import { drawNote } from './renderer-note.js';

/** Draws one leaf, translated to its absolute layout position. */
export function drawEntity(ug: UGraphic, node: DescriptionNodeGeo, theme: Theme, sprites?: SpriteRegistry): void {
  const translated = ug.apply(new UTranslate(node.x, node.y));
  if (node.symbol === 'note') {
    drawNote(translated, node, theme, sprites);
    return;
  }
  if (node.image === undefined) throw new IllegalStateException(`description leaf ${node.id} has no image`);
  node.image.drawU(translated);
}
