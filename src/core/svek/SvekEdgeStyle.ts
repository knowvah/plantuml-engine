/**
 * The two styles of a link (csq D3), on whatever builder the reader asks: the link's own for its line, its label and its
 * quantifiers, the diagram's for the label's wrap width, an ELK edge and the neighbourhood stubs.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:289-294,869-873,925-926
 */
import type { Stereotype } from '../stereo/Stereotype.js';
import type { SName } from '../style/SName.js';
import type { StyleBuilder } from '../style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../style/StyledQuery.js';
import { StyleQueries } from '../style/StyleQueries.js';
import { getDefaultStyleDefinition } from './SvekEdge.js';

/**
 * `getMergedStyle(getDefaultStyleDefinition(stereotype))`; `styleName` is `diagramType().getStyleName()`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:116-122
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/MyElkEdge.java:140-144
 */
export function getArrowStyle(
  builder: StyleBuilder,
  styleName: SName,
  stereotype: Stereotype | undefined,
): StyledQuery | undefined {
  return styledQueryOf(builder, getDefaultStyleDefinition(styleName, stereotype));
}

/** `getMergedStyle(getStyleArrowCardinality(stereotype))`. @see GraphvizImageBuilder.java:124-130 */
export function getCardinalityStyle(
  builder: StyleBuilder,
  styleName: SName,
  stereotype: Stereotype | undefined,
): StyledQuery | undefined {
  return styledQueryOf(builder, StyleQueries.ARROW_CARDINALITY.add(styleName).withStereotype(stereotype));
}
