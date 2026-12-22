/**
 * The styles of the object family (csq D3): `EntityImageObject`, `EntityImageMap` and `EntityImageJson` hold the same three
 * methods over their own query, each merged on the diagram's builder (`getSkinParam().getCurrentStyleBuilder()`). None
 * takes the entity's stereostyles.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageObject.java:122-141
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageMap.java:136-155
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageJson.java:138-157
 */
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../style/StyledQuery.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { JSON_HEADER_STYLE_SIGNATURE, JSON_STYLE_SIGNATURE, jsonStereotypeStyleQuery } from './EntityImageJson.js';
import { MAP_HEADER_STYLE_SIGNATURE, MAP_STYLE_SIGNATURE, mapStereotypeStyleQuery } from './EntityImageMap.js';

/** Which of the three images draws the leaf: `LeafType.OBJECT`, `MAP` or `JSON`. */
export type ObjectImage = 'object' | 'map' | 'json';

interface ImageQueries {
  readonly style: StyleQuery;
  readonly header: StyleQuery;
  readonly stereotype: (stereotype: Stereotype | undefined) => StyleQuery;
}

const IMAGE_QUERIES: Readonly<Record<ObjectImage, ImageQueries>> = {
  object: {
    style: StyleQueries.OBJECTDIAG_OBJECT,
    header: StyleQueries.OBJECTDIAG_OBJECT_HEADER,
    stereotype: (stereotype) => StyleQueries.OBJECTDIAG_OBJECT.add('stereotype').forStereotypeItself(stereotype),
  },
  map: { style: MAP_STYLE_SIGNATURE, header: MAP_HEADER_STYLE_SIGNATURE, stereotype: mapStereotypeStyleQuery },
  json: { style: JSON_STYLE_SIGNATURE, header: JSON_HEADER_STYLE_SIGNATURE, stereotype: jsonStereotypeStyleQuery },
};

/** The box and the body's font. @see EntityImageObject.java:133-136 */
export function getStyle(
  image: ObjectImage,
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
): StyledQuery | undefined {
  return styledQueryOf(builder, IMAGE_QUERIES[image].style.withStereotype(stereotype));
}

/** The title's font and background. @see EntityImageObject.java:138-141 */
export function getStyleHeader(
  image: ObjectImage,
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
): StyledQuery | undefined {
  return styledQueryOf(builder, IMAGE_QUERIES[image].header.withStereotype(stereotype));
}

/** `styleStereo`, the stereotype's font. @see EntityImageObject.java:122-126 */
export function getStyleStereotype(
  image: ObjectImage,
  builder: StyleBuilder,
  stereotype: Stereotype | undefined,
): StyledQuery | undefined {
  return styledQueryOf(builder, IMAGE_QUERIES[image].stereotype(stereotype));
}
