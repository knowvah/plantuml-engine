/**
 * How far a shadowed diamond class draws itself pushes the document's canvas: `svgPolygon` counts the shadow
 * (`SvgGraphics.java:710-712`), where `LimitFinder#drawUPolygon` takes the polygon's bare bounds, so the shadow can
 * reach past the document's margin. A fragment core draws (a group, an empty package, the lines) carries its own
 * canvas.
 */
import type { ClassifierGeo } from './class-geo-types.js';
import { isNoteGeo } from './class-geo-types.js';
import type { ClassGeometry } from './layout.js';

/** `ensureVisible`'s `(int) (x + 1)`, before the cast. */
export interface DrawnCanvas {
  readonly width: number;
  readonly height: number;
}

/** A shadowed diamond's right and bottom points, twice its shadow further. */
function diamondCanvas(leaf: ClassifierGeo): DrawnCanvas {
  const beyond = 2 * (leaf.shadowing ?? 0) + 1;
  return { width: leaf.x + leaf.width + beyond, height: leaf.y + leaf.height + beyond };
}

/** The canvas of each shadowed diamond. */
export function diamondCanvases(geo: ClassGeometry): DrawnCanvas[] {
  if (geo.measurer === undefined) return [];
  const canvases: DrawnCanvas[] = [];
  for (const leaf of geo.leaves) {
    if (isNoteGeo(leaf) || leaf.hidden === true) continue;
    if (leaf.kind === 'association' && leaf.shadowing !== undefined) canvases.push(diamondCanvas(leaf));
  }
  return canvases;
}
