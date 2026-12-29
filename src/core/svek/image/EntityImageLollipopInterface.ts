/**
 * `EntityImageLollipopInterface` — the `()` interface of a class diagram: a fixed circle in an `entity` group, full for
 * a provided interface and the half facing its link for a required one, with the label centred under it and outside
 * the group. The label reserves nothing: the node is the circle alone.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageLollipopInterface.java:62-142
 */
import type { Entity } from '../../abel/Entity.js';
import { fontConfigurationOf } from '../../abel/entity-state-description.js';
import { LeafType } from '../../abel/LeafType.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { UEllipse } from '../../klimt/shape/UEllipse.js';
import type { UGraphic, UGraphicWithUrl } from '../../klimt/UGraphic.js';
import { UStroke } from '../../klimt/UStroke.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import type { Url } from '../../url/Url.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { applyBack, applyFore, entityGroup, inGroup, mergedStyleOf, styleColor } from './leaf-image-support.js';

/** @see EntityImageLollipopInterface.java:64 */
const SIZE = 10;
/** `getUStroke`. @see EntityImageLollipopInterface.java:73-75 */
const THICKNESS = 1.5;
/** The extent of a required interface's arc, in degrees. @see EntityImageLollipopInterface.java:102 */
const HALF_EXTENT = 180;

/** @see EntityImageLollipopInterface.java:62 */
export class EntityImageLollipopInterface extends AbstractEntityImage {
  private readonly desc: TextBlock;
  private readonly url: Url | undefined;
  /** Java's field default until a link reports its angle. @see EntityImageLollipopInterface.java:136 */
  private angle = 0;

  /** @see EntityImageLollipopInterface.java:77-86 */
  constructor(entity: Entity, skinParam: LeafImageSkinParam) {
    super(entity, skinParam);
    const style = mergedStyleOf(this.getStyleQuery(), skinParam.getCurrentStyleBuilder());
    const fontConfiguration = fontConfigurationOf(skinParam, style);
    this.desc = entity
      .getDisplay()
      .create(
        { fontConfiguration, spriteContainer: skinParam, atomOps: skinParam.atomOps },
        HorizontalAlignment.CENTER,
      );
    this.url = entity.getUrl99();
  }

  /** @see EntityImageLollipopInterface.java:68-71 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.CIRCLE.add(this.getStyleName()).withStereotype(this.getStereo());
  }

  /** @see EntityImageLollipopInterface.java:88-91 */
  protected calculateDimensionSlow(_stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(SIZE, SIZE);
  }

  /** A required interface is an arc and casts no shadow. @see EntityImageLollipopInterface.java:100-107 */
  private circle(shadow: number): UEllipse {
    if (this.getEntity().getLeafType() === LeafType.LOLLIPOP_HALF)
      return new UEllipse(SIZE, SIZE, this.angle - 90, HALF_EXTENT);
    const circle = UEllipse.build(SIZE, SIZE);
    if (this.getSkinParam().shadowing(this.getEntity().getStereotype())) circle.setDeltaShadow(shadow);
    return circle;
  }

  /** @see EntityImageLollipopInterface.java:93-134 */
  drawU(ug: UGraphic): void {
    const skinParam = this.getSkinParam();
    const style = mergedStyleOf(this.getStyleQuery(), skinParam.getCurrentStyleBuilder());
    const set = skinParam.getIHtmlColorSet();
    const backgroundColor = styleColor(style, 'BackGroundColor', set);
    const borderColor = styleColor(style, 'LineColor', set);
    const circle = this.circle(style.getShadowing());

    const drawn = applyFore(applyBack(ug, backgroundColor), borderColor);
    const withUrl = drawn as UGraphicWithUrl<Url>;
    if (this.url !== undefined) withUrl.startUrl?.(this.url);

    inGroup(drawn, entityGroup(this.getEntity(), 'entity', true), () =>
      drawn.apply(UStroke.withThickness(THICKNESS)).draw(circle),
    );

    const widthDesc = this.desc.calculateDimension(drawn.getStringBounder()).getWidth();
    // `SIZE / 2` is Java's integer division of an even constant.
    const x = SIZE / 2 - widthDesc / 2;
    const y = SIZE;
    this.desc.drawU(drawn.apply(new UTranslate(x, y)));
    if (this.url !== undefined) withUrl.closeUrl?.();
  }

  /** @see EntityImageLollipopInterface.java:136-138 */
  getShapeType(): ShapeType {
    return ShapeType.CIRCLE;
  }

  /** The last call wins. @see EntityImageLollipopInterface.java:142-144 */
  addImpact(angle: number): void {
    this.angle = 180 - (angle * 180) / Math.PI;
  }
}
