/**
 * One property of an `object`, `map` or `json` leaf, read from its merged style (csq D3) with the theme's answer below it.
 */
import { noGradient, type Paint } from '../../core/paint.js';
import type { PName } from '../../core/style/PName.js';
import type { Style } from '../../core/style/Style.js';
import { paintOf } from './class-image-style.js';
import { scopedPaint } from './renderer-classifier-scoped-colors.js';

/** The styles of one object, map or json leaf. */
export interface ObjectImageStyles {
  /** `getStyle()`: the box, the body's font and the name's margin. */
  readonly style: Style;
  /** `getStyleHeader()`: the name's font and the header's background. */
  readonly styleHeader: Style;
}

/** The theme's two answers for one property: the kind's own `colors.elements` bucket, and what stands below it. */
export interface FlatValue<T> {
  readonly bucket: T | undefined;
  readonly root: T;
}

/**
 * One property of an object's style; `flat` answers for a hand-built leaf with no core entity.
 * `read` answers `undefined` for a value that is no value of its type.
 */
export function objectValue<T>(
  styled: Style | undefined,
  flat: FlatValue<T>,
  read: (style: Style) => T | undefined,
): T {
  if (styled === undefined) return flat.bucket ?? flat.root;
  return read(styled) ?? flat.bucket ?? flat.root;
}

/** `style.wrapWidth()` (`MethodsOrFieldsArea.java:255`, `BodierMap.java:104`, `BodierJSon.java:85`); 0 for none. */
export function objectWrapWidth(styled: Style | undefined, flat: FlatValue<number>): number {
  return objectValue(styled, flat, (style) => style.wrapWidth().getMaxWidth());
}

/** {@link objectValue} of a colour. */
export function objectPaint(styled: Style | undefined, pname: PName, flat: FlatValue<Paint>): Paint {
  return objectValue(styled, flat, (style) => {
    const paint = paintOf(style, pname);
    return paint === undefined ? undefined : scopedPaint(paint);
  });
}

/** {@link objectValue} of a font's colour; a gradient draws its first one, a relative one is resolved by the reader. */
export function objectFontColor(styled: Style | undefined, flat: FlatValue<string>): string {
  return objectValue(styled, flat, (style) => {
    const paint = paintOf(style, 'FontColor');
    return paint === undefined ? undefined : noGradient(paint);
  });
}
