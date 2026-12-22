/**
 * The styles `EntityImageClassHeader` merges (csq D3), every one on the diagram's builder
 * (`getSkinParam().getCurrentStyleBuilder()`), unlike `EntityImageClass`'s. `styleHeader` and `styleGeneric` are locals
 * of the constructor upstream.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClassHeader.java:78-260
 */
import { LeafType } from '../../abel/LeafType.js';
import type { Stereostyles } from '../../abel/Stereostyles.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../style/StyledQuery.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';

/** `styleHeader`: the class name's font and wrap width. @see EntityImageClassHeader.java:99-101 */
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

/** `styleStereo`: the font of the stereotype and of the generic's text. @see EntityImageClassHeader.java:82-86 */
export function getStyleStereotype(builder: StyleBuilder, stereotype: Stereotype | undefined): StyledQuery | undefined {
  return styledQueryOf(builder, StyleQueries.CLASSDIAG_CLASS.add('stereotype').forStereotypeItself(stereotype));
}

/** `styleGeneric`: the generic box's fill and border. @see EntityImageClassHeader.java:142-144 */
export function getStyleGeneric(
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
  stereostyles: Stereostyles,
): StyledQuery | undefined {
  return styledQueryOf(
    builder,
    StyleQueries.CLASSDIAG_CLASS_GENERIC.withStereotype(stereotype).withStereostyles(stereostyles),
  );
}

/** The cases of `spotStyleSignature`'s switch. @see EntityImageClassHeader.java:198-228 */
const SPOT_QUERIES: Partial<Readonly<Record<LeafType, StyleQuery>>> = {
  [LeafType.ANNOTATION]: StyleQueries.SPOT_ANNOTATION,
  [LeafType.ABSTRACT_CLASS]: StyleQueries.SPOT_ABSTRACT_CLASS,
  [LeafType.CLASS]: StyleQueries.SPOT_CLASS,
  [LeafType.INTERFACE]: StyleQueries.SPOT_INTERFACE,
  [LeafType.ENUM]: StyleQueries.SPOT_ENUM,
  [LeafType.ENTITY]: StyleQueries.SPOT_ENTITY,
  [LeafType.PROTOCOL]: StyleQueries.SPOT_PROTOCOL,
  [LeafType.STRUCT]: StyleQueries.SPOT_STRUCT,
  [LeafType.EXCEPTION]: StyleQueries.SPOT_EXCEPTION,
  [LeafType.METACLASS]: StyleQueries.SPOT_META_CLASS,
  [LeafType.STEREOTYPE]: StyleQueries.SPOT_STEREOTYPE,
  [LeafType.DATACLASS]: StyleQueries.SPOT_DATA_CLASS,
  [LeafType.RECORD]: StyleQueries.SPOT_RECORD,
};

/**
 * `getMergedStyle(spotStyleSignature(leafType))`: the circled character's border, fill and letter colour. No stereotype:
 * upstream asks by leaf type alone.
 * @see EntityImageClassHeader.java:176
 */
export function getStyleSpot(builder: StyleBuilder, leafType: LeafType): StyledQuery | undefined {
  const query = SPOT_QUERIES[leafType];
  if (query === undefined) throw new Error(`IllegalStateException: no spot for ${leafType}`);
  return styledQueryOf(builder, query);
}
