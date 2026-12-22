/**
 * The style of `EntityImageBranch` (csq D3), a `diamond` leaf, on the diagram's builder. It names the activity diagram's
 * diamond in every diagram, with no stereotype.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageBranch.java:60-86
 */
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import { styledQueryOf, type StyledQuery } from '../../style/StyledQuery.js';
import { StyleQueries } from '../../style/StyleQueries.js';

/** `getStyle()`. @see EntityImageBranch.java:62-65 */
export function getStyle(builder: StyleBuilder): StyledQuery | undefined {
  return styledQueryOf(builder, StyleQueries.ACTIVITYDIAG_ACTIVITY_DIAMOND);
}
