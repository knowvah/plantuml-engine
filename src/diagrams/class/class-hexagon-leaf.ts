/**
 * A `hexagon` leaf's outline and ink (cdd8 T1e; class still draws the leaf, #303): `EntityImageDescription#drawHexagon`
 * draws the solved node's polygon before `asSmall`.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:335-338, 360-370
 */
import type { StringMeasurer } from '../../core/measurer.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import type { UPolygon } from '../../core/klimt/shape/UPolygon.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import { LimitFinder } from '../../core/klimt/drawing/LimitFinder.js';
import { EntityImageDescription } from '../../core/svek/image/EntityImageDescription.js';
import type { ClassifierGeo } from './class-geo-types.js';
import type { ScaledTheme } from './class-scale-geo.js';
import { buildUSymbolEntityParams, usesClassUSymbolEntity } from './renderer-usymbol-entity.js';

/**
 * Sets `hexagonPolygon` on a leaf core solved as a hexagon, then its `symbolInk` in place: the walk over the drawing
 * itself, so the polygon counts with its x pad (`LimitFinder.java:169-177`) and not as the box.
 */
export function stampHexagonInk(
  leaf: ClassifierGeo,
  polygon: UPolygon,
  theme: ScaledTheme,
  measurer: StringMeasurer,
  sprites: SpriteRegistry | undefined,
): void {
  if (!usesClassUSymbolEntity(leaf)) return;
  leaf.hexagonPolygon = polygon.getPoints();
  const finder = LimitFinder.create(new MeasurerStringBounder(measurer), false);
  new EntityImageDescription(buildUSymbolEntityParams(leaf, theme, sprites)).drawU(finder);
  leaf.symbolInk = { minX: finder.getMinX(), minY: finder.getMinY(), maxX: finder.getMaxX(), maxY: finder.getMaxY() };
}
