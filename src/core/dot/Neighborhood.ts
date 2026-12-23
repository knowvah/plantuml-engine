/**
 * Neighborhood: the links that share a leaf as their tail (`skinparam groupInheritance`), and the leaf's other links. It
 * draws one triangle per distinct contact point of the first, and joins every contact point to the leaf's own box.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/dot/Neighborhood.java:56-191
 */
import type { Entity } from '../abel/Entity.js';
import type { Link } from '../abel/Link.js';
import { javaDoubleHashCode, javaHashSetOrder } from '../java-hash-set.js';
import type { XDimension2D } from '../klimt/geom/XDimension2D.js';
import { XRectangle2D } from '../klimt/geom/XRectangle2D.js';
import { ULine } from '../klimt/shape/ULine.js';
import { UPolygon } from '../klimt/shape/UPolygon.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UTranslate, type Point2D } from '../klimt/UTranslate.js';
import { NullPointerException } from '../real/AbstractReal.js';

/** The ends of a drawn line (`SvekEdge.java:1345-1366`); `undefined` for a line without a path. */
export interface ContactLine {
  getStartContactPoint(): Point2D | undefined;
  getEndContactPoint(): Point2D | undefined;
}

/** `Bibliotekon#getLine`. */
export interface ContactLines {
  getLine(link: Link): ContactLine;
}

/** @see Neighborhood.java:155 */
const EPSILON = 0.001;
/** `drawExtends`' triangle before its rotation. @see Neighborhood.java:112-114 */
const TRIANGLE: readonly Point2D[] = [
  { x: 0, y: 0 },
  { x: 7, y: 20 },
  { x: -7, y: 20 },
];

/** @see XPoint2D.java:21-29 */
function hashCodeOf(p: Point2D): number {
  return (javaDoubleHashCode(p.x) + javaDoubleHashCode(p.y)) | 0;
}

/** Whether `v` lies outside `a`..`b`, `EPSILON` wider at both ends. */
function outside(v: number, a: number, b: number): boolean {
  return v + EPSILON < Math.min(a, b) || v - EPSILON > Math.max(a, b);
}

/** Where the segments `a`-`b` and `c`-`d` cross. @see Neighborhood.java:157-180 */
function segmentIntersection(a: Point2D, b: Point2D, c: Point2D, d: Point2D): Point2D | undefined {
  const det = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);
  if (det === 0) return undefined;

  const ab = a.x * b.y - a.y * b.x;
  const cd = c.x * d.y - c.y * d.x;
  const xi = ((c.x - d.x) * ab - (a.x - b.x) * cd) / det;
  const yi = ((c.y - d.y) * ab - (a.y - b.y) * cd) / det;
  if (outside(xi, a.x, b.x) || outside(xi, c.x, d.x)) return undefined;
  if (outside(yi, a.y, b.y) || outside(yi, c.y, d.y)) return undefined;
  return { x: xi, y: yi };
}

/** Where `pt1`-`pt2` crosses the box: its top, bottom, left, then right side. @see Neighborhood.java:123-146 */
export function intersection(rect: XRectangle2D, pt1: Point2D, pt2: Point2D): Point2D | undefined {
  const topLeft = { x: rect.getMinX(), y: rect.getMinY() };
  const topRight = { x: rect.getMaxX(), y: rect.getMinY() };
  const bottomLeft = { x: rect.getMinX(), y: rect.getMaxY() };
  const bottomRight = { x: rect.getMaxX(), y: rect.getMaxY() };
  return (
    segmentIntersection(topLeft, topRight, pt1, pt2) ??
    segmentIntersection(bottomLeft, bottomRight, pt1, pt2) ??
    segmentIntersection(topLeft, bottomLeft, pt1, pt2) ??
    segmentIntersection(topRight, bottomRight, pt1, pt2)
  );
}

/** The inheritance triangle with its tip at `contact`; answers the middle of its base. @see Neighborhood.java:110-121 */
function drawExtends(ug: UGraphic, contact: Point2D, theta: number): Point2D {
  const poly = new UPolygon(TRIANGLE);
  poly.rotate(theta);
  const translate = new UTranslate(contact.x, contact.y);
  ug.apply(translate).draw(poly);
  // `getTranslated` answers undefined for an undefined point only.
  const p1 = translate.getTranslated(poly.getPoint(1))!;
  const p2 = translate.getTranslated(poly.getPoint(2))!;
  return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
}

/** @see Neighborhood.java:182-189 */
function drawLine(ug: UGraphic, pt1: Point2D, pt2: Point2D): void {
  ug.apply(new UTranslate(pt1.x, pt1.y)).draw(new ULine(pt2.x - pt1.x, pt2.y - pt1.y));
}

export class Neighborhood {
  private readonly leaf: Entity;
  private readonly sametailLinks: readonly Link[];
  private readonly allButSametails: readonly Link[];

  /** @see Neighborhood.java:62-67 (`removeAll` drops every occurrence, by identity here as `Link` has no `equals`) */
  constructor(leaf: Entity, sametailLinks: readonly Link[], all: readonly Link[]) {
    this.leaf = leaf;
    this.sametailLinks = sametailLinks;
    this.allButSametails = all.filter((link) => !sametailLinks.includes(link));
  }

  getLeaf(): Entity {
    return this.leaf;
  }

  getSametailLinks(): readonly Link[] {
    return this.sametailLinks;
  }

  getAllButSametails(): readonly Link[] {
    return this.allButSametails;
  }

  /**
   * The grouped links' distinct contact points in `HashSet` order. A grouped link graphviz lost has none, which upstream
   * dereferences in `intersection` (`:80, 151`). @see Neighborhood.java:70-75
   */
  private contactPoints(bibliotekon: ContactLines): readonly Point2D[] {
    const points = this.sametailLinks.map((link) => {
      const contact = bibliotekon.getLine(link).getStartContactPoint();
      if (contact === undefined)
        throw new NullPointerException(
          `Cannot draw grouped inheritance: no route was found for the link ${link.getEntity2().getName()} -> ${link.getEntity1().getName()}`,
        );
      return contact;
    });
    return javaHashSetOrder(points, hashCodeOf, (a, b) => a.x === b.x && a.y === b.y);
  }

  /**
   * @param shapeDim the leaf's own box, standing at (`minX`, `minY`)
   * @see Neighborhood.java:69-108
   */
  drawU(ug: UGraphic, minX: number, minY: number, bibliotekon: ContactLines, shapeDim: XDimension2D): void {
    const rect = new XRectangle2D(minX, minY, shapeDim.getWidth(), shapeDim.getHeight());
    const center = { x: rect.getCenterX(), y: rect.getCenterY() };
    for (const pt of this.contactPoints(bibliotekon)) {
      const inter = intersection(rect, center, pt);
      if (inter === undefined) continue;

      const theta = Math.atan2(center.x - pt.x, -(center.y - pt.y));
      drawLine(ug, drawExtends(ug, inter, theta), pt);
    }

    for (const link of this.allButSametails) {
      const line = bibliotekon.getLine(link);
      const contact = link.getEntity1() === this.leaf ? line.getStartContactPoint() : line.getEndContactPoint();
      if (contact === undefined) continue;

      const inter = intersection(rect, center, contact);
      if (inter !== undefined) drawLine(ug, inter, contact);
    }
  }
}
