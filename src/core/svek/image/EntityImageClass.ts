/**
 * `EntityImageClass` — a class-like leaf: its header over its body, in a box whose header may have a fill of its own.
 *
 * `getStraightBorderInset` is not ported: only `SmetanaEdge.java:374` reads it. `withCommentAndCodeLine` on the box is
 * not either: `DriverRectangleSvg.java:71` passes neither value on.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClass.java:74-282
 */
import { ColorType } from '../../abel/ColorType.js';
import { Direction } from '../../abel/Direction.js';
import type { Entity } from '../../abel/Entity.js';
import { EntityPortion } from '../../abel/EntityPortion.js';
import type { PortionShower } from '../../cucadiagram/PortionShower.js';
import type { Stencil } from '../../klimt/creole/Stencil.js';
import { UGraphicStencil } from '../../klimt/drawing/UGraphicStencil.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { XRectangle2D } from '../../klimt/geom/XRectangle2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { UComment } from '../../klimt/shape/UComment.js';
import { URectangle } from '../../klimt/shape/URectangle.js';
import type { UGraphic, UGraphicWithUrl } from '../../klimt/UGraphic.js';
import type { UStroke } from '../../klimt/UStroke.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import { checkedStyleBuilder } from '../../style/checked-style-builder.js';
import type { Style } from '../../style/Style.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import type { Url } from '../../url/Url.js';
import { Ports } from '../Ports.js';
import { ShapeType } from '../ShapeType.js';
import type { WithPorts } from '../WithPorts.js';
import { AbstractEntityImage } from './AbstractEntityImage.js';
import { EntityImageClassHeader, type ClassImageSkinParam } from './EntityImageClassHeader.js';
import { getStyle, getStyleHeader } from './EntityImageClassStyle.js';
import type { Margins } from './EntityImageDescriptionSupport.js';
import { entityBodyStyle } from './entity-body-style.js';
import { ownColorOf } from './leaf-entity-params.js';
import {
  applyBack,
  applyFore,
  entityGroup,
  hcolorEquals,
  inGroup,
  styleColor,
  type PaintColor,
} from './leaf-image-support.js';

/** `getKalWidth() * 1.3`. @see EntityImageClass.java:113 */
const KAL_WIDTH_FACTOR = 1.3;
/** `HColors.none()`, as a paint. */
const NO_COLOR = 'none';

/** What the body block may answer beyond a `TextBlock`. */
type BodyBlock = TextBlock &
  Partial<WithPorts> & { getInnerPosition?(member: string, stringBounder: StringBounder): XRectangle2D | undefined };

/** The colours and stroke `drawInternal` reads. @see EntityImageClass.java:192-215 */
interface ClassPaint {
  readonly borderColor: PaintColor;
  readonly headerBackcolor: PaintColor;
  /** Upstream compares `backcolor` with itself: the entity names a back colour and no header colour. */
  readonly headerIsBack: boolean;
  readonly backcolor: PaintColor;
  readonly stroke: UStroke;
  readonly shadow: number;
}

/** @see EntityImageClass.java:74 */
export class EntityImageClass extends AbstractEntityImage implements Stencil, WithPorts {
  private readonly body: BodyBlock | null;
  private readonly header: EntityImageClassHeader;
  private readonly url: Url | undefined;
  private readonly roundCorner: number;
  private readonly classSkinParam: ClassImageSkinParam;

  /** @see EntityImageClass.java:84-98 */
  constructor(entity: Entity, skinParam: ClassImageSkinParam, portionShower: PortionShower) {
    super(entity, skinParam);
    this.classSkinParam = skinParam;
    const style = this.getStyle();
    this.roundCorner = style.value('RoundCorner').asDouble();

    const showMethods = portionShower.showPortion(EntityPortion.METHOD, entity);
    const showFields = portionShower.showPortion(EntityPortion.FIELD, entity);
    // Upstream passes `null` for the font and no branch of `getBody` reads it (BodierLikeClassOrObject.java:208-250).
    const font = style.getFontConfiguration(skinParam.getIHtmlColorSet());
    this.body = entity
      .getBodier()
      .getBody(
        skinParam,
        showMethods,
        showFields,
        entity.getStereotype(),
        entityBodyStyle(style, entity, skinParam),
        font,
      );

    this.header = new EntityImageClassHeader(entity, skinParam, portionShower);
    this.url = entity.getUrl99();
  }

