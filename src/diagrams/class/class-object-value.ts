/**
 * One property of an `object`, `map` or `json` leaf, read from its merged style (csq D3) with the theme's answer below it.
 */
import { noGradient, type Paint } from '../../core/paint.js';
import { isCallerDefault } from '../../core/style-caller-theme.js';
import type { PName } from '../../core/style/PName.js';
import type { Style } from '../../core/style/Style.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import type { Theme } from '../../core/theme.js';
import { paintOf } from './class-image-style.js';
import { scopedPaint } from './renderer-classifier-scoped-colors.js';

/** The styles of one object, map or json leaf. */
export interface ObjectImageStyles {
  /** `getStyle()`: the box, the body's font and the name's margin. */
  readonly style: StyledQuery;
  /** `getStyleHeader()`: the name's font and the header's background. */
  readonly styleHeader: StyledQuery;
}

/** The theme's two answers for one property: the kind's own `colors.elements` bucket, and what stands below it. */
export interface FlatValue<T> {
  readonly bucket: T | undefined;
  readonly root: T;
}

/**
 * One property of an object's style. A caller theme reaches it only where neither the document nor a bucket for the kind
 * says anything (csq D4: the reach it had before csq, when a bucket always yielded to the style's own answer).
 * `read` answers `undefined` for a value that is no value of its type.
 */
export function objectValue<T>(
  styled: StyledQuery | undefined,
  pname: PName,
  theme: Theme,
  flat: FlatValue<T>,
  read: (style: Style) => T | undefined,
): T {
  if (styled === undefined) return flat.bucket ?? flat.root;
  const { style, query } = styled;
  if (flat.bucket === undefined && isCallerDefault(theme, query, pname, style.value(pname))) return flat.root;
  return read(style) ?? flat.bucket ?? flat.root;
}

/** `style.wrapWidth()` (`MethodsOrFieldsArea.java:255`, `BodierMap.java:104`, `BodierJSon.java:85`); 0 for none. */
export function objectWrapWidth(styled: StyledQuery | undefined, theme: Theme, flat: FlatValue<number>): number {
  return objectValue(styled, 'MaximumWidth', theme, flat, (style) => style.wrapWidth().getMaxWidth());
}

/** {@link objectValue} of a colour. */
export function objectPaint(
  styled: StyledQuery | undefined,
  pname: PName,
  theme: Theme,
  flat: FlatValue<Paint>,
): Paint {
  return objectValue(styled, pname, theme, flat, (style) => {
    const paint = paintOf(style, pname);
    return paint === undefined ? undefined : scopedPaint(paint);
  });
}

/** {@link objectValue} of a font's colour; a gradient draws its first one, a relative one is resolved by the reader. */
export function objectFontColor(styled: StyledQuery | undefined, theme: Theme, flat: FlatValue<string>): string {
  return objectValue(styled, 'FontColor', theme, flat, (style) => {
    const paint = paintOf(style, 'FontColor');
    return paint === undefined ? undefined : noGradient(paint);
  });
}
