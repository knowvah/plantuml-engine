/**
 * `TextBlockGeneric` — the dashed box of a class's generic parameters, around its text.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/shape/TextBlockGeneric.java:44-72
 */
import type { HColorOrPaint } from '../color/ColorMapper.js';
import { Back } from '../Back.js';
import { Fore } from '../Fore.js';
import type { StringBounder } from '../font/StringBounder.js';
import type { XDimension2D } from '../geom/XDimension2D.js';
import type { UGraphic } from '../UGraphic.js';
import { UStroke } from '../UStroke.js';
import type { TextBlock } from './TextBlock.js';
import { URectangle } from './URectangle.js';

/** `new UStroke(2, 2, 1)`. @see TextBlockGeneric.java:67 */
const GENERIC_STROKE = new UStroke(2, 2, 1);

/** @see TextBlockGeneric.java:44 */
export class TextBlockGeneric implements TextBlock {
  /** @see TextBlockGeneric.java:50-54 */
  constructor(
    private readonly textBlock: TextBlock,
    private readonly background: HColorOrPaint,
    private readonly border: HColorOrPaint,
  ) {}

  /** @see TextBlockGeneric.java:56-61 */
  calculateDimension(stringBounder: StringBounder): XDimension2D {
    return this.textBlock.calculateDimension(stringBounder);
  }

  /** @see TextBlockGeneric.java:63-70 */
  drawU(ug0: UGraphic): void {
    const ug = ug0.apply(new Back(this.background)).apply(new Fore(this.border));
    const dim = this.calculateDimension(ug.getStringBounder());
    ug.apply(GENERIC_STROKE).draw(URectangle.build(dim.getWidth(), dim.getHeight()));

    this.textBlock.drawU(ug);
  }
}
