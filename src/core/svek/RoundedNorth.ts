/**
 * `RoundedNorth` — the name zone of a composite state's `RoundedContainer`: the top band, its two upper corners
 * rounded, filled with the name back colour; nothing for a transparent colour.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedNorth.java:46-87
 */
import type { UDrawable } from '../klimt/shape/UDrawable.js';
import { UPath } from '../klimt/shape/UPath.js';
import { URectangle } from '../klimt/shape/URectangle.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { UShape } from '../klimt/UShape.js';
import { UStroke } from '../klimt/UStroke.js';
import { applyBack, applyFore, isPaintColorTransparent, type PaintColor } from './image/leaf-image-support.js';
import { IllegalArgumentException } from '../real/AbstractReal.js';

/** @see RoundedNorth.java:46 */
export class RoundedNorth implements UDrawable {
  /** @see RoundedNorth.java:53-63 */
  constructor(
    private readonly width: number,
    private readonly height: number,
    private readonly backColor: PaintColor,
    private readonly rounded: number,
  ) {
    if (width === 0) throw new IllegalArgumentException('RoundedNorth width 0');
    if (height === 0) throw new IllegalArgumentException('RoundedNorth height 0');
  }

  /** @see RoundedNorth.java:65-85 */
  drawU(ug: UGraphic): void {
    if (isPaintColorTransparent(this.backColor)) return;

    const { width, height, rounded } = this;
    let header: UShape;
    if (rounded === 0) {
      header = URectangle.build(width, height);
    } else {
      const path = UPath.none();
      path.moveTo(rounded / 2, 0);
      path.lineTo(width - rounded / 2, 0);
      path.arcTo(rounded / 2, rounded / 2, 0, 0, 1, width, rounded / 2);
      path.lineTo(width, height);
      path.lineTo(0, height);
      path.lineTo(0, rounded / 2);
      path.arcTo(rounded / 2, rounded / 2, 0, 0, 1, rounded / 2, 0);
      path.closePath();
      header = path;
    }
    applyBack(applyFore(ug.apply(UStroke.simple()), this.backColor), this.backColor).draw(header);
  }
}
