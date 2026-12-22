/**
 * The style of `EntityImagePort` (csq D3): fill, border and label font, on the diagram's builder
 * (`AbstractEntityImageBorder#getStyle`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImagePort.java:71-74
 */
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { SName } from '../../style/SName.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../style/StyledQuery.js';
import { StyleQueries } from '../../style/StyleQueries.js';

/** `getStyle()`; `styleName` is `getStyleName()`. @see AbstractEntityImageBorder.java:61-64 */
export function getStyle(
  builder: StyleBuilder,
  styleName: SName,
  stereotype: Stereotype | undefined,
): StyledQuery | undefined {
  return styledQueryOf(builder, StyleQueries.PORT.add(styleName).withStereotype(stereotype));
}
