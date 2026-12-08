/**
 * `Cluster#manageEntryExitPoint`'s arithmetic, as a pure function of what it reads off the cluster: the box
 * `FrontierCalculator` suggests from the NORMAL nodes' rectangles, the children's boxes and the border points'
 * centres, widened to the title, and the title centred on it at `IEntityImage.MARGIN`. `ClusterLayout` stores both.
 * A sibling of `cluster-layout.ts` for the 500-line hook (sdc D3).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:442-465
 */
import { EntityPosition } from '../abel/EntityPosition.js';
import { Rankdir } from '../klimt/geom/Rankdir.js';
import { ensureMinWidth, frontierCalculator, type Point, type RectangleArea } from './FrontierCalculator.js';
import { ENTITY_IMAGE_MARGIN } from './IEntityImage.js';
import type { ClusterRectangleArea } from './cluster-layout.js';

/** `ensureMinWidth(getTitleAndAttributeWidth() + 10)`. @see Cluster.java:459-460 */
const TITLE_MIN_WIDTH_MARGIN = 10;

/** What the frontier reads of a node. @see SvekNode.java (`getRectangleArea`, `getEntityPosition`) */
export interface FrontierNode {
  getEntityPosition(): EntityPosition;
  getRectangleArea(): RectangleArea;
}

/** What `manageEntryExitPoint` reads off one cluster. */
export interface FrontierInput {
  readonly box: ClusterRectangleArea;
  readonly nodes: readonly FrontierNode[];
  /** `in.getRectangleArea()` of each child; `undefined` is upstream's "Frontier null" (skipped). */
  readonly children: readonly (ClusterRectangleArea | undefined)[];
  readonly rankdir: Rankdir;
  readonly titleAndAttributeWidth: number;
  readonly titleAndAttributeHeight: number;
  /** `clusterHeader.getTitle().calculateDimension(stringBounder).getWidth()`. */
  readonly widthTitle: number;
}

function areaOf(box: ClusterRectangleArea): RectangleArea {
  return { minX: box.x, minY: box.y, maxX: box.x + box.width, maxY: box.y + box.height };
}

/** `RectangleArea#getPointCenter`. */
function centerOf(r: RectangleArea): Point {
  return { x: (r.minX + r.maxX) / 2, y: (r.minY + r.maxY) / 2 };
}

/** @see Cluster.java:442-465 */
export function manageEntryExitPoint(input: FrontierInput): { box: ClusterRectangleArea; xyTitle: Point } {
  const insides: RectangleArea[] = [];
  const points: Point[] = [];
  for (const sh of input.nodes)
    if (sh.getEntityPosition() === EntityPosition.NORMAL) insides.push(sh.getRectangleArea());
    else points.push(centerOf(sh.getRectangleArea()));
  // Cluster.java:451-455: a child with no box is reported on stderr and skipped.
  for (const child of input.children) if (child !== undefined) insides.push(areaOf(child));

  const initial = areaOf(input.box);
  const rankdir = input.rankdir === Rankdir.LEFT_TO_RIGHT ? 'LR' : 'TB';
  let area = frontierCalculator(initial, insides, points, rankdir);
  if (input.titleAndAttributeWidth > 0 && input.titleAndAttributeHeight > 0)
    area = ensureMinWidth(area, initial, input.titleAndAttributeWidth + TITLE_MIN_WIDTH_MARGIN);

  const width = area.maxX - area.minX;
  return {
    box: { x: area.minX, y: area.minY, width, height: area.maxY - area.minY },
    xyTitle: { x: area.minX + (width - input.widthTitle) / 2, y: area.minY + ENTITY_IMAGE_MARGIN },
  };
}
