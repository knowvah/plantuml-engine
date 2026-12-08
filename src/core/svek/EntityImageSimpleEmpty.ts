/**
 * `GraphvizImageBuilder.EntityImageSimpleEmpty`: what `buildImage` returns for a pass with no entity, no group and
 * no link: a 10x10 block that draws nothing.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:150-200
 */
import type { IEntityImage } from '../abel/IEntityImage.js';
import type { HColor } from '../abel/Colors.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../klimt/geom/MagneticBorderNone.js';
import { XDimension2D } from '../klimt/geom/XDimension2D.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { Margins } from './image/EntityImageDescriptionSupport.js';
import { ShapeType } from './ShapeType.js';

/** `new XDimension2D(10, 10)`. @see GraphvizImageBuilder.java:171-173 */
export const SIMPLE_EMPTY_SIZE = 10;

/** @see GraphvizImageBuilder.java:150 */
export class EntityImageSimpleEmpty implements IEntityImage {
  readonly __iEntityImageBrand?: never;
  private readonly backColor: HColor;

  /** @see GraphvizImageBuilder.java:154-156 */
  constructor(backColor: HColor) {
    this.backColor = backColor;
  }

  /** @see GraphvizImageBuilder.java:158-160 */
  isHidden(): boolean {
    return false;
  }

  /** @see GraphvizImageBuilder.java:162-164 */
  getBackcolor(): HColor {
    return this.backColor;
  }

  /** @see GraphvizImageBuilder.java:168-171 */
  calculateDimension(_stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(SIMPLE_EMPTY_SIZE, SIMPLE_EMPTY_SIZE);
  }

  /** @see GraphvizImageBuilder.java:181-182 */
  drawU(_ug: UGraphic): void {}

  /** @see GraphvizImageBuilder.java:184-186 */
  getShapeType(): ShapeType {
    return ShapeType.RECTANGLE;
  }

  /** @see GraphvizImageBuilder.java:188-190 */
  getShield(_stringBounder: StringBounder): Margins {
    return Margins.NONE;
  }

  /** @see GraphvizImageBuilder.java:192-194 */
  getOverscanX(_stringBounder: StringBounder): number {
    return 0;
  }

  /** @see GraphvizImageBuilder.java:196-199 */
  getMagneticBorder(): MagneticBorder {
    return new MagneticBorderNone();
  }
}
