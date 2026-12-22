/**
 * PORT-ONLY: a merged style with the query that asked for it. Upstream reads `getMergedStyle(getStyleQuery())` where it
 * draws; the port merges once, stores the answer on the element, and the caller tier (`style-caller-tier.ts`) asks the
 * untouched default skin the same query. `Style#getQuery` answers the matching rules' own union, not that query.
 */
import type { Style } from './Style.js';
import type { StyleBuilder } from './StyleBuilder.js';
import type { StyleQuery } from './StyleQuery.js';

export interface StyledQuery {
  readonly style: Style;
  readonly query: StyleQuery;
}

/** `builder.getMergedStyle(query)` with `query`; `undefined` where nothing merges (never on a complete skin). */
export function styledQueryOf(builder: StyleBuilder, query: StyleQuery): StyledQuery | undefined {
  const style = builder.getMergedStyle(query);
  return style === undefined ? undefined : { style, query };
}
