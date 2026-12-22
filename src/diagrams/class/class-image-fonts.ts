/**
 * The fonts of a class-like leaf's texts (csq T7), each read once from the merged style its block is built with: the
 * name's from `EntityImageClassHeader`'s `styleHeader`, the members' from `EntityImageClass#getStyle`. The sizer stores
 * the face on the rows it measures, and the renderer draws the rows' own. The core port of
 * `FontConfiguration.create` (`FontConfiguration.java:212-223`) answers the values.
 */
import type { HyperlinkSpec } from '../../core/hyperlink-font.js';
import { FontStyle } from '../../core/klimt/shape/UText.js';
import { noGradient } from '../../core/paint.js';
import { styleFont, stylePaint } from '../../core/style/style-reads.js';
import type { Style } from '../../core/style/Style.js';
import type { ClassImageStyles } from './class-image-style.js';

/** The face and the hyperlink settings one block of a class box is built with. */
export type ClassFontSpec = { family: string; size: number; bold: boolean; italic: boolean } & HyperlinkSpec;

/** `FontConfiguration.create(skinParam, style, colors)` without its colour ({@link styledFontColor}). */
export function styledFontSpec(styled: Style | undefined, legacy: ClassFontSpec): ClassFontSpec {
  if (styled === undefined) return legacy;
  const { family, size, styles, hyperlinkColor, hyperlinkUnderlineStroke } = styleFont(styled);
  const thickness = hyperlinkUnderlineStroke?.getThickness();
  return {
    family,
    size,
    bold: styles.has(FontStyle.BOLD),
    italic: styles.has(FontStyle.ITALIC),
    ...(hyperlinkColor === undefined ? {} : { hyperlinkColor }),
    ...(thickness === undefined ? {} : { hyperlinkUnderlineThickness: thickness }),
  };
}

/** The colour of a class box's name (`isHeader`) or member text, before the entity's own `#text:` colour. */
export function styledFontColor(styles: ClassImageStyles | undefined, isHeader: boolean, legacy: string): string {
  const styled = isHeader ? styles?.styleName : styles?.style;
  // A transparent colour stays `#00000000`, which the text driver skips (`DriverTextSvg.java`).
  const color = stylePaint(styled, 'FontColor');
  return color === undefined ? legacy : noGradient(color);
}

/** `style.wrapWidth()`, 0 for none (`EntityImageClassHeader.java:113`, `MethodsOrFieldsArea.java:255`). */
export function styledWrapWidth(styled: Style | undefined, legacy: number): number {
  return styled === undefined ? legacy : styled.wrapWidth().getMaxWidth();
}
