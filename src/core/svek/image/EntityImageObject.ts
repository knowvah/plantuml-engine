/**
 * `EntityImageObject` — an `object` leaf: its name (underlined under `skinparam style strictuml`) over an optional
 * stereotype, above its fields, in a rounded box. An object with no field keeps an empty compartment under a line.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageObject.java:76-287
 */
import { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { EntityPortion } from '../../abel/EntityPortion.js';
import type { PortionShower } from '../../cucadiagram/PortionShower.js';
import { Display } from '../../klimt/creole/Display.js';
import type { Stencil } from '../../klimt/creole/Stencil.js';
import { UGraphicStencil } from '../../klimt/drawing/UGraphicStencil.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import { PlacementStrategyY1Y2 } from '../../klimt/geom/PlacementStrategyY1Y2.js';
import { ULayoutGroup } from '../../klimt/geom/ULayoutGroup.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { XRectangle2D } from '../../klimt/geom/XRectangle2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { TextBlockLineBefore } from '../../klimt/shape/TextBlockLineBefore.js';
import { TextBlockUtils } from '../../klimt/shape/TextBlockUtils.js';
import { URectangle } from '../../klimt/shape/URectangle.js';
import type { UGraphic, UGraphicWithUrl } from '../../klimt/UGraphic.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { Style } from '../../style/Style.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import type { Url } from '../../url/Url.js';
import { Ports } from '../Ports.js';
import { ShapeType } from '../ShapeType.js';
import type { WithPorts } from '../WithPorts.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { entityBodyStyle } from './entity-body-style.js';
import { ownColorOf, stereoLabelsOf } from './leaf-entity-params.js';
import {
  applyBack,
  applyFore,
  entityGroup,
  hcolorEquals,
  inGroup,
  mergedStyleOf,
  styleColor,
} from './leaf-image-support.js';

/** `private int marginEmptyFieldsOrMethod = 13`. @see EntityImageObject.java:151 */
const MARGIN_EMPTY_FIELDS_OR_METHOD = 13;
/** `private int xMarginCircle = 5`. @see EntityImageObject.java:237 */
const X_MARGIN_CIRCLE = 5;
/** `new TextBlockEmpty(10, 16)`: the compartment of an object with no field. @see EntityImageObject.java:113-114 */
const EMPTY_FIELDS = { width: 10, height: 16 };

/** What the fields block may answer beyond a `TextBlock`. */
type FieldsBlock = TextBlock &
  Partial<WithPorts> & { getInnerPosition?(member: string, stringBounder: StringBounder): XRectangle2D | undefined };

/** @see EntityImageObject.java:76 */
export class EntityImageObject extends AbstractEntityImage implements Stencil, WithPorts {
  private readonly name: TextBlock;
  private readonly stereo: TextBlock | undefined;
  private readonly fields: FieldsBlock;
  private readonly url: Url | undefined;
  private readonly roundCorner: number;
  private readonly showFields: boolean;

  /** @see EntityImageObject.java:90-121 */
  constructor(entity: Entity, skinParam: LeafImageSkinParam, portionShower: PortionShower) {
    super(entity, skinParam);
    const stereotype = entity.getStereotype();
    const style = this.getStyle();
    this.roundCorner = style.value('RoundCorner').asDouble();

    const set = skinParam.getIHtmlColorSet();
    const fcHeader = bridgeFontConfiguration(this.getStyleHeader().getFontConfiguration(set));
    const tmp = this.getUnderlinedName(entity).create(
      { fontConfiguration: fcHeader, spriteContainer: skinParam, atomOps: skinParam.atomOps },
      HorizontalAlignment.CENTER,
    );
    this.name = TextBlockUtils.withMarginQuad(tmp, style.getPadding());

    const labels = stereoLabelsOf(entity, skinParam, portionShower);
    this.stereo =
      labels === undefined || stereotype === undefined
        ? undefined
        : Display.create(labels).create(
            {
              fontConfiguration: this.getStereotypeFontConfiguration(stereotype),
              spriteContainer: skinParam,
              atomOps: skinParam.atomOps,
            },
            HorizontalAlignment.CENTER,
          );

    this.showFields = portionShower.showPortion(EntityPortion.FIELD, entity);
    this.fields = this.fieldsOf(entity, style);
    this.url = entity.getUrl99();
  }

  /** @see EntityImageObject.java:110-116 */
  private fieldsOf(entity: Entity, style: Style): FieldsBlock {
    const bodier = entity.getBodier();
    if (bodier.getFieldsToDisplay().size() === 0 && this.showFields)
      return new TextBlockLineBefore(
        style.value('LineThickness').asDouble(),
        TextBlockUtils.empty(EMPTY_FIELDS.width, EMPTY_FIELDS.height),
      );
    const skinParam = this.getSkinParam();
    const bodyStyle = entityBodyStyle(style, entity, skinParam);
    // Upstream passes `null` for the font and no branch of `getBody` reads it (BodierLikeClassOrObject.java:208-250).
    const font = style.getFontConfiguration(skinParam.getIHtmlColorSet());
    const body = bodier.getBody(skinParam, false, this.showFields, entity.getStereotype(), bodyStyle, font);
    if (body === null) throw new Error('NullPointerException: an object has no body');
    return body;
  }

  /** @see EntityImageObject.java:123-127 */
  private getStereotypeFontConfiguration(stereotype: Stereotype) {
    const skinParam = this.getSkinParam();
    const styleStereo = mergedStyleOf(
      this.getStyleQuery().add('stereotype').forStereotypeItself(stereotype),
      skinParam.getCurrentStyleBuilder(),
    );
    return bridgeFontConfiguration(styleStereo.getFontConfiguration(skinParam.getIHtmlColorSet()));
  }

  /** @see EntityImageObject.java:129-132 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.OBJECTDIAG_OBJECT;
  }

  /** @see EntityImageObject.java:134-137 */
  private getStyle(): Style {
    return mergedStyleOf(
      this.getStyleQuery().withStereotype(this.getEntity().getStereotype()),
      this.getSkinParam().getCurrentStyleBuilder(),
    );
  }

  /** @see EntityImageObject.java:139-142 */
  private getStyleHeader(): Style {
    return mergedStyleOf(
      StyleQueries.OBJECTDIAG_OBJECT_HEADER.withStereotype(this.getEntity().getStereotype()),
      this.getSkinParam().getCurrentStyleBuilder(),
    );
  }

  /** @see EntityImageObject.java:144-149 */
  private getUnderlinedName(entity: Entity): Display {
    if (this.getSkinParam().strictUmlStyle()) return entity.getDisplay().underlinedName();
    return entity.getDisplay();
  }

  /** @see EntityImageObject.java:153-164 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    const dimTitle = this.getTitleDimension(stringBounder);
    const dimFields = this.fields.calculateDimension(stringBounder);
    let width = Math.max(dimFields.getWidth(), dimTitle.getWidth() + 2 * X_MARGIN_CIRCLE);
    const minClassWidth = this.getStyle().value('MinimumWidth').asDouble();
    if (width < minClassWidth) width = minClassWidth;

    const height = this.getMethodOrFieldHeight(dimFields) + dimTitle.getHeight();
    return new XDimension2D(width, height);
  }

  /** @see EntityImageObject.java:166-218 */
  drawU(ug0: UGraphic): void {
    const stringBounder = ug0.getStringBounder();
    const dimTotal = this.calculateDimension(stringBounder);
    const dimTitle = this.getTitleDimension(stringBounder);
    const entity = this.getEntity();
    const set = this.getSkinParam().getIHtmlColorSet();

    const widthTotal = dimTotal.getWidth();
    const rect = URectangle.build(widthTotal, dimTotal.getHeight()).rounded(this.roundCorner);

    const style = this.getStyle();
    const borderColor = styleColor(style, 'LineColor', set);
    const ownBack = ownColorOf(entity, ColorType.BACK);
    const ownHeader = ownColorOf(entity, ColorType.HEADER);
    const headerBackcolor = ownHeader ?? ownBack ?? styleColor(this.getStyleHeader(), 'BackGroundColor', set);
    // `headerBackcolor = backcolor`: the one object, equal to itself whatever its class.
    const headerIsBack = ownHeader === undefined && ownBack !== undefined;
    const backcolor = ownBack ?? styleColor(style, 'BackGroundColor', set);

    rect.setDeltaShadow(style.getShadowing());
    const stroke = style.getStroke();
    const ug = applyBack(applyFore(ug0, borderColor), backcolor);

    if (this.url !== undefined) (ug as UGraphicWithUrl<Url>).startUrl?.(this.url);
    inGroup(ug, entityGroup(entity, 'entity', true), () => {
      ug.apply(stroke).draw(rect);

      if (!hcolorEquals(backcolor, headerBackcolor, headerIsBack)) {
        const rect2 = URectangle.build(widthTotal, dimTitle.getHeight()).halfRounded(this.roundCorner);
        applyBack(ug, headerBackcolor).apply(stroke).draw(rect2);
      }

      this.getLayout(stringBounder).drawU(ug, widthTotal, dimTitle.getHeight());

      const ug2 = UGraphicStencil.create(ug, this, stroke);
      this.fields.drawU(ug2.apply(UTranslate.dy(dimTitle.getHeight())));

      // The link closes before the group does (EntityImageObject.java:214-217).
      if (this.url !== undefined) (ug as UGraphicWithUrl<Url>).closeUrl?.();
    });
  }

  /** @see EntityImageObject.java:220-227 */
  private getLayout(stringBounder: StringBounder): ULayoutGroup {
    const header = new ULayoutGroup(new PlacementStrategyY1Y2(stringBounder));
    if (this.stereo !== undefined) header.add(this.stereo);
    header.add(this.name);
    return header;
  }

  /** @see EntityImageObject.java:229-235 */
  private getMethodOrFieldHeight(dim: XDimension2D): number {
    const fieldsHeight = dim.getHeight();
    if (fieldsHeight === 0 && this.showFields) return MARGIN_EMPTY_FIELDS_OR_METHOD;
    return fieldsHeight;
  }

  /** `getNameAndSteretypeDimension`. @see EntityImageObject.java:239-250 */
  private getTitleDimension(stringBounder: StringBounder): XDimension2D {
    const nameDim = this.name.calculateDimension(stringBounder);
    const stereoDim =
      this.stereo === undefined ? new XDimension2D(0, 0) : this.stereo.calculateDimension(stringBounder);
    return new XDimension2D(
      Math.max(nameDim.getWidth(), stereoDim.getWidth()),
      nameDim.getHeight() + stereoDim.getHeight(),
    );
  }

  /** @see EntityImageObject.java:252-257 */
  getShapeType(): ShapeType {
    if (this.getEntity().getPortShortNames().size > 0) return ShapeType.RECTANGLE_HTML_FOR_PORTS;
    return ShapeType.RECTANGLE;
  }

  /** @see EntityImageObject.java:259-261 */
  getStartingX(_stringBounder: StringBounder, _y: number): number {
    return 0;
  }

  /** @see EntityImageObject.java:263-265 */
  getEndingX(stringBounder: StringBounder, _y: number): number {
    return this.calculateDimension(stringBounder).getWidth();
  }

  /** @see EntityImageObject.java:267-273 */
  getPorts(stringBounder: StringBounder): Ports {
    const dimHeader = this.getTitleDimension(stringBounder);
    if (typeof this.fields.getPorts === 'function')
      return this.fields.getPorts(stringBounder).translateY(dimHeader.getHeight());
    return new Ports();
  }

  /** @see EntityImageObject.java:275-280 */
  getInnerPosition(member: string, stringBounder: StringBounder): XRectangle2D | undefined {
    const dimTitle = this.getTitleDimension(stringBounder);
    const inner = this.fields.getInnerPosition?.(member, stringBounder);
    return inner === undefined ? undefined : UTranslate.dy(dimTitle.getHeight()).apply(inner);
  }
}
