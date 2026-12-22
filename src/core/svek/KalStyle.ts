/**
 * The style of `Kal` (csq D3), a link end's qualifier box: fill, border and font, on the diagram's builder, with the
 * stereotype and stereostyles of the qualified class.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Kal.java:87-98
 */
import type { Stereostyles } from '../abel/Stereostyles.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import type { StyleBuilder } from '../style/StyleBuilder.js';
import type { Style } from '../style/Style.js';
import { StyleQueries } from '../style/StyleQueries.js';

/** `this.style`. @see Kal.java:93-95 */
export function getStyle(
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
  stereostyles: Stereostyles,
): Style | undefined {
  return builder.getMergedStyle(
    StyleQueries.CLASSDIAG_CLASS_QUALIFIED.withStereotype(stereotype).withStereostyles(stereostyles),
  );
}
