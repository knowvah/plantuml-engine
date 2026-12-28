/**
 * `EntityImageState` (with `EntityImageStateCommon`) — a state box: the entity's name over a separator line and its
 * raw body as fields. The legacy activity engine builds one for an empty inner activity
 * (`(*) --> {` then `}`, `GroupMakerActivity.java:113-114`), whose name is the group's auto-generated one.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageState.java:62-183
 */
import type { Entity } from '../../abel/Entity.js';
import type { IEntityImage } from '../../abel/IEntityImage.js';
import type { HColor } from '../../abel/Colors.js';
import { HColorSimple } from '../../klimt/color/HColorSimple.js';
import { CreoleMode } from '../../klimt/creole/CreoleMode.js';
import { Display } from '../../klimt/creole/Display.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { drawHorizontalAlignment, HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import type { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { UEllipse } from '../../klimt/shape/UEllipse.js';
import { ULine } from '../../klimt/shape/ULine.js';
import type { UGraphic, UGraphicWithUrl } from '../../klimt/UGraphic.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import type { Style } from '../../style/Style.js';
import type { Url } from '../../url/Url.js';
import { ENTITY_IMAGE_MARGIN, ENTITY_IMAGE_MARGIN_LINE } from '../IEntityImage.js';
import type { UStroke } from '../../klimt/UStroke.js';
import { RoundedContainer } from '../RoundedContainer.js';
import type { LeafImageSkinParam } from './AbstractEntityImage.js';
import {
  EntityImageStateCommon,
  getStyleState,
  getStyleStateDescription,
  getStyleStateName,
} from './EntityImageStateCommon.js';
import { asPaintColor, entityGroup, inGroup } from './leaf-image-support.js';

/** @see EntityImageState.java:58-59 */
export const MIN_WIDTH = 50;
export const MIN_HEIGHT = 50;

/** The OO symbol's two rings and their link. @see EntityImageState.java:71-74 */
const SMALL_RADIUS = 3;
const SMALL_LINE = 3;
const SMALL_MARGIN_X = 7;
const SMALL_MARGIN_Y = 4;

/**
 * The OO symbol: two small rings joined by a line, its right/bottom edge inset from `(xSymbol, ySymbol)`.
 * `InnerStateAutonom#drawU` draws it at the composite's bottom-right corner.
 * @see EntityImageState.java:174-181
 */
export function drawSymbol(ug: UGraphic, xSymbol0: number, ySymbol0: number): void {
  const xSymbol = xSymbol0 - (4 * SMALL_RADIUS + SMALL_LINE + SMALL_MARGIN_X);
  const ySymbol = ySymbol0 - (2 * SMALL_RADIUS + SMALL_MARGIN_Y);
  const small = UEllipse.build(2 * SMALL_RADIUS, 2 * SMALL_RADIUS);
  ug.apply(new UTranslate(xSymbol, ySymbol)).draw(small);
  ug.apply(new UTranslate(xSymbol + SMALL_LINE + 2 * SMALL_RADIUS, ySymbol)).draw(small);
  ug.apply(new UTranslate(xSymbol + 2 * SMALL_RADIUS, ySymbol + SMALL_LINE)).draw(ULine.hline(SMALL_LINE));
}

/** @see EntityImageState.java:62 */
export class EntityImageState extends EntityImageStateCommon implements IEntityImage {
  readonly __iEntityImageBrand?: never;
  private readonly fields: TextBlock;
  /** @see EntityImageState.java:69 */
  private readonly withSymbol: boolean;
  private readonly style: Style;
  private readonly styleName: Style;
  private readonly styleDescription: Style;

  /** @see EntityImageState.java:80-100 */
  constructor(entity: Entity, skinParam: LeafImageSkinParam) {
    super(entity, skinParam);
    const stereotype = entity.getStereotype();
    this.withSymbol = stereotype?.isWithOOSymbol() === true;

    const builder = skinParam.getCurrentStyleBuilder();
    this.style = getStyleState(stereotype, builder);
    this.styleName = getStyleStateName(stereotype, builder);
    this.styleDescription = getStyleStateDescription(stereotype, builder);

    const fieldsFc = bridgeFontConfiguration(this.styleDescription.getFontConfiguration(skinParam.getIHtmlColorSet()));
    this.fields = Display.create(entity.getBodier().getRawBody()).create8(
      { fontConfiguration: fieldsFc, spriteContainer: skinParam, atomOps: skinParam.atomOps },
      this.styleDescription.getHorizontalAlignment() ?? HorizontalAlignment.LEFT,
      CreoleMode.FULL,
      this.getStyleState().wrapWidth(),
    );
  }

