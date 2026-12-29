/**
 * `EntityImageAssociation` — the diamond of an n-ary association (`<> X`): a bare polygon, in no group, whose name is
 * never drawn.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageAssociation.java:53-97
 */
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import { UPolygon } from '../../klimt/shape/UPolygon.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage } from './AbstractEntityImage.js';
import { applyBack, applyFore, mergedStyleOf, styleColor } from './leaf-image-support.js';

/** @see EntityImageAssociation.java:55 */
const SIZE = 12;

/** @see EntityImageAssociation.java:53 */
export class EntityImageAssociation extends AbstractEntityImage {
  /** @see EntityImageAssociation.java:61-64 */
  protected calculateDimensionSlow(_stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(SIZE * 2, SIZE * 2);
  }

  /** @see EntityImageAssociation.java:70-73 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.DIAMOND.add(this.getStyleName());
  }

  /** @see EntityImageAssociation.java:75-92 */
  drawU(ug: UGraphic): void {
    const diams = new UPolygon();
    diams.addPoint(SIZE, 0);
    diams.addPoint(SIZE * 2, SIZE);
    diams.addPoint(SIZE, SIZE * 2);
    diams.addPoint(0, SIZE);
    diams.addPoint(SIZE, 0);

    const skinParam = this.getSkinParam();
    const style = mergedStyleOf(this.getStyleQuery(), skinParam.getCurrentStyleBuilder());
    const set = skinParam.getIHtmlColorSet();
    const borderColor = styleColor(style, 'LineColor', set);
    const backgroundColor = styleColor(style, 'BackGroundColor', set);
    const shadow = style.getShadowing();
    const stroke = style.getStroke();

    diams.setDeltaShadow(shadow);
    applyBack(applyFore(ug, borderColor), backgroundColor).apply(stroke).draw(diams);
  }

  /** @see EntityImageAssociation.java:94-96 */
  getShapeType(): ShapeType {
    return ShapeType.DIAMOND;
  }
}
