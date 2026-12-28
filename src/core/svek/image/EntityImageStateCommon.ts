/**
 * `EntityImageStateCommon` — what the state box images share: the name block, the url, the `{root, element,
 * stateDiagram, state}` style and its `name`, `description` and `body` zones (each merged with the entity's
 * stereotype), the rounded shape and the border and back colours.
 *
 * Upstream overloads `getStyleStateDescription`: the public static reads the `description` zone, while the protected
 * no-argument instance method that `EntityImageStateEmptyDescription#drawU` calls reads the `name` zone
 * (`EntityImageStateCommon.java:113-116`). The static is {@link getStyleStateDescription} here and the instance
 * method keeps its name on the class.
 *
 * Not ported: `getStraightBorderInset` (`:122-126`), which only `SmetanaEdge.java:374` reads.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageStateCommon.java:61-171
 */
import { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { CreoleMode } from '../../klimt/creole/CreoleMode.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import type { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { URectangle } from '../../klimt/shape/URectangle.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import type { Url } from '../../url/Url.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { applyBack, applyFore, asPaintColor, type PaintColor } from './leaf-image-support.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { Style } from '../../style/Style.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';

/** @see EntityImageStateCommon.java:63 */
export const STYLE: StyleQuery = StyleQueries.STATEDIAG_STATE;

/** `styleBuilder.getMergedStyle(query)`; upstream dereferences the result, so none is a `NullPointerException`. */
function merged(styleBuilder: StyleBuilder, query: StyleQuery): Style {
  const style = styleBuilder.getMergedStyle(query);
  if (style === undefined) throw new Error('NullPointerException: no state style merged');
  return style;
}

/** @see EntityImageStateCommon.java:91-94 */
export function getStyleStateName(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.add('name').withStereotype(stereotype));
}

/** @see EntityImageStateCommon.java:96-98 */
export function getStyleStateDescription(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.add('description').withStereotype(stereotype));
}

/** @see EntityImageStateCommon.java:100-102 */
export function getStyleState(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.withStereotype(stereotype));
}

/** @see EntityImageStateCommon.java:104-106 */
export function getStyleStateBody(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.add('body').withStereotype(stereotype));
}

/**
 * The protected instance `getStyleStateDescription()`, for the state engine's own drawing until it retires (#303).
 * @see EntityImageStateCommon.java:113-116
 */
export function getStyleStateDescriptionOfImage(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.add('name').withStereotype(stereotype));
}

/** @see EntityImageStateCommon.java:61 */
export abstract class EntityImageStateCommon extends AbstractEntityImage {
  /** @see EntityImageStateCommon.java:65-68 */
  protected readonly name: TextBlock;
  protected readonly url: Url | undefined;
  protected readonly lineConfig: Entity;

  /** @see EntityImageStateCommon.java:70-82 */
  constructor(entity: Entity, skinParam: LeafImageSkinParam) {
    super(entity, skinParam);
    this.lineConfig = entity;

    const builder = skinParam.getCurrentStyleBuilder();
    const nameFc = getStyleStateName(entity.getStereotype(), builder).getFontConfiguration(
      skinParam.getIHtmlColorSet(),
      entity.getColors(),
    );
    const horizontalAlignment = getStyleState(entity.getStereotype(), builder).getHorizontalAlignment();
    this.name = entity
      .getDisplay()
      .create8(
        { fontConfiguration: bridgeFontConfiguration(nameFc), spriteContainer: skinParam, atomOps: skinParam.atomOps },
        horizontalAlignment ?? HorizontalAlignment.LEFT,
        CreoleMode.FULL,
        this.getStyleState().wrapWidth(),
      );
    this.url = entity.getUrl99();
  }

  /** @see EntityImageStateCommon.java:84-87 */
  override getStyleQuery(): StyleQuery {
    return STYLE;
  }

  /** @see EntityImageStateCommon.java:108-110 */
  protected getStyleState(): Style {
    return getStyleState(this.getEntity().getStereotype(), this.getSkinParam().getCurrentStyleBuilder());
  }

  /** Despite its name it merges the `name` zone. @see EntityImageStateCommon.java:112-115 */
  protected getStyleStateDescription(): Style {
    return merged(
      this.getSkinParam().getCurrentStyleBuilder(),
      STYLE.add('name').withStereotype(this.getEntity().getStereotype()),
    );
  }

  /** @see EntityImageStateCommon.java:117-119 */
  getShapeType(): ShapeType {
    return ShapeType.ROUND_RECTANGLE;
  }

  /** @see EntityImageStateCommon.java:128-137 */
  protected getShape(dimTotal: XDimension2D): URectangle {
    const corner = this.getStyleState().value('RoundCorner').asDouble();
    const deltaShadow = this.getStyleState().getShadowing();

    const rect = URectangle.build(dimTotal.getWidth(), dimTotal.getHeight()).rounded(corner);
    rect.setDeltaShadow(deltaShadow);
    return rect;
  }

  /** The border, then the entity's own BACK colour or `style`'s. @see EntityImageStateCommon.java:139-152 */
  protected applyColor(ug: UGraphic, style: Style): UGraphic {
    const own = this.lineConfig.getColors().getColor(ColorType.BACK);
    const backcolor = own ?? style.value('BackGroundColor').asColor(this.getSkinParam().getIHtmlColorSet());
    return applyBack(applyFore(ug, this.getBorderColor()), asPaintColor(backcolor));
  }

  /** @see EntityImageStateCommon.java:154-159 */
  protected getBorderColor(): PaintColor {
    const own = this.lineConfig.getColors().getColor(ColorType.LINE);
    return asPaintColor(own ?? this.getStyleState().value('LineColor').asColor(this.getSkinParam().getIHtmlColorSet()));
  }
}
