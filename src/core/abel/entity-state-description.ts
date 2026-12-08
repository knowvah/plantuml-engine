/**
 * `Entity#getStateDescription`'s body past `checkGroup()`: a composite state's description block, its raw body
 * lines in the `{root, element, stateDiagram, state, description}` style, created with `Display#create`
 * (`LineBreakStrategy.NONE`, `CreoleMode.FULL`). No body line is upstream's `new TextBlockEmpty()`, a 0x0 block.
 *
 * `FontConfiguration.create(skinParam, style)` (`FontConfiguration.java:208-219`) is the style's font, colour and
 * hyperlink colour (as `Style#getFontConfiguration` reads them) with the skin param's hyperlink underline
 * (`SkinParam.java:1077-1081`) in place of the style's.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Entity.java:614-633
 */
import { Display } from '../klimt/creole/Display.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import type { FontConfiguration } from '../klimt/shape/UText.js';
import { UStroke } from '../klimt/UStroke.js';
import type { Style } from '../style/Style.js';
import type { LeafImageSkinParam } from '../svek/image/AbstractEntityImage.js';
import { getStyleStateDescription } from '../svek/image/EntityImageStateCommon.js';
import type { Stereotype } from '../stereo/Stereotype.js';

/** What the description reads off its group. */
export interface StateDescriptionOwner {
  getStereotype(): Stereotype | undefined;
  getBodier(): { getRawBody(): readonly string[] };
}

/** `SkinParam#useUnderlineForHyperlink`. @see SkinParam.java:1077-1081 */
function useUnderlineForHyperlink(skinParam: LeafImageSkinParam): UStroke | null {
  return skinParam.getValue('hyperlinkunderline')?.toLowerCase() === 'false' ? null : UStroke.simple();
}

/** `FontConfiguration.create(skinParam, style)`. @see FontConfiguration.java:208-219 */
export function fontConfigurationOf(skinParam: LeafImageSkinParam, style: Style): FontConfiguration {
  return {
    ...bridgeFontConfiguration(style.getFontConfiguration(skinParam.getIHtmlColorSet())),
    hyperlinkUnderlineStroke: useUnderlineForHyperlink(skinParam),
  };
}

/** @see abel/Entity.java:614-633 */
export function stateDescriptionOf(owner: StateDescriptionOwner, skinParam: LeafImageSkinParam): TextBlock {
  const style = getStyleStateDescription(owner.getStereotype(), skinParam.getCurrentStyleBuilder());
  const details = owner.getBodier().getRawBody();

  if (details.length === 0) return TextBlockUtils.empty(0, 0);

  const fontConfiguration = fontConfigurationOf(skinParam, style);

  // The Java loop's fold (the first line's `Display`, then `addAll` of each next), over the non-empty `details`.
  const display = details
    .map((s) => Display.getWithNewlines(skinParam.getPragma(), s))
    .reduce((acc, next) => acc.addAll(next));

  const horizontalAlignment = style.getHorizontalAlignment() ?? HorizontalAlignment.LEFT;
  return display.create(
    { fontConfiguration, spriteContainer: skinParam, atomOps: skinParam.atomOps },
    horizontalAlignment,
  );
}
