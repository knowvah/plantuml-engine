/**
 * The xdot backend (ADR-004, #419): a `UGraphic` that turns the shapes drawn into it into xdot drawing
 * steps, one layer for each entity, cluster and link, and for the page. A sibling of `UGraphicSvg`, with a
 * driver of its own for each shape; a shape that has no driver fails, as it does there.
 *
 * Upstream PlantUML has no xdot output, so nothing here is ported: the output is an addition (`DIVERGENCES.md`).
 * `UImage` and `UImageSvg` have no driver yet (#425).
 * @see ../svg/u-graphic-svg.ts
 */
import type { ElementMark } from '../element-mark.js';
import type { LinkPart } from '../link-part.js';
import { ColorMapper } from '../../color/ColorMapper.js';
import { AbstractCommonUGraphic } from '../../AbstractCommonUGraphic.js';
import type { ShapeConstructor, UDriver } from '../../AbstractCommonUGraphic.js';
import type { UShape } from '../../UShape.js';
import type { StringBounder } from '../../font/StringBounder.js';
import { DotPath } from '../../shape/DotPath.js';
import { UCenteredCharacter } from '../../shape/UCenteredCharacter.js';
import { UComment } from '../../shape/UComment.js';
import { UEllipse } from '../../shape/UEllipse.js';
import { UEmpty } from '../../shape/UEmpty.js';
import { UImage } from '../../shape/UImage.js';
import { UImageSvg } from '../../shape/UImageSvg.js';
import type { UGroup } from '../../shape/UGroup.js';
import { ULine } from '../../shape/ULine.js';
import { UPath } from '../../shape/UPath.js';
import { UPixel } from '../../shape/UPixel.js';
import { UPolygon } from '../../shape/UPolygon.js';
import { URectangle } from '../../shape/URectangle.js';
import { UText } from '../../shape/UText.js';
import type { StringMeasurer } from '../../../measurer.js';
import type { StringBounder as DriverStringBounder } from '../svg/driver-text-svg.js';
import type { SvgOption } from '../svg/svg-graphics.js';
import { stringBounderOf, textDriverBounderOf } from '../svg/u-graphic-svg.js';
import { DriverCenteredCharacterXdot } from './driver-centered-character-xdot.js';
import { DriverEllipseXdot } from './driver-ellipse-xdot.js';
import { DriverImageSvgXdot, DriverImageXdot } from './driver-image-xdot.js';
import { DriverLineXdot } from './driver-line-xdot.js';
import { DriverDotPathXdot, DriverPathXdot } from './driver-path-xdot.js';
import { DriverPixelXdot } from './driver-pixel-xdot.js';
import { DriverPolygonXdot } from './driver-polygon-xdot.js';
import { DriverRectangleXdot } from './driver-rectangle-xdot.js';
import { DriverTextXdot } from './driver-text-xdot.js';
import { XdotGraphics, type XdotLayer, type XdotLoss } from './xdot-graphics.js';

/** The part of the SVG options that decides colours: the backends must resolve them alike. */
export type XdotGraphicOption = Pick<SvgOption, 'backcolor' | 'outerBackcolor' | 'colorMapper'>;

/** The colour mapper a drawing is made with: the option's, or none (`SvgOption.java:68`). */
export function colorMapperOf(option: XdotGraphicOption): ColorMapper {
  return option.colorMapper ?? ColorMapper.IDENTITY;
}

function asShapeCtor<S extends UShape>(ctor: { readonly name: string }): ShapeConstructor<S> {
  return ctor as unknown as ShapeConstructor<S>;
}

/** `UComment` is a note in the SVG file and `UEmpty` only takes room: neither draws anything. */
const DRAWS_NOTHING: UDriver = { draw(): void {} };

export class UGraphicXdot extends AbstractCommonUGraphic {
  private constructor(
    private readonly xdot: XdotGraphics,
    private readonly stringBounder: DriverStringBounder,
    private readonly measurer: StringMeasurer | undefined,
  ) {
    super();
    this.register();
  }

