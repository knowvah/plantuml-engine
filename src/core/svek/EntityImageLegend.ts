/**
 * `EntityImageLegend` — the legend of a group, drawn in its header, and `Style#createTextBlockBordered`, the block it
 * is made of.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/activitydiagram3/ftile/EntityImageLegend.java:45-58
 */
import type { Display } from '../klimt/creole/Display.js';
import type { LineBreakStrategy } from '../klimt/LineBreakStrategy.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockBordered } from '../klimt/shape/TextBlockBordered.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import type { SName } from '../style/SName.js';
import type { Style } from '../style/Style.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { LeafImageSkinParam } from './image/AbstractEntityImage.js';
import { mergedStyleOf, styleColor } from './image/leaf-image-support.js';

/**
 * `Style#createTextBlockBordered`, a function here because `Style` is below the creole layer it draws with.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/Style.java:378-396
 */
function createTextBlockBordered(
  style: Style,
  note: Display,
  skinParam: LeafImageSkinParam,
  lineBreak: LineBreakStrategy,
): TextBlock {
  const set = skinParam.getIHtmlColorSet();
  const textBlock = note.create9(
    {
      fontConfiguration: bridgeFontConfiguration(style.getFontConfiguration(set)),
      spriteContainer: skinParam,
      atomOps: skinParam.atomOps,
    },
    style.getHorizontalAlignment() ?? HorizontalAlignment.LEFT,
    lineBreak,
  );
  const border = {
    stroke: style.getStroke(),
    borderColor: styleColor(style, 'LineColor', set),
    backgroundColor: styleColor(style, 'BackGroundColor', set),
    cornersize: style.value('RoundCorner').asInt(),
  };
  const result = new TextBlockBordered(textBlock, border, style.getPadding());
  return TextBlockUtils.withMarginQuad(result, style.getMargin());
}

/** `styleName` is `skinParam.getDiagramType().getStyleName()`. @see EntityImageLegend.java:47-56 */
export function create(note: Display, styleName: SName, skinParam: LeafImageSkinParam): TextBlock {
  const query = StyleQueries.DOCUMENT.add('legend').add(styleName);
  const style = mergedStyleOf(query, skinParam.getCurrentStyleBuilder());
  return createTextBlockBordered(style, note, skinParam, style.wrapWidth());
}
