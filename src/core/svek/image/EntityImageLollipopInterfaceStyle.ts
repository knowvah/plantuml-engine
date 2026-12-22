/**
 * The style of `EntityImageLollipopInterface` (csq D3): a `()` lollipop's fill, border, shadow and label font, on the
 * diagram's builder.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageLollipopInterface.java:69-98
 */
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { SName } from '../../style/SName.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../style/StyledQuery.js';
import { StyleQueries } from '../../style/StyleQueries.js';

/** `getStyleQuery()` merged; `styleName` is `getStyleName()`. @see EntityImageLollipopInterface.java:69-71,81-82,97 */
export function getStyle(
  builder: StyleBuilder,
  styleName: SName,
  stereotype: Stereotype | undefined,
): StyledQuery | undefined {
  return styledQueryOf(builder, StyleQueries.CIRCLE.add(styleName).withStereotype(stereotype));
}