  /** @see EntityImageState.java:102-112 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    const dim = this.name.calculateDimension(stringBounder).mergeTB(this.fields.calculateDimension(stringBounder));
    const heightSymbol = this.withSymbol ? 2 * SMALL_RADIUS + SMALL_MARGIN_Y : 0;
    const result = dim.delta(ENTITY_IMAGE_MARGIN * 2 + 2 * ENTITY_IMAGE_MARGIN_LINE + heightSymbol);
    return result.atLeast(MIN_WIDTH, MIN_HEIGHT);
  }

  /** @see EntityImageState.java:114-172 */
  drawU(ug: UGraphic): void {
    inGroup(ug, entityGroup(this.getEntity(), 'entity', true), () => this.drawBody(ug));
  }

  /** The box: one rounded rectangle, or a `RoundedContainer` when the name and description backs differ. */
  private drawBox(ug: UGraphic, dimTotal: XDimension2D, yLine: number, stroke: UStroke): void {
    const set = this.getSkinParam().getIHtmlColorSet();
    const northBackcolor = this.styleName.value('BackGroundColor').asColor(set);
    const southBackcolor = this.styleDescription.value('BackGroundColor').asColor(set);
    if (sameColor(northBackcolor, southBackcolor)) {
      ug.draw(this.getShape(dimTotal));
      return;
    }
    new RoundedContainer({
      borderColor: this.getBorderColor(),
      dim: dimTotal,
      nameHeight: yLine,
      descriptionHeight: 0,
      northBackcolor: asPaintColor(northBackcolor),
      centerBackcolor: asPaintColor(southBackcolor),
      southBackcolor: asPaintColor(southBackcolor),
      stroke,
      rounded: this.getStyleState().value('RoundCorner').asDouble(),
      shadowing: this.getStyleState().getShadowing(),
    }).drawU(ug);
  }

  private drawBody(ug0: UGraphic): void {
    const withUrl = ug0 as UGraphicWithUrl<Url>;
    if (this.url !== undefined) withUrl.startUrl?.(this.url);

    const stringBounder = ug0.getStringBounder();
    const dimTotal = this.calculateDimension(stringBounder);
    const dimName = this.name.calculateDimension(stringBounder);

    const stroke = this.style.getStroke(this.lineConfig.getColors());
    const ug = this.applyColor(ug0, this.getStyleState()).apply(stroke);

    const yLine = ENTITY_IMAGE_MARGIN + dimName.getHeight() + ENTITY_IMAGE_MARGIN_LINE;
    this.drawBox(ug, dimTotal, yLine, stroke);

    ug.apply(UTranslate.dy(yLine)).draw(ULine.hline(dimTotal.getWidth()));

    if (this.withSymbol) drawSymbol(ug, dimTotal.getWidth(), dimTotal.getHeight());

    const xDesc = (dimTotal.getWidth() - dimName.getWidth()) / 2;
    this.name.drawU(ug.apply(new UTranslate(xDesc, ENTITY_IMAGE_MARGIN)));

    drawHorizontalAlignment(
      this.styleDescription.getHorizontalAlignment() ?? HorizontalAlignment.LEFT,
      ug,
      this.fields,
      { x: ENTITY_IMAGE_MARGIN, y: yLine + ENTITY_IMAGE_MARGIN_LINE },
      dimTotal.getWidth(),
    );

    if (this.url !== undefined) withUrl.closeUrl?.();
  }
}

/**
 * `northBackcolor.equals(southBackcolor)`: structural on a simple colour, identity on any other, a gradient included
 * (`HColorSimple` is the one colour class that defines `equals`), so two gradients always draw the container.
 * @see EntityImageState.java:141
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSimple.java:84-90
 */
function sameColor(a: HColor, b: HColor): boolean {
  return a instanceof HColorSimple ? a.equals(b) : a === b;
}
