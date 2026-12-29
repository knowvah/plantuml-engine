/**
 * `HeaderLayout` — the header of a class: its circled character, its stereotype over its name, and its generic box,
 * laid out in the width the class has.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/HeaderLayout.java:46-119
 */
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { XDimension2D } from '../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UTranslate } from '../klimt/UTranslate.js';

/** `stereoDim.getHeight() + nameDim.getHeight() + 10`. @see HeaderLayout.java:76 */
const NAME_HEIGHT_MARGIN = 10;
/** `final double delta = 4`: how far the generic box overhangs the corner. @see HeaderLayout.java:112 */
const GENERIC_DELTA = 4;

/** `protectAgaintNull`: `new TextBlockEmpty()` for an absent block. @see HeaderLayout.java:60-65 */
function protectAgaintNull(block: TextBlock | undefined): TextBlock {
  return block ?? TextBlockUtils.empty(0, 0);
}

/** @see HeaderLayout.java:46 */
export class HeaderLayout {
  private readonly name: TextBlock;
  private readonly stereo: TextBlock;
  private readonly generic: TextBlock;
  private readonly circledCharacter: TextBlock;

  /** @see HeaderLayout.java:53-58 */
  constructor(
    circledCharacter: TextBlock | undefined,
    stereo: TextBlock | undefined,
    name: TextBlock | undefined,
    generic: TextBlock | undefined,
  ) {
    this.circledCharacter = protectAgaintNull(circledCharacter);
    this.stereo = protectAgaintNull(stereo);
    this.name = protectAgaintNull(name);
    this.generic = protectAgaintNull(generic);
  }

  /** @see HeaderLayout.java:67-78 */
  getDimension(stringBounder: StringBounder): XDimension2D {
    const nameDim = this.name.calculateDimension(stringBounder);
    const genericDim = this.generic.calculateDimension(stringBounder);
    const stereoDim = this.stereo.calculateDimension(stringBounder);
    const circleDim = this.circledCharacter.calculateDimension(stringBounder);

    const width = circleDim.getWidth() + Math.max(stereoDim.getWidth(), nameDim.getWidth()) + genericDim.getWidth();
    const height = Math.max(
      circleDim.getHeight(),
      stereoDim.getHeight() + nameDim.getHeight() + NAME_HEIGHT_MARGIN,
      genericDim.getHeight(),
    );
    return new XDimension2D(width, height);
  }

  /** @see HeaderLayout.java:80-117 */
  drawU(ug: UGraphic, width: number, height: number): void {
    const stringBounder = ug.getStringBounder();
    const nameDim = this.name.calculateDimension(stringBounder);
    const genericDim = this.generic.calculateDimension(stringBounder);
    const stereoDim = this.stereo.calculateDimension(stringBounder);
    const circleDim = this.circledCharacter.calculateDimension(stringBounder);

    const widthStereoAndName = Math.max(stereoDim.getWidth(), nameDim.getWidth());
    const suppWith = Math.max(0, width - circleDim.getWidth() - widthStereoAndName - genericDim.getWidth());

    const h2 = Math.min(circleDim.getWidth() / 4, suppWith * 0.1);
    const h1 = (suppWith - h2) / 2;

    const xCircle = h1;
    const yCircle = (height - circleDim.getHeight()) / 2;
    this.circledCharacter.drawU(ug.apply(new UTranslate(xCircle, yCircle)));

    const diffHeight = height - stereoDim.getHeight() - nameDim.getHeight();
    const xStereo = circleDim.getWidth() + (widthStereoAndName - stereoDim.getWidth()) / 2 + h1 + h2;
    const yStereo = diffHeight / 2;
    this.stereo.drawU(ug.apply(new UTranslate(xStereo, yStereo)));

    const xName = circleDim.getWidth() + (widthStereoAndName - nameDim.getWidth()) / 2 + h1 + h2;
    const yName = diffHeight / 2 + stereoDim.getHeight();
    this.name.drawU(ug.apply(new UTranslate(xName, yName)));

    if (genericDim.getWidth() > 0) {
      const xGeneric = width - genericDim.getWidth() + GENERIC_DELTA;
      const yGeneric = -GENERIC_DELTA;
      this.generic.drawU(ug.apply(new UTranslate(xGeneric, yGeneric)));
    }
  }
}
