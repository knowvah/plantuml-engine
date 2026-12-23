/**
 * The `link.getLinkConstraint()` arm of `SvekEdge#drawU`, split out of `SvekEdge.ts` for the 500-line hook.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:1045-1064, 1111-1123
 */
import type { UGraphic } from '../klimt/UGraphic.js';
import { UTranslate, type Point2D } from '../klimt/UTranslate.js';
import type { SvekEdgeConstraint } from './svek-edge-drawing-input.js';

/** The four corners and the middles of the four sides of the 10x10 square at (x, y). @see SvekEdge.java:1111-1123 */
function getSquare(x: number, y: number): Point2D[] {
  return [
    { x, y },
    { x: x + 5, y },
    { x: x + 10, y },
    { x, y: y + 5 },
    { x: x + 10, y: y + 5 },
    { x, y: y + 10 },
    { x: x + 5, y: y + 10 },
    { x: x + 10, y: y + 10 },
  ];
}

/** The square point nearest the line; the first one when the line has no sample. @see SvekEdge.java:1050-1060 */
function nearestTo(bez: readonly Point2D[], square: readonly Point2D[]): Point2D | undefined {
  let minPt: Point2D | undefined;
  let minDist = Number.MAX_VALUE;
  for (const pt of square)
    for (const pt2 of bez) {
      const distance = Math.sqrt((pt2.x - pt.x) ** 2 + (pt2.y - pt.y) ** 2);
      if (minPt === undefined || distance < minDist) {
        minPt = pt;
        minDist = distance;
      }
    }
  return minPt;
}

/**
 * `linkConstraint.setPosition(link, pt)`: this end of the constraint, on the square point nearest the line. Upstream's
 * square moves with the pass (`x`, `y`) and the samples do not, so which point is nearest depends on the frame: both
 * are taken into the jar's. The ink walk draws in the svek frame, `originShift` further than this port's; the drawing
 * after `moveDelta` stands where the jar's does.
 *
 * @param samples `todraw.sample()`
 * @param offset the pass's `x`, `y`
 * @returns the translation from the constraint's frame to the edge's
 * @see SvekEdge.java:1046-1061
 */
export function placeConstraint(
  constraint: SvekEdgeConstraint,
  samples: readonly Point2D[],
  offset: Point2D,
): UTranslate {
  const { corner, originShift } = constraint;
  const frame = constraint.moved() ? { x: 0, y: 0 } : originShift;
  const square = getSquare(corner.x + offset.x + frame.x, corner.y + offset.y + frame.y);
  const bez = samples.map((p) => ({ x: p.x + originShift.x, y: p.y + originShift.y }));
  const minPt = nearestTo(bez, square);
  if (minPt !== undefined) constraint.setPosition(minPt);
  return new UTranslate(-frame.x, -frame.y);
}

/** {@link placeConstraint}, then `linkConstraint.drawMe(ug, skinParam)`. @see SvekEdge.java:1045-1064 */
export function drawConstraint(
  ug: UGraphic,
  constraint: SvekEdgeConstraint,
  samples: readonly Point2D[],
  offset: Point2D,
): void {
  constraint.drawMe(ug.apply(placeConstraint(constraint, samples, offset)));
}
