/**
 * `InnerStateAutonom` — the image of an autarkic composite state: its nested pass (`im`) inside a `RoundedContainer`
 * under the state's name and description. `GroupMakerState#getImage` returns it, and the group, made a `STATE` leaf of
 * the parent pass, carries it as its svek image.
 *
 * Port-only: the constructor takes the leaf images' skin param slice beside the group. Upstream reads
 * `group.getSkinParam()` (`InnerStateAutonom.java:84`), which is the diagram's; core `Entity#getSkinParam` answers
 * the cuca model's narrower `ISkinParam`, and `GroupMakerState` passes the diagram's own.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/InnerStateAutonom.java:64-215
 */
import type { Entity } from '../abel/Entity.js';
import type { IEntityImage } from '../abel/IEntityImage.js';
import { ColorType } from '../abel/ColorType.js';
import { drawHorizontalAlignment, HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { XDimension2D } from '../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockMemoized } from '../klimt/shape/TextBlockMemoized.js';
import type { UGraphic, UGraphicWithUrl } from '../klimt/UGraphic.js';
import type { UStroke } from '../klimt/UStroke.js';
import { UTranslate } from '../klimt/UTranslate.js';
import type { SName } from '../style/SName.js';
import type { Style } from '../style/Style.js';
import type { Url } from '../url/Url.js';
import type { LeafImageSkinParam } from './image/AbstractEntityImage.js';
import { Margins } from './image/EntityImageDescriptionSupport.js';
import { drawSymbol } from './image/EntityImageState.js';
import { getStyleState, getStyleStateDescription, getStyleStateName, STYLE } from './image/EntityImageStateCommon.js';
import {
  applyFore,
  asPaintColor,
  entityGroup,
  inGroup,
  mergedStyleOf,
  type PaintColor,
} from './image/leaf-image-support.js';
import { ENTITY_IMAGE_MARGIN as MARGIN, ENTITY_IMAGE_MARGIN_LINE as MARGIN_LINE } from './IEntityImage.js';
import { RoundedContainer } from './RoundedContainer.js';
import { ShapeType } from './ShapeType.js';
import type { PassVisitor, SvekNodeImage } from './SvekNode.js';

/** The `startUrl`/`closeUrl` surface of concrete UGraphics, outside the scoped `UGraphic` interface. */

/** The three zone back colours: the group's own `BACK` for all three, else each zone's style. */
export interface ZoneBackColors {
  readonly north: PaintColor;
  readonly center: PaintColor;
  readonly south: PaintColor;
}

/** Shared with `Cluster#drawUState`, which reads the same three (`Cluster.java:492-506`). @see InnerStateAutonom.java:111-127 */
export function zoneBackColors(group: Entity, skinParam: LeafImageSkinParam): ZoneBackColors {
  const own = group.getColors().getColor(ColorType.BACK);
  if (own !== undefined) {
    const color = asPaintColor(own);
    return { north: color, center: color, south: color };
  }
  const builder = skinParam.getCurrentStyleBuilder();
  const set = skinParam.getIHtmlColorSet();
  const back = (zone: SName): PaintColor =>
    asPaintColor(
      mergedStyleOf(STYLE.add(zone).withStereotype(group.getStereotype()), builder)
        .value('BackGroundColor')
        .asColor(set),
    );
  return { north: back('name'), center: back('description'), south: back('body') };
}

/** @see InnerStateAutonom.java:64 */
export class InnerStateAutonom extends TextBlockMemoized implements IEntityImage, SvekNodeImage {
  readonly __iEntityImageBrand?: never;
  private readonly entity: Entity;
  private readonly im: SvekNodeImage;
  private readonly name: TextBlock;
  private readonly attribute: TextBlock;
  private readonly borderColor: PaintColor;
  private readonly url: Url | undefined;
  private readonly withSymbol: boolean;
  private readonly stroke: UStroke;
  private readonly rounded: number;
  private readonly shadowing: number;
  private readonly styleDescription: Style;
  private readonly backs: ZoneBackColors;

  /** @see InnerStateAutonom.java:81-128 */
  constructor(im: SvekNodeImage, group: Entity, skinParam: LeafImageSkinParam) {
    super();
    this.im = im;
    this.entity = group;
    const stereotype = group.getStereotype();
    const styleBuilder = skinParam.getCurrentStyleBuilder();
    const styleName = getStyleStateName(stereotype, styleBuilder);
    const style = getStyleState(stereotype, styleBuilder);
    this.styleDescription = getStyleStateDescription(stereotype, styleBuilder);

    this.rounded = style.value('RoundCorner').asDouble();
    this.shadowing = style.getShadowing();

    const colorSet = skinParam.getIHtmlColorSet();
    const titleFontConfiguration = bridgeFontConfiguration(styleName.getFontConfiguration(colorSet));
    this.name = group
      .getDisplay()
      .create(
        { fontConfiguration: titleFontConfiguration, spriteContainer: skinParam, atomOps: skinParam.atomOps },
        styleName.getHorizontalAlignment() ?? HorizontalAlignment.LEFT,
      );

    this.attribute = group.getStateDescription(skinParam);

    this.withSymbol = stereotype?.isWithOOSymbol() === true;
    this.url = group.getUrl99();

    this.stroke = group.getColors().getSpecificLineStroke() ?? style.getStroke();
    this.borderColor = asPaintColor(
      group.getColors().getColor(ColorType.LINE) ?? style.value('LineColor').asColor(colorSet),
    );
    this.backs = zoneBackColors(group, skinParam);
  }

  /** @see InnerStateAutonom.java:130-170 */
  drawU(ug: UGraphic): void {
    inGroup(ug, entityGroup(this.entity, 'entity', true), () => this.drawInGroup(ug));
  }

  private drawInGroup(ug: UGraphic): void {
    const stringBounder = ug.getStringBounder();
    const text = this.name.calculateDimension(stringBounder);
    const attr = this.attribute.calculateDimension(stringBounder);
    const total = this.calculateDimension(stringBounder);
    const marginForFields = attr.getHeight() > 0 ? MARGIN : 0;

    const nameHeight = MARGIN + text.getHeight() + MARGIN_LINE;
    const descriptionHeight = attr.getHeight() + marginForFields;

    const r = new RoundedContainer({
      borderColor: this.borderColor,
      dim: total,
      nameHeight,
      descriptionHeight,
      northBackcolor: this.backs.north,
      centerBackcolor: this.backs.center,
      southBackcolor: this.backs.south,
      stroke: this.stroke,
      rounded: this.rounded,
      shadowing: this.shadowing,
    });

    const withUrl = ug as UGraphicWithUrl<Url>;
    if (this.url !== undefined) withUrl.startUrl?.(this.url);

    r.drawU(ug);
    this.name.drawU(ug.apply(new UTranslate((total.getWidth() - text.getWidth()) / 2, MARGIN)));
    drawHorizontalAlignment(
      this.styleDescription.getHorizontalAlignment() ?? HorizontalAlignment.LEFT,
      ug,
      this.attribute,
      { x: MARGIN, y: MARGIN + text.getHeight() + MARGIN },
      total.getWidth(),
    );

    const spaceYforURL = this.getSpaceYforURL(stringBounder);
    this.im.drawU(ug.apply(new UTranslate(MARGIN, spaceYforURL)));

    if (this.withSymbol) drawSymbol(applyFore(ug, this.borderColor), total.getWidth(), total.getHeight());

    if (this.url !== undefined) withUrl.closeUrl?.();
  }

  /** Port-only: the nested pass, where `drawU` draws it (`InnerStateAutonom.java:165`). */
  walkPasses(x: number, y: number, stringBounder: StringBounder, visit: PassVisitor): void {
    this.im.walkPasses?.(x + MARGIN, y + this.getSpaceYforURL(stringBounder), stringBounder, visit);
  }

  /**
   * Where the nested pass is drawn: below the name, the description and their margins. Despite its name it reads no URL;
   * private upstream, public here for the direct test (T4).
   * @see InnerStateAutonom.java:172-179
   */
  getSpaceYforURL(stringBounder: StringBounder): number {
    const text = this.name.calculateDimension(stringBounder);
    const attr = this.attribute.calculateDimension(stringBounder);
    const marginForFields = attr.getHeight() > 0 ? MARGIN : 0;
    const titreHeight = MARGIN + text.getHeight() + MARGIN_LINE;
    const suppY = titreHeight + marginForFields + attr.getHeight();
    return suppY + MARGIN_LINE;
  }

  /** @see InnerStateAutonom.java:181-183 */
  getBackcolor(): undefined {
    return undefined;
  }

  /** @see InnerStateAutonom.java:185-197 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    const img = this.im.calculateDimension(stringBounder);
    const text = this.name.calculateDimension(stringBounder);
    const attr = this.attribute.calculateDimension(stringBounder);

    const dim = text.mergeTB(attr, img);
    const marginForFields = attr.getHeight() > 0 ? MARGIN : 0;

    return dim.delta(MARGIN * 2 + 2 * MARGIN_LINE + marginForFields);
  }

  /** @see InnerStateAutonom.java:199-201 */
  getShapeType(): ShapeType {
    return ShapeType.ROUND_RECTANGLE;
  }

  /** @see InnerStateAutonom.java:203-205 */
  getShield(_stringBounder: StringBounder): Margins {
    return Margins.NONE;
  }

  /** @see InnerStateAutonom.java:207-209 */
  isHidden(): boolean {
    return this.im.isHidden();
  }

  /** @see InnerStateAutonom.java:211-213 */
  getOverscanX(_stringBounder: StringBounder): number {
    return 0;
  }
}
