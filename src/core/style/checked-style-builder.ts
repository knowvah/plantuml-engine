/**
 * `abel/ISkinParam.ts:30-37` and `abel/Link.ts` type a style builder as an opaque `object` stand-in for
 * `style/StyleBuilder.java`; the one they hold is the style {@link StyleBuilder}. This is the one checked cast of that
 * seam: Java's own field is typed, so anything else is a broken invariant.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java (getCurrentStyleBuilder)
 */
import { ClassCastException } from '../real/AbstractReal.js';
import { StyleBuilder } from './StyleBuilder.js';

export function checkedStyleBuilder(opaque: object | null | undefined): StyleBuilder {
  if (!(opaque instanceof StyleBuilder)) throw new ClassCastException('ClassCastException: not a style StyleBuilder');
  return opaque;
}
