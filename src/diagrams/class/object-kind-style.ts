/**
 * Style resolution for the three object-diagram entity images --
 * `object` (`EntityImageObject`), `map` (`EntityImageMap`) and `json`
 * (`EntityImageJson`). Each reads ITS OWN style signature
 * `{root, element, objectDiagram, <sname>}` (`getStyleQuery()`, merged
 * with the entity stereotype) for the box and the member rows, and the
 * nested `{..., <sname>, header}` signature for the name row
 * (`getStyleHeader()`); neither involves the `class` SName.
 *
 * A leaf's own merged {@link StyledQuery} answers first; under it, and for
 * a hand-built classifier with none, stand the `<sname>` / `<sname>.header`
 * buckets `style-map-element.ts#collectElementStyleBuckets` fills.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageObject.java:93-134
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageMap.java:87-159
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/Style.java:241-253 (getUFont)
 */

import { FontStyle } from '../../core/klimt/shape/UText.js';
import { styleFont } from '../../core/style/style-reads.js';
import type { Style } from '../../core/style/Style.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import { objectValue, type ObjectImageStyles } from './class-object-value.js';
import type { Theme } from '../../core/theme.js';
import type { FontSpec } from '../../core/measurer.js';
import type { ElementColors } from '../../core/theme.js';

/** The kinds whose entity image owns an `objectDiagram` style signature. */
export type ObjectKind = 'object' | 'map' | 'json';

/** True for `object` / `map` / `json`. */
export function isObjectKind(kind: string): kind is ObjectKind {
  return kind === 'object' || kind === 'map' || kind === 'json';
}

const familyOf = (style: Style): string => styleFont(style).family;
const sizeOf = (style: Style): number => styleFont(style).size;
const faceOf = (style: Style): { bold: boolean; italic: boolean } => {
  const { styles } = styleFont(style);
  return { bold: styles.has(FontStyle.BOLD), italic: styles.has(FontStyle.ITALIC) };
};

/** A fully resolved font (family + size + bold/italic flags). */
export interface ObjectKindFont {
  readonly family: string;
  readonly size: number;
  readonly bold: boolean;
  readonly italic: boolean;
}

/** Only the header-font properties a `<style>` block actually set. */
export interface HeaderFontOverride {
  readonly family?: string;
  readonly size?: number;
  readonly bold?: boolean;
  readonly italic?: boolean;
}

function bucketOf(theme: Theme, kind: ObjectKind): ElementColors | undefined {
  return theme.colors.elements?.[kind];
}

function fontFlags(style: ElementColors['fontStyle']): { bold: boolean; italic: boolean } {
  return { bold: style?.bold === true, italic: style?.italic === true };
}

/** First stereotype-scoped `FontSize` hit (`withStereotype(stereotype)`,
 *  `EntityImageObject.java:132-134`): it wins over the plain and header
 *  sizes alike -- jar-verified `object/tenalu-53-meri239`. */
function stereoFontSize(bucket: ElementColors | undefined, tags: readonly string[]): number | undefined {
  const byStereo = bucket?.fontSizeByStereo;
  if (byStereo === undefined) return undefined;
  return tags.map((t) => byStereo[t.toLowerCase()]).find((v) => v !== undefined);
}

/**
 * The font of the member rows / cells: `getStyle().getFontConfiguration(..)`
 * (`EntityImageMap.java:106`, `MethodsOrFieldsArea.java:240`
 * `FontConfiguration.create(skinParam, style, colors)`), i.e. the
 * `<sname>` style's FontName / FontSize / FontStyle over the diagram default.
 */
export function resolveObjectBodyFont(
  theme: Theme,
  kind: ObjectKind,
  tags: readonly string[],
  styles?: ObjectImageStyles,
): ObjectKindFont {
  const bucket = bucketOf(theme, kind);
  const styled = styles?.style;
  const size = { bucket: stereoFontSize(bucket, tags) ?? bucket?.fontSize, root: theme.fontSize };
  const face = { bucket: bucket?.fontStyle, root: undefined };
  return {
    family: objectValue(styled, 'FontName', theme, { bucket: bucket?.fontFamily, root: theme.fontFamily }, familyOf),
    size: objectValue(styled, 'FontSize', theme, size, sizeOf),
    ...fontFlags(objectValue<ElementColors['fontStyle']>(styled, 'FontStyle', theme, face, faceOf)),
  };
}

/**
 * The name row's font overrides: `getStyleHeader().getFontConfiguration(..)`
 * (`EntityImageObject.java:98`). The header signature extends the plain one,
 * so each property is the `header { }` value when set, else the `<sname>`
 * value. With `styles`, family and size are always answered; without them a
 * property neither sets is left out (the caller keeps the theme default).
 */
export function resolveHeaderFontOverride(
  theme: Theme,
  kind: ObjectKind,
  tags: readonly string[],
  styles?: ObjectImageStyles,
): HeaderFontOverride {
  const bucket = bucketOf(theme, kind);
  if (styles !== undefined) return styledHeaderFont(theme, bucket, tags, styles.styleHeader);
  if (bucket === undefined) return {};
  const size = stereoFontSize(bucket, tags) ?? bucket.headerFontSize ?? bucket.fontSize;
  const family = bucket.headerFontFamily ?? bucket.fontFamily;
  const { bold, italic } = fontFlags(bucket.headerFontStyle ?? bucket.fontStyle);
  return {
    ...(family !== undefined ? { family } : {}),
    ...(size !== undefined ? { size } : {}),
    ...(bold ? { bold } : {}),
    ...(italic ? { italic } : {}),
  };
}

function styledHeaderFont(
  theme: Theme,
  bucket: ElementColors | undefined,
  tags: readonly string[],
  styled: StyledQuery,
): HeaderFontOverride {
  const family = { bucket: bucket?.headerFontFamily, root: bucket?.fontFamily ?? theme.fontFamily };
  const size = {
    bucket: bucket?.headerFontSize,
    root: stereoFontSize(bucket, tags) ?? bucket?.fontSize ?? theme.fontSize,
  };
  const face = { bucket: bucket?.headerFontStyle, root: bucket?.fontStyle };
  return {
    family: objectValue(styled, 'FontName', theme, family, familyOf),
    size: objectValue(styled, 'FontSize', theme, size, sizeOf),
    ...fontFlags(objectValue<ElementColors['fontStyle']>(styled, 'FontStyle', theme, face, faceOf)),
  };
}

/** The measurer font of the name row: {@link HeaderFontOverride} over the
 *  diagram default. */
export function headerFontSpec(theme: Theme, font: HeaderFontOverride): FontSpec {
  return {
    family: font.family ?? theme.fontFamily,
    size: font.size ?? theme.fontSize,
    ...(font.bold === true ? { weight: 'bold' as const } : {}),
    ...(font.italic === true ? { style: 'italic' as const } : {}),
  };
}
