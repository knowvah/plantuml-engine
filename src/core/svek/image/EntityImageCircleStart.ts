/**
 * `EntityImageCircleStart` — the start leaf of a legacy activity diagram, in a `start_entity` group.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageCircleStart.java:48-92
 */
import type { Entity } from '../../abel/Entity.js';
import { LeafType } from '../../abel/LeafType.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import type { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { CircleStart } from './CircleStart.js';
import { entityGroup, inGroup, mergedStyleOf } from './leaf-image-support.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { StyleQueries } from '../../style/StyleQueries.js';

/** @see EntityImageCircleStart.java:49 */
export class EntityImageCircleStart extends AbstractEntityImage {
  private readonly circle: CircleStart;

  /** `{root, element, <diagram style name>, circle, start}`. @see EntityImageCircleStart.java:51-55 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.CIRCLE_START.add(this.getStyleName()); // EntityImageCircleStart.java:58
  }

  /** A junction pseudostate shares this renderer but draws smaller. @see EntityImageCircleStart.java:61-69 */
  constructor(entity: Entity, skinParam: LeafImageSkinParam) {
    super(entity, skinParam);
    const style = mergedStyleOf(this.getStyleQuery(), skinParam.getCurrentStyleBuilder());
    const junction = entity.getLeafType() === LeafType.JUNCTION;
    this.circle = new CircleStart(skinParam, style, entity.getColors(), junction);
  }

  /** @see EntityImageCircleStart.java:71-74 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    return this.circle.calculateDimension(stringBounder);
  }

  /** @see EntityImageCircleStart.java:76-86 */
  drawU(ug: UGraphic): void {
    inGroup(ug, entityGroup(this.getEntity(), 'start_entity', true), () => this.circle.drawU(ug));
  }

  /** @see EntityImageCircleStart.java:88-90 */
  getShapeType(): ShapeType {
    return ShapeType.CIRCLE;
  }
}
