/**
 * The magnetic border of a folder-shaped leaf: the title tab of `USymbolFolder` pushes a line that lands right of it
 * down by its height. Every other class image has none. Core `SvekNode#getMagneticBorder` reads it.
 */
import { EntityImageDescription } from '../../core/svek/image/EntityImageDescription.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import type { MagneticBorder } from '../../core/klimt/geom/MagneticBorder.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { classifierGeoAt } from './class-geo-builders.js';
import type { MeasuredClassifier } from './class-layout-helpers.js';
import { scaleClassTheme } from './class-scale-geo.js';
import { buildUSymbolEntityParams } from './renderer-usymbol-entity.js';

/**
 * The magnetic border of a folder-shaped leaf, in its own frame, for the core driver (csd T11): the border of the image
 * the renderer draws.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:408-413
 */
export function leafMagneticBorder(
  classifier: Classifier,
  measured: MeasuredClassifier,
  looks: { readonly theme: Theme; readonly sprites: SpriteRegistry | undefined },
): MagneticBorder {
  const theme = scaleClassTheme(looks.theme, 1);
  const box = { x: 0, y: 0, width: measured.width, height: measured.height };
  const geo = classifierGeoAt(classifier, measured, box, { uid: '', hidden: false, protectedLeaf: false, theme });
  return new EntityImageDescription(buildUSymbolEntityParams(geo, theme, looks.sprites)).getMagneticBorder();
}
