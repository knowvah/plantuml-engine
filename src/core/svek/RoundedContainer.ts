/**
 * `RoundedContainer` — the frame of a composite state's `InnerStateAutonom`: a rounded rectangle whose name,
 * description and body zones fill with their own back colours, split by a line under the name and one under the
 * description.
 *
 * Upstream's ten constructor arguments are one {@link RoundedContainerArgs} record here (the complexity hook's
 * five-parameter cap), each field named and ordered as upstream's.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedContainer.java:47-112
 */
import type { XDimension2D } from '../klimt/geom/XDimension2D.js';
import { HColors } from '../klimt/color/HColors.js';
import { ULine } from '../klimt/shape/ULine.js';
import { URectangle } from '../klimt/shape/URectangle.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UStroke } from '../klimt/UStroke.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { applyBack, applyFore, type PaintColor } from './image/leaf-image-support.js';
import { RoundedNorth } from './RoundedNorth.js';
import { RoundedSouth } from './RoundedSouth.js';
import { IllegalArgumentException } from '../real/AbstractReal.js';

/** `RoundedContainer`'s constructor arguments, in upstream's order. @see RoundedContainer.java:60-62 */
export interface RoundedContainerArgs {
  readonly borderColor: PaintColor;
  readonly dim: XDimension2D;
  readonly nameHeight: number;
  readonly descriptionHeight: number;
  readonly northBackcolor: PaintColor;
  readonly centerBackcolor: PaintColor;
  readonly southBackcolor: PaintColor;
  readonly stroke: UStroke;
  readonly rounded: number;
  readonly shadowing: number;
}

/** @see RoundedContainer.java:47 */
export class RoundedContainer {
  private readonly a: RoundedContainerArgs;

  /** @see RoundedContainer.java:60-76 */
  constructor(args: RoundedContainerArgs) {
    if (args.dim.getWidth() === 0) throw new IllegalArgumentException('RoundedContainer width 0');
    this.a = args;
  }

  /** @see RoundedContainer.java:78-102 */
  drawU(ug0: UGraphic): void {
    const { dim, nameHeight, descriptionHeight, rounded, shadowing } = this.a;
    const ug = applyFore(ug0, this.a.borderColor).apply(this.a.stroke);
    const rect = URectangle.build(dim.getWidth(), dim.getHeight()).rounded(rounded);

    if (shadowing > 0) {
      rect.setDeltaShadow(shadowing);
      applyBack(ug, HColors.transparent()).draw(rect);
      rect.setDeltaShadow(0);
    }

    new RoundedNorth(dim.getWidth(), nameHeight, this.a.northBackcolor, rounded).drawU(ug);
    this.drawCenter(ug);
    new RoundedSouth(
      dim.getWidth(),
      dim.getHeight() - nameHeight - descriptionHeight,
      this.a.southBackcolor,
      rounded,
    ).drawU(ug.apply(UTranslate.dy(nameHeight + descriptionHeight)));

    applyBack(ug, HColors.transparent()).draw(rect);

    if (nameHeight > 0) ug.apply(UTranslate.dy(nameHeight)).draw(ULine.hline(dim.getWidth()));

    if (descriptionHeight > 0 && nameHeight + descriptionHeight > 0)
      ug.apply(UTranslate.dy(nameHeight + descriptionHeight)).draw(ULine.hline(dim.getWidth()));
  }

  /** @see RoundedContainer.java:104-111 */
  private drawCenter(ug0: UGraphic): void {
    const { dim, nameHeight, descriptionHeight, centerBackcolor } = this.a;
    if (descriptionHeight === 0) return;
    const rect = URectangle.build(dim.getWidth(), descriptionHeight);
    const ug = applyBack(applyFore(ug0.apply(UStroke.simple()), centerBackcolor), centerBackcolor);
    ug.apply(UTranslate.dy(nameHeight)).draw(rect);
  }
}
