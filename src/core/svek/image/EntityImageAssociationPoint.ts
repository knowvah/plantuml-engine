/**
 * `EntityImageAssociationPoint` — the point where the link of an association class (`(A, B) .. C`) meets the
 * association: a bare ellipse filled with its own line colour, in no group.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageAssociationPoint.java:53-86
 */
import { CopyForegroundColorToBackgroundColor } from '../../klimt/CopyForegroundColorToBackgroundColor.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import { UEllipse } from '../../klimt/shape/UEllipse.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage } from './AbstractEntityImage.js';
import { applyFore, mergedStyleOf, styleColor } from './leaf-image-support.js';

/** @see EntityImageAssociationPoint.java:55 */
const SIZE = 4;

/** @see EntityImageAssociationPoint.java:53 */
export class EntityImageAssociationPoint extends AbstractEntityImage {
  /** @see EntityImageAssociationPoint.java:61-64 */
  protected calculateDimensionSlow(_stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(SIZE, SIZE);
  }

  /** @see EntityImageAssociationPoint.java:66-69 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.CLASSDIAG_ARROW.withStereotype(this.getStereo());
  }

  /** @see EntityImageAssociationPoint.java:76-81 */
  drawU(ug: UGraphic): void {
    const circle = UEllipse.build(SIZE, SIZE);
    const skinParam = this.getSkinParam();
    const style = mergedStyleOf(this.getStyleQuery(), skinParam.getCurrentStyleBuilder());
    const color = styleColor(style, 'LineColor', skinParam.getIHtmlColorSet());
    applyFore(ug, color).apply(new CopyForegroundColorToBackgroundColor()).draw(circle);
  }

  /** @see EntityImageAssociationPoint.java:83-85 */
  getShapeType(): ShapeType {
    return ShapeType.CIRCLE;
  }
}
