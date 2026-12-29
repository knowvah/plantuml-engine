/**
 * The two hyperlink fields `FontConfiguration.create(skinParam, style, colors)` reads off the merged style
 * (`FontConfiguration.java:212-217`): `PName.HyperLinkColor` and `Style#getHyperlinkUnderlineStroke`. Both skinparams
 * are converted to `root` (`FromSkinparamToStyle.java`, `hyperlinkColor` and `HyperlinkUnderline`), so every text of a
 * diagram sees them, its title and legend included.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/Style.java#getHyperlinkUnderlineStroke
 */
import { UStroke } from './klimt/UStroke.js';

/** The same values as `klimt/shape/UText.ts` `FontConfiguration` fields. A thickness of 0 draws no underline
 *  (`DriverTextSvg.java`, `getUnderlineStroke().getThickness() > 0`). */
export function hyperlinkFontFields(spec: {
  readonly hyperlinkColor?: string | null | undefined;
  readonly hyperlinkUnderlineThickness?: number | undefined;
}): { hyperlinkColor?: string; hyperlinkUnderlineStroke?: UStroke } {
  return {
    ...(spec.hyperlinkColor == null ? {} : { hyperlinkColor: spec.hyperlinkColor }),
    ...(spec.hyperlinkUnderlineThickness === undefined
      ? {}
      : { hyperlinkUnderlineStroke: UStroke.withThickness(spec.hyperlinkUnderlineThickness) }),
  };
}
