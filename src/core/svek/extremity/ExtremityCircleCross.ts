/**
 * `ExtremityCircleCross`: a crossed circle of radius 7 centred on the path end, filled with the diagram background
 * and stroked 1.5 wide; its two diagonals in the line's own stroke. Drawn by a state `x-->` link's tail.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/extremity/ExtremityCircleCross.java
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/extremity/ExtremityFactoryCircleCross.java
 */
import { Back } from '../../klimt/Back.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { UStroke } from '../../klimt/UStroke.js';
import { UTranslate, type Point2D } from '../../klimt/UTranslate.js';
import { UEllipse } from '../../klimt/shape/UEllipse.js';
import { ULine } from '../../klimt/shape/ULine.js';
import type { Paint } from '../../paint.js';
import { Extremity } from './Extremity.js';
import type { ExtremityFactory } from './ExtremityFactory.js';
import type { Side } from './Side.js';

/** @see ExtremityCircleCross.java:51 */
const RADIUS = 7;
/** @see ExtremityCircleCross.java:68 */
const CIRCLE_THICKNESS = 1.5;

export class ExtremityCircleCross extends Extremity {
  private readonly px: number;
  private readonly py: number;
  private readonly dest: Point2D;
  private readonly backgroundColor: Paint;

  constructor(p1: Point2D, backgroundColor: Paint) {
    super();
    this.px = p1.x - RADIUS;
    this.py = p1.y - RADIUS;
    this.dest = { x: p1.x, y: p1.y };
    this.backgroundColor = backgroundColor;
  }

  /** @see ExtremityCircleCross.java:66-72 */
  drawU(ug0: UGraphic): void {
    const ug = ug0.apply(new Back(this.backgroundColor));
    ug.apply(UStroke.withThickness(CIRCLE_THICKNESS))
      .apply(new UTranslate(this.dest.x - RADIUS, this.dest.y - RADIUS))
      .draw(UEllipse.build(RADIUS * 2, RADIUS * 2));
    drawLine(ug, this.pointOnCircle(Math.PI / 4), this.pointOnCircle(Math.PI + Math.PI / 4));
    drawLine(ug, this.pointOnCircle(-Math.PI / 4), this.pointOnCircle(Math.PI - Math.PI / 4));
  }

  /** @see ExtremityCircleCross.java:74-78 */
  private pointOnCircle(angle: number): Point2D {
    return { x: this.px + RADIUS + RADIUS * Math.cos(angle), y: this.py + RADIUS + RADIUS * Math.sin(angle) };
  }
}

/** @see ExtremityCircleCross.java:80-84 */
function drawLine(ug: UGraphic, p1: Point2D, p2: Point2D): void {
  ug.apply(new UTranslate(p1.x, p1.y)).draw(new ULine(p2.x - p1.x, p2.y - p1.y));
}

export class ExtremityFactoryCircleCross implements ExtremityFactory {
  private readonly backgroundColor: Paint;

  constructor(backgroundColor: Paint) {
    this.backgroundColor = backgroundColor;
  }

  /** @see ExtremityFactoryCircleCross.java:58-60 */
  createUDrawable(p0: Point2D, _angle: number, _side: Side | null): ExtremityCircleCross {
    return new ExtremityCircleCross(p0, this.backgroundColor);
  }
}
