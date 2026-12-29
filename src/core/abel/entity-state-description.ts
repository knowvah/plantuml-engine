/**
 * `Entity#getStateDescription`'s body past `checkGroup()`: a composite state's description block, its raw body
 * lines in the `{root, element, stateDiagram, state, description}` style, created with `Display#create`
 * (`LineBreakStrategy.NONE`, `CreoleMode.FULL`). No body line is upstream's `new TextBlockEmpty()`, a 0x0 block.
 *
 * `FontConfiguration.create(skinParam, style)` (`FontConfiguration.java:208-221`) is the style's font, colour,
 * hyperlink colour and hyperlink underline, as `Style#getFontConfiguration` reads them: the underline is the style's
 * and not `skinParam.useUnderlineForHyperlink()` (`:214-217`, upstream 9529bad5339), the skinparam being converted
 * into the style (`FromSkinparamToStyle.ts`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Entity.java:614-633
 */
import { Display } from '../klimt/creole/Display.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import type { FontConfiguration } from '../klimt/shape/UText.js';
import type { Style } from '../style/Style.js';
import type { LeafImageSkinParam } from '../svek/image/AbstractEntityImage.js';
import { getStyleStateDescription } from '../svek/image/EntityImageStateCommon.js';
import type { Stereotype } from '../stereo/Stereotype.js';

/** What the description reads off its group. */
export interface StateDescriptionOwner {
  getStereotype(): Stereotype | undefined;
  getBodier(): { getRawBody(): readonly string[] };
}

/** `FontConfiguration.create(skinParam, style)`. @see FontConfiguration.java:208-221 */
export function fontConfigurationOf(skinParam: LeafImageSkinParam, style: Style): FontConfiguration {
  return bridgeFontConfiguration(style.getFontConfiguration(skinParam.getIHtmlColorSet()));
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
