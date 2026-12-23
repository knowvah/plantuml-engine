/**
 * What a `portin`/`portout` leaf's symbol needs of its solved cluster (`EntityImagePort`; class still draws it, #303).
 */
import type { ClassifierGeo } from './class-geo-types.js';
import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { LeafSymbolInk } from '../../core/svek/image/leaf-sizing-entity.js';
import type { ClusterBox } from '../../core/svek/solved-svek-pass.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import { LimitFinder } from '../../core/klimt/drawing/LimitFinder.js';
import { buildEntityImagePort } from './renderer-entity-port.js';

/**
 * Whether the label goes above the symbol: never without a parent cluster, else above its centre.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImagePort.java:75-81
 */
function entityPortUpPosition(port: ClusterBox, parent: ClusterBox | undefined): boolean {
  if (parent === undefined) return false;
  return port.y < parent.y + parent.height / 2;
}

/** The port image's own extent in the leaf's frame, which the ink walk sees of it (`SvekResult.java:130-135`). */
function entityPortSymbolInk(leaf: ClassifierGeo, theme: Theme, measurer: StringMeasurer): LeafSymbolInk {
  const finder = LimitFinder.create(new MeasurerStringBounder(measurer), false);
  buildEntityImagePort(leaf, theme, 1, '').drawU(finder);
  return { minX: finder.getMinX(), minY: finder.getMinY(), maxX: finder.getMaxX(), maxY: finder.getMaxY() };
}

/** Sets `entityPortUp` and `symbolInk` on a port leaf in place, off its cluster's fitted box. */
export function stampEntityPort(
  leaf: ClassifierGeo,
  parent: ClusterBox | undefined,
  { theme, measurer }: { readonly theme: Theme; readonly measurer: StringMeasurer },
): void {
  leaf.entityPortUp = entityPortUpPosition(leaf, parent);
  leaf.symbolInk = entityPortSymbolInk(leaf, theme, measurer);
}
