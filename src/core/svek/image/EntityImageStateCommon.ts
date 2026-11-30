/**
 * `EntityImageStateCommon`'s style statics: the `{root, element, stateDiagram, state}` query and its `name`,
 * `description` and `body` zones, each merged with the entity's stereotype. The drawing members stay in
 * `EntityImageState.ts` (legacy activity) and in the state engine until #302 ports the state images.
 *
 * Upstream overloads `getStyleStateDescription`: the public static reads the `description` zone, while the protected
 * no-argument instance method that `EntityImageStateEmptyDescription#drawU` calls reads the `name` zone
 * (`EntityImageStateCommon.java:113-116`). The second is {@link getStyleStateDescriptionOfImage} here.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageStateCommon.java:61-116
 */
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { Style } from '../../style/Style.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';

/** @see EntityImageStateCommon.java:63 */
export const STYLE: StyleQuery = StyleQueries.STATEDIAG_STATE;

/** `styleBuilder.getMergedStyle(query)`; upstream dereferences the result, so none is a `NullPointerException`. */
function merged(styleBuilder: StyleBuilder, query: StyleQuery): Style {
  const style = styleBuilder.getMergedStyle(query);
  if (style === undefined) throw new Error('NullPointerException: no state style merged');
  return style;
}

/** @see EntityImageStateCommon.java:91-94 */
export function getStyleStateName(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.add('name').withStereotype(stereotype));
}

/** @see EntityImageStateCommon.java:96-98 */
export function getStyleStateDescription(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.add('description').withStereotype(stereotype));
}

/** @see EntityImageStateCommon.java:100-102 */
export function getStyleState(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.withStereotype(stereotype));
}

/** @see EntityImageStateCommon.java:104-106 */
export function getStyleStateBody(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.add('body').withStereotype(stereotype));
}

/**
 * The protected instance `getStyleStateDescription()`: despite its name it merges the `name` zone, so an
 * empty-description state paints from the name style (`EntityImageStateEmptyDescription.java:72`).
 * @see EntityImageStateCommon.java:113-116
 */
export function getStyleStateDescriptionOfImage(stereotype: Stereotype | undefined, styleBuilder: StyleBuilder): Style {
  return merged(styleBuilder, STYLE.add('name').withStereotype(stereotype));
}
