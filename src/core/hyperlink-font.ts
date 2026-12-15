/**
 * The two hyperlink fields `FontConfiguration.create(skinParam, style, colors)` reads off the merged style
 * (`FontConfiguration.java:212-217`): `PName.HyperLinkColor` and `Style#getHyperlinkUnderlineStroke`. Both skinparams
 * are converted to `root` (`FromSkinparamToStyle.java`, `hyperlinkColor` and `HyperlinkUnderline`), so every text of a
 * diagram sees them, its title and legend included.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/Style.java#getHyperlinkUnderlineStroke
 */
import { UStroke } from './klimt/UStroke.js';
import type { Theme } from './theme.js';

/** A merged style's hyperlink values; absent = the skin's (`#0000FF`, thickness 1). */
export interface HyperlinkSpec {
  hyperlinkColor?: string;
  hyperlinkUnderlineThickness?: number;
}

/** The style cascade's values for one element, completed by the two root skinparams. */
export function resolveHyperlinkSpec(
  theme: Pick<Theme, 'colors' | 'hyperlinkUnderline'>,
  cascadeColor: string | undefined,
  cascadeThickness: number | undefined,
): HyperlinkSpec {
  const color = cascadeColor ?? theme.colors.elements?.['root']?.hyperlinkColor;
  const thickness = theme.hyperlinkUnderline === false ? 0 : cascadeThickness;
  return {
    ...(color === undefined ? {} : { hyperlinkColor: color }),
    ...(thickness === undefined ? {} : { hyperlinkUnderlineThickness: thickness }),
  };
}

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
