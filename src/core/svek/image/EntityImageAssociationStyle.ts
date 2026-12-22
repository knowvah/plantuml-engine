/**
 * The style of `EntityImageAssociation` (csq D3), the diamond of an n-ary association: fill, border, stroke and shadow, on
 * the diagram's builder. No stereotype: upstream asks without one.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageAssociation.java:66-88
 */
import type { SName } from '../../style/SName.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../style/StyledQuery.js';
import { StyleQueries } from '../../style/StyleQueries.js';

/** `getStyle()`; `styleName` is `getStyleName()`. @see EntityImageAssociation.java:66-73 */
export function getStyle(builder: StyleBuilder, styleName: SName): StyledQuery | undefined {
  return styledQueryOf(builder, StyleQueries.DIAMOND.add(styleName));
}
