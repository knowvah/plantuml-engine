/**
 * The style of `EntityImageAssociationPoint` (csq D3), the dot of an association class: its `LineColor` alone, on the
 * diagram's builder.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageAssociationPoint.java:68-81
 */
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import type { Style } from '../../style/Style.js';
import { StyleQueries } from '../../style/StyleQueries.js';

/** `getStyle()`. @see EntityImageAssociationPoint.java:67-74 */
export function getStyle(builder: StyleBuilder, stereotype: Stereotype | undefined): Style | undefined {
  return builder.getMergedStyle(StyleQueries.CLASSDIAG_ARROW.withStereotype(stereotype));
}