  /** @see EntityImageClass.java:100-115 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    const dimHeader = this.header.calculateDimension(stringBounder);
    const dimBody = this.body === null ? new XDimension2D(0, 0) : this.body.calculateDimension(stringBounder);
    let width = Math.max(dimBody.getWidth(), dimHeader.getWidth());
    const minClassWidth = this.getStyle().value('MinimumWidth').asDouble();
    if (width < minClassWidth) width = minClassWidth;

    const paramSameClassWidth = this.classSkinParam.getParamSameClassWidth();
    if (width < paramSameClassWidth) width = paramSameClassWidth;

    const height = dimBody.getHeight() + dimHeader.getHeight();
    return new XDimension2D(Math.max(width, this.getKalWidth() * KAL_WIDTH_FACTOR), height);
  }

  /** @see EntityImageClass.java:117-128 */
  private getKalWidth(): number {
    const widthOf = (side: Direction): number =>
      this.getEntity()
        .getKals(side)
        .reduce((sum, kal) => sum + kal.getDimension().getWidth(), 0);
    return Math.max(widthOf(Direction.UP), widthOf(Direction.DOWN));
  }

  /** @see EntityImageClass.java:130-139 */
  getInnerPosition(member: string, stringBounder: StringBounder): XRectangle2D | undefined {
    const result = this.body?.getInnerPosition?.(member, stringBounder);
    if (result === undefined) return undefined;

    const dimHeader = this.header.calculateDimension(stringBounder);
    return UTranslate.dy(dimHeader.getHeight()).apply(result);
  }

  /** @see EntityImageClass.java:141-159 */
  drawU(ug: UGraphic): void {
    const entity = this.getEntity();
    ug.draw(new UComment(`class ${entity.getName()}`));
    if (this.url !== undefined) (ug as UGraphicWithUrl<Url>).startUrl?.(this.url);

    inGroup(ug, entityGroup(entity, 'entity', true), () => this.drawInternal(ug));

    if (this.url !== undefined) (ug as UGraphicWithUrl<Url>).closeUrl?.();
  }

  /** @see EntityImageClass.java:161-164 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.CLASSDIAG_CLASS;
  }

  /** On the entity's own builder. @see EntityImageClass.java:166-170 */
  private getStyle(): Style {
    const entity = this.getEntity();
    const style = getStyle(
      checkedStyleBuilder(entity.getCurrentStyleBuilder()),
      entity.getStereotype(),
      entity.getStereostyles(),
    );
    if (style === undefined) throw new Error('NullPointerException: no merged style for the class');
    return style;
  }

  /** @see EntityImageClass.java:172-176 */
  private getStyleHeader(): Style {
    const entity = this.getEntity();
    const style = getStyleHeader(
      checkedStyleBuilder(entity.getCurrentStyleBuilder()),
      entity.getStereotype(),
      entity.getStereostyles(),
    );
    if (style === undefined) throw new Error('NullPointerException: no merged style for the class header');
    return style;
  }

  /** The colours `drawInternal` resolves before it draws. @see EntityImageClass.java:192-215 */
  private paintOf(): ClassPaint {
    const entity = this.getEntity();
    const set = this.getSkinParam().getIHtmlColorSet();
    const style = this.getStyle();
    const ownBack = ownColorOf(entity, ColorType.BACK);
    const ownHeader = ownColorOf(entity, ColorType.HEADER);
    return {
      borderColor: ownColorOf(entity, ColorType.LINE) ?? styleColor(style, 'LineColor', set),
      headerBackcolor: ownHeader ?? ownBack ?? styleColor(this.getStyleHeader(), 'BackGroundColor', set),
      // `headerBackcolor = backcolor` (java:201-204): the one object, equal to itself whatever its class.
      headerIsBack: ownHeader === undefined && ownBack !== undefined,
      backcolor: ownBack ?? styleColor(style, 'BackGroundColor', set),
      stroke: style.getStroke(entity.getColors()),
      shadow: style.getShadowing(),
    };
  }

