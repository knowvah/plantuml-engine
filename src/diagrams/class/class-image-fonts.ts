/**
 * The fonts of a class-like leaf's texts (csq T7), each read once from the merged style its block is built with: the
 * name's from `EntityImageClassHeader`'s `styleHeader`, the members' from `EntityImageClass#getStyle`. The sizer stores
 * the face on the rows it measures, and the renderer draws the rows' own. The core port of
 * `FontConfiguration.create` (`FontConfiguration.java:212-223`) answers the values.
 */
import type { HyperlinkSpec } from '../../core/hyperlink-font.js';
import { FontStyle } from '../../core/klimt/shape/UText.js';
import { noGradient } from '../../core/paint.js';
import { callerValue, type CallerRead } from '../../core/style-caller-tier.js';
import { styleFont, stylePaint } from '../../core/style/style-reads.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import type { Theme } from '../../core/theme.js';
import type { ClassImageStyles } from './class-image-style.js';

/** The face and the hyperlink settings one block of a class box is built with. */
export type ClassFontSpec = { family: string; size: number; bold: boolean; italic: boolean } & HyperlinkSpec;

/** `FontConfiguration.create(skinParam, style, colors)` without its colour ({@link styledFontColor}). */
export function styledFontSpec(styled: StyledQuery | undefined, theme: Theme, legacy: ClassFontSpec): ClassFontSpec {
  if (styled === undefined) return legacy;
  const read: CallerRead = { theme, ...styled };
  const font = styleFont(styled.style);
  const linkColor = callerValue(read, 'HyperLinkColor', legacy.hyperlinkColor, font.hyperlinkColor);
  const linkThickness = callerValue(
    read,
    'HyperlinkUnderlineThickness',
    legacy.hyperlinkUnderlineThickness,
    font.hyperlinkUnderlineStroke?.getThickness(),
  );
  return {
    family: callerValue(read, 'FontName', legacy.family, font.family),
    size: callerValue(read, 'FontSize', legacy.size, font.size),
    bold: callerValue(read, 'FontStyle', legacy.bold, font.styles.has(FontStyle.BOLD)),
    italic: callerValue(read, 'FontStyle', legacy.italic, font.styles.has(FontStyle.ITALIC)),
    ...(linkColor === undefined ? {} : { hyperlinkColor: linkColor }),
    ...(linkThickness === undefined ? {} : { hyperlinkUnderlineThickness: linkThickness }),
  };
}

/** The colour of a class box's name (`isHeader`) or member text, before the entity's own `#text:` colour. */
export function styledFontColor(
  styles: ClassImageStyles | undefined,
  isHeader: boolean,
  theme: Theme,
  legacy: string,
): string {
  const styled = isHeader ? styles?.styleName : styles?.style;
  // A transparent colour stays `#00000000`, which the text driver skips (`DriverTextSvg.java`).
  const color = stylePaint(styled?.style, 'FontColor');
  if (styled === undefined || color === undefined) return legacy;
  return callerValue({ theme, ...styled }, 'FontColor', legacy, noGradient(color));
}

/** `style.wrapWidth()`, 0 for none (`EntityImageClassHeader.java:113`, `MethodsOrFieldsArea.java:255`). */
export function styledWrapWidth(styled: StyledQuery | undefined, theme: Theme, legacy: number): number {
  if (styled === undefined) return legacy;
  return callerValue({ theme, ...styled }, 'MaximumWidth', legacy, styled.style.wrapWidth().getMaxWidth());
}
