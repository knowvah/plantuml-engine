/**
 * `RoundedSouth` — the body zone of a composite state's `RoundedContainer`: the bottom band, its two lower corners
 * rounded, filled with the body back colour; nothing for a transparent colour.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedSouth.java:46-87
 */
import type { UDrawable } from '../klimt/shape/UDrawable.js';
import { UPath } from '../klimt/shape/UPath.js';
import { URectangle } from '../klimt/shape/URectangle.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { UShape } from '../klimt/UShape.js';
import { UStroke } from '../klimt/UStroke.js';
import { applyBack, applyFore, isPaintColorTransparent, type PaintColor } from './image/leaf-image-support.js';
import { IllegalArgumentException } from '../real/AbstractReal.js';

/** @see RoundedSouth.java:46 */
export class RoundedSouth implements UDrawable {
  /** @see RoundedSouth.java:53-63 */
  constructor(
    private readonly width: number,
    private readonly height: number,
    private readonly backColor: PaintColor,
    private readonly rounded: number,
  ) {
    if (width === 0) throw new IllegalArgumentException('RoundedSouth width 0');
    if (height === 0) throw new IllegalArgumentException('RoundedSouth height 0');
  }

  /** @see RoundedSouth.java:65-85 */
  drawU(ug: UGraphic): void {
    if (isPaintColorTransparent(this.backColor)) return;

    const { width, height, rounded } = this;
    let header: UShape;
    if (rounded === 0) {
      header = URectangle.build(width, height);
    } else {
      const path = UPath.none();
      path.moveTo(0, 0);
      path.lineTo(width, 0);
      path.lineTo(width, height - rounded / 2);
      path.arcTo(rounded / 2, rounded / 2, 0, 0, 1, width - rounded / 2, height);
      path.lineTo(rounded / 2, height);
      path.arcTo(rounded / 2, rounded / 2, 0, 0, 1, 0, height - rounded / 2);
      path.lineTo(0, 0);
      path.closePath();
      header = path;
    }
    applyBack(applyFore(ug.apply(UStroke.simple()), this.backColor), this.backColor).draw(header);
  }
}
