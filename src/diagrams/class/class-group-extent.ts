/**
 * How far the drawn groups push the document's canvas: `SvgGraphics#ensureVisible` sees each point of a path plus twice
 * its shadow, and an arc's end plus its radii (`SvgGraphics.java:135-141,870-903`), where `LimitFinder` takes the path's
 * bare bounds (`LimitFinder.java:164-167`). A wide corner or a shadow can therefore reach past the document's margin.
 * A diamond's shadow can too: `svgPolygon` counts it (`SvgGraphics.java:710-712`), `drawUPolygon` does not.
 *
 * Upstream: `svek/ClusterDecoration.java:81-92`, `decoration/symbol/USymbolFolder.java:71-120`.
 */
import type { ClassifierGeo } from './class-geo-types.js';
import { isNoteGeo } from './class-geo-types.js';
import { clusterGeoLooks, type GroupLooks } from './class-group-looks.js';
import type { Theme } from '../../core/theme.js';
import type { ClassGeometry, NamespaceGeo } from './layout.js';

/** `ensureVisible`'s `(int) (x + 1)`, before the cast. */
export interface DrawnCanvas {
  readonly width: number;
  readonly height: number;
}

type Box = Pick<ClassifierGeo, 'x' | 'y' | 'width' | 'height'>;

/** A folder's or a rectangle's outline. The folder's lower corners are arcs of `roundCorner / 2`; a rectangle, plain or
 *  with cut corners, and the polygon of a folder without a corner have none. */
function outlineCanvas(box: Box, looks: GroupLooks, rect: boolean): DrawnCanvas {
  const beyond = 2 * looks.shadowing + (rect ? 0 : looks.roundCorner / 2);
  return { width: box.x + box.width + beyond + 1, height: box.y + box.height + beyond + 1 };
}

function namespaceCanvas(geo: NamespaceGeo, theme: Theme): DrawnCanvas {
  return outlineCanvas(geo, clusterGeoLooks(geo, theme), theme.packageStyle === 'rect');
}

/** A shadowed diamond's right and bottom points, twice its shadow further. */
function diamondCanvas(leaf: ClassifierGeo): DrawnCanvas {
  const beyond = 2 * (leaf.shadowing ?? 0) + 1;
  return { width: leaf.x + leaf.width + beyond, height: leaf.y + leaf.height + beyond };
}

/** The canvas of each drawn group, empty packages included, and of each shadowed diamond. `usymbols` holds, by id, the
 *  groups drawn as a USymbol (`renderNamespaceUSymbol`). */
export function groupCanvases(
  geo: ClassGeometry,
  theme: Theme,
  usymbols: ReadonlyMap<string, DrawnCanvas>,
): DrawnCanvas[] {
  if (geo.measurer === undefined) return [];
  const drawn = geo.namespaces.filter((ns) => ns.hidden !== true);
  const canvases = drawn.map((ns) => usymbols.get(ns.id) ?? namespaceCanvas(ns, theme));
  for (const leaf of geo.leaves) {
    if (isNoteGeo(leaf) || leaf.hidden === true) continue;
    if (leaf.kind === 'association' && leaf.shadowing !== undefined) canvases.push(diamondCanvas(leaf));
    if (leaf.folderTab?.looks === undefined) continue;
    canvases.push(outlineCanvas(leaf, leaf.folderTab.looks, leaf.folderTab.rect === true));
  }
  return canvases;
}