  /** @see EntityImageClass.java:178-243 */
  private drawInternal(ug0: UGraphic): void {
    const stringBounder = ug0.getStringBounder();
    const dimTotal = this.calculateDimension(stringBounder);
    const dimHeader = this.header.calculateDimension(stringBounder);

    const widthTotal = dimTotal.getWidth();
    const rect = URectangle.build(widthTotal, dimTotal.getHeight()).rounded(this.roundCorner);
    const { borderColor, headerBackcolor, headerIsBack, backcolor, stroke, shadow } = this.paintOf();
    rect.setDeltaShadow(shadow);

    const ug = applyBack(applyFore(ug0, borderColor), backcolor);

    let ugHeader = ug;
    const ownHeader = !hcolorEquals(backcolor, headerBackcolor, headerIsBack);
    if (this.roundCorner === 0 && ownHeader) {
      ug.apply(stroke).draw(rect);
      const rect2 = URectangle.build(widthTotal, dimHeader.getHeight());
      rect2.setDeltaShadow(0);
      ugHeader = applyBack(ugHeader, headerBackcolor);
      ugHeader.apply(stroke).draw(rect2);
    } else if (this.roundCorner !== 0 && ownHeader) {
      ug.apply(stroke).draw(rect);
      const rect2 = URectangle.build(widthTotal, dimHeader.getHeight()).rounded(this.roundCorner);
      const rect3 = URectangle.build(widthTotal, this.roundCorner / 2);
      rect2.setDeltaShadow(0);
      rect3.setDeltaShadow(0);
      ugHeader = applyFore(applyBack(ugHeader, headerBackcolor), headerBackcolor);
      ugHeader.apply(stroke).draw(rect2);
      ugHeader
        .apply(stroke)
        .apply(UTranslate.dy(dimHeader.getHeight() - rect3.getHeight()))
        .draw(rect3);
      rect.setDeltaShadow(0);
      applyBack(ug.apply(stroke), NO_COLOR).draw(rect);
    } else {
      ug.apply(stroke).draw(rect);
    }
    this.header.drawU(ugHeader, dimTotal.getWidth(), dimHeader.getHeight());

    if (this.body !== null) {
      const ug2 = UGraphicStencil.create(ug, this, stroke);
      this.body.drawU(ug2.apply(UTranslate.dy(dimHeader.getHeight())));
    }
  }

  /** @see EntityImageClass.java:245-251 */
  getPorts(stringBounder: StringBounder): Ports {
    const dimHeader = this.header.calculateDimension(stringBounder);
    if (this.body !== null && typeof this.body.getPorts === 'function')
      return this.body.getPorts(stringBounder).translateY(dimHeader.getHeight());
    return new Ports();
  }

  /** @see EntityImageClass.java:253-258 */
  getShapeType(): ShapeType {
    if (this.getEntity().getPortShortNames().size > 0) return ShapeType.RECTANGLE_HTML_FOR_PORTS;
    return ShapeType.RECTANGLE;
  }

  /** @see EntityImageClass.java:269-272 */
  override getShield(_stringBounder: unknown): Margins {
    return this.getEntity().getMargins();
  }

  /** @see EntityImageClass.java:274-276 */
  getStartingX(_stringBounder: StringBounder, _y: number): number {
    return 0;
  }

  /** @see EntityImageClass.java:278-280 */
  getEndingX(stringBounder: StringBounder, _y: number): number {
    return this.calculateDimension(stringBounder).getWidth();
  }
}
