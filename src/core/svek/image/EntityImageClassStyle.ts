/**
 * The two styles of `EntityImageClass` (csq D3), `getStyle` and `getStyleHeader`, each merged on the entity's own
 * builder (`getEntity().getCurrentStyleBuilder()`), which the caller passes. The drawing members stay in the class engine
 * until #303 ports the class.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClass.java:161-176
 */
import type { Stereostyles } from '../../abel/Stereostyles.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../style/StyledQuery.js';
import { StyleQueries } from '../../style/StyleQueries.js';

/** The box: fill, border, stroke, corner, shadow, minimum width and the body's font. @see EntityImageClass.java:166-170 */
export function getStyle(
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
  stereostyles: Stereostyles,
): StyledQuery | undefined {
  return styledQueryOf(builder, StyleQueries.CLASSDIAG_CLASS.withStereotype(stereotype).withStereostyles(stereostyles));
}

/** The header's background only: its font is `EntityImageClassHeader`'s. @see EntityImageClass.java:172-176 */
export function getStyleHeader(
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
  stereostyles: Stereostyles,
): StyledQuery | undefined {
  return styledQueryOf(
    builder,
    StyleQueries.CLASSDIAG_CLASS_HEADER.withStereotype(stereotype).withStereostyles(stereostyles),
  );
}
