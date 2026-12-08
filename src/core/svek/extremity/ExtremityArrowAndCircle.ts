/**
 * `ExtremityArrowAndCircle`: the plain arrow polygon drawn `radius` (5) back from the path end, and a circle of that
 * radius on the end, filled with the diagram background and stroked 1.5 wide. Drawn by a state `-->o` link's head;
 * its decoration length is `Extremity`'s default 8.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/extremity/ExtremityArrowAndCircle.java
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/extremity/ExtremityFactoryArrowAndCircle.java
 */
import { Back } from '../../klimt/Back.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { UStroke } from '../../klimt/UStroke.js';
import { UTranslate, type Point2D } from '../../klimt/UTranslate.js';
import { UEllipse } from '../../klimt/shape/UEllipse.js';
import { UPolygon } from '../../klimt/shape/UPolygon.js';
import type { Paint } from '../../paint.js';
import { Extremity } from './Extremity.js';
import type { ExtremityFactory } from './ExtremityFactory.js';
import { rotateAndTranslate } from './rotate-point.js';
import type { Side } from './Side.js';

/** @see ExtremityArrowAndCircle.java:52 */
const RADIUS = 5;
/** @see ExtremityArrowAndCircle.java:65-69 */
const X_WING = 9;
const Y_APERTURE = 4;
const X_CONTACT = 5;
/** @see ExtremityArrowAndCircle.java:80 */
const CIRCLE_THICKNESS = 1.5;

export class ExtremityArrowAndCircle extends Extremity {
  private readonly polygon: UPolygon;
  private readonly dest: Point2D;
  private readonly backgroundColor: Paint;

  /** @see ExtremityArrowAndCircle.java:60-76 */
  constructor(p1: Point2D, angleIn: number, backgroundColor: Paint) {
    super();
    const angle = this.manageround(angleIn);
    this.backgroundColor = backgroundColor;
    this.dest = { x: p1.x, y: p1.y };
    const local: Point2D[] = [
      { x: 0, y: 0 },
      { x: -X_WING, y: -Y_APERTURE },
      { x: -X_CONTACT, y: 0 },
      { x: -X_WING, y: Y_APERTURE },
      { x: 0, y: 0 },
    ];
    const at = { x: p1.x + RADIUS * Math.sin(angle), y: p1.y - RADIUS * Math.cos(angle) };
    this.polygon = new UPolygon(local.map((pt) => rotateAndTranslate(pt, angle + Math.PI / 2, at)));
  }

  /** `ug.apply(HColors.changeBack(ug))`: the polygon is filled with the line's colour. @see ExtremityArrowAndCircle.java:78-83 */
  drawU(ug: UGraphic): void {
    ug.apply(new Back(ug.getParam().getColor())).draw(this.polygon);
    ug.apply(UStroke.withThickness(CIRCLE_THICKNESS))
      .apply(new Back(this.backgroundColor))
      .apply(new UTranslate(this.dest.x - RADIUS, this.dest.y - RADIUS))
      .draw(UEllipse.build(RADIUS * 2, RADIUS * 2));
  }
}

export class ExtremityFactoryArrowAndCircle implements ExtremityFactory {
  private readonly backgroundColor: Paint;

  constructor(backgroundColor: Paint) {
    this.backgroundColor = backgroundColor;
  }

  /** @see ExtremityFactoryArrowAndCircle.java:58-60 */
  createUDrawable(p0: Point2D, angle: number, _side: Side | null): ExtremityArrowAndCircle {
    return new ExtremityArrowAndCircle(p0, angle - Math.PI / 2, this.backgroundColor);
  }
}
