/**
 * The recording backend (ADR-004 decision 6, #419): a `UGraphic` that draws nothing and keeps the calls
 * made on it as a display list. It answers what a drawing asks of its backend (the string bounder, the
 * colour mapper, the default background) as `UGraphicSvg` does, so a drawing takes the same path into it.
 *
 * Upstream PlantUML has no such backend.
 * @see ./display-list.ts
 */
import type { LinkPart } from '../link-part.js';
import { ColorMapper } from '../../color/ColorMapper.js';
import { AbstractCommonUGraphic } from '../../AbstractCommonUGraphic.js';
import type { UShape } from '../../UShape.js';
import type { StringBounder } from '../../font/StringBounder.js';
import type { UGroup } from '../../shape/UGroup.js';
import type { StringMeasurer } from '../../../measurer.js';
import type { StringBounder as DriverStringBounder } from '../svg/driver-text-svg.js';
import { stringBounderOf } from '../svg/u-graphic-svg.js';
import type { DisplayEntry, DisplayList, DisplayUrl } from './display-list.js';
import type { XdotGraphicOption } from './u-graphic-xdot.js';

export class UGraphicRecorder extends AbstractCommonUGraphic {
  private constructor(
    private readonly entries: DisplayEntry[],
    private readonly stringBounder: StringBounder,
  ) {
    super();
  }

  /** The arguments of `UGraphicSvg.build` that a drawing depends on. */
  static build(
    option: XdotGraphicOption,
    stringBounder: DriverStringBounder,
    measurer?: StringMeasurer,
  ): UGraphicRecorder {
    const result = new UGraphicRecorder([], stringBounderOf(stringBounder, measurer));
    result.basicCopy(option.backcolor ?? option.outerBackcolor, option.colorMapper ?? ColorMapper.IDENTITY);
    return result;
  }

  protected copyUGraphic(): UGraphicRecorder {
    const result = new UGraphicRecorder(this.entries, this.stringBounder);
    result.basicCopy(this);
    return result;
  }

  /** Every shape is kept, whatever it is: which shapes a format can draw is for the backend that replays. */
  override draw(shape: UShape): void {
    const param = this.getParam();
    this.entries.push({
      op: 'draw',
      shape,
      stroke: param.getStroke(),
      color: param.getColor(),
      backcolor: param.getBackcolor(),
      dx: param.getTranslate().getDx(),
      dy: param.getTranslate().getDy(),
      hidden: this.isHidden(),
    });
  }

  startGroup(group: UGroup): void {
    this.entries.push({ op: 'startGroup', group });
  }

  closeGroup(): void {
    this.entries.push({ op: 'closeGroup' });
  }

  startUrl(url: DisplayUrl): void {
    this.entries.push({ op: 'startUrl', url });
  }

  closeUrl(): void {
    this.entries.push({ op: 'closeUrl' });
  }

  /** The part of a link that the next shapes are (ADR-004, decision 7). */
  linkPart(part: LinkPart): void {
    this.entries.push({ op: 'linkPart', part });
  }

  override getStringBounder(): StringBounder {
    return this.stringBounder;
  }

  getDisplayList(): DisplayList {
    return this.entries;
  }
}