  /** The arguments of `UGraphicSvg.build` that a drawing depends on, so that both draw the same. */
  static build(option: XdotGraphicOption, stringBounder: DriverStringBounder, measurer?: StringMeasurer): UGraphicXdot {
    const result = new UGraphicXdot(new XdotGraphics(), stringBounder, measurer);
    result.basicCopy(option.backcolor ?? option.outerBackcolor, colorMapperOf(option));
    return result;
  }

  protected copyUGraphic(): UGraphicXdot {
    const result = new UGraphicXdot(this.xdot, this.stringBounder, this.measurer);
    result.basicCopy(this);
    return result;
  }

  /** A hidden shape is not drawn (`AbstractUGraphic.java:217`); its group is told, so that it leaves no layer. */
  override draw(shape: UShape): void {
    if (this.isHidden() && !(shape instanceof UComment || shape instanceof UEmpty)) this.xdot.hiddenShape();
    super.draw(shape);
  }

  private register(): void {
    const xdot = this.xdot;
    this.registerDriver(asShapeCtor<URectangle>(URectangle), new DriverRectangleXdot(xdot));
    this.registerDriver(UEllipse, new DriverEllipseXdot(xdot));
    this.registerDriver(ULine, new DriverLineXdot(xdot));
    this.registerDriver(UPixel, new DriverPixelXdot(xdot));
    this.registerDriver(UPolygon, new DriverPolygonXdot(xdot));
    this.registerDriver(UPath, new DriverPathXdot(xdot));
    this.registerDriver(DotPath, new DriverDotPathXdot(xdot));
    const textBounder = textDriverBounderOf(this.stringBounder, this.measurer);
    this.registerDriver(asShapeCtor<UText>(UText), new DriverTextXdot(xdot, textBounder));
    this.registerDriver(UCenteredCharacter, new DriverCenteredCharacterXdot(xdot));
    this.registerDriver(asShapeCtor<UImage>(UImage), new DriverImageXdot(xdot));
    this.registerDriver(asShapeCtor<UImageSvg>(UImageSvg), new DriverImageSvgXdot(xdot));
    this.registerDriver(UComment, DRAWS_NOTHING);
    this.registerDriver(UEmpty, DRAWS_NOTHING);
  }

  /** The shapes up to `closeGroup` belong to the entity, cluster or link that `group` names. */
  startGroup(group: UGroup): void {
    this.xdot.startGroup(group.asMap());
  }

  closeGroup(): void {
    this.xdot.closeGroup();
  }

  /** The shapes up to `closeElement` are the element's, where no group inside names another (`element-mark.ts`). */
  startElement(mark: ElementMark): void {
    this.xdot.startElement(mark.uid);
  }

  closeElement(): void {
    this.xdot.closeElement();
  }

  /** The shapes up to the next call, or to the end of the link's group, are `part` of the link. */
  linkPart(part: LinkPart): void {
    this.xdot.linkPart(part);
  }

  /** The shapes up to `closeLink` are the link's, where it is drawn in no group (`link-part.ts`). */
  startLink(uid: string): void {
    this.xdot.startLink(uid);
  }

  closeLink(): void {
    this.xdot.closeLink();
  }

  override getStringBounder(): StringBounder {
    return stringBounderOf(this.stringBounder, this.measurer);
  }

  /** The steps drawn so far, in drawing order: one layer for each outermost group and for each stretch of the page. */
  getLayers(): readonly XdotLayer[] {
    return this.xdot.getLayers();
  }

  /** The data of each image that a step names, by that name, in the order of first use (ADR-004, decision 4). */
  getImages(): ReadonlyMap<string, string> {
    return this.xdot.getImages();
  }

  /** What the SVG of the same drawing shows and these steps do not. */
  getLosses(): readonly XdotLoss[] {
    return this.xdot.getLosses();
  }
}
