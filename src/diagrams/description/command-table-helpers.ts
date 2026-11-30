/**
 * Shared helpers for the descriptive diagram dispatch table
 * (command-table.ts and its command-group modules). Kept in a module of its
 * own, separate from any COMMANDS-shaped array of shorthand-method object
 * literals: lizard 1.23.0 miscounts brace depth when a standalone function
 * is declared immediately above such an array, bleeding the array's own
 * braces into the preceding function's NLOC.
 */

import type { DescriptiveNode } from './ast.js';
import { makeNode, parseNameSection } from './parse-helpers.js';
import { declareNode, type ParseState } from './parse-state.js';

// Trailing decorations on shorthand declarations (`(uc) #green $tag`):
// restricted to tag/stereotype/color tokens so link lines never match.
export const SHORTHAND_TRAILER = '((?:\\s*(?:\\$[\\w]+|<<[^>]+>>|#[\\w:;.#\\\\/|-]+|\\[\\[[^\\]]*\\]\\]))*)\\s*';

/**
 * {@link SHORTHAND_TRAILER} plus `as <alias>`, in ANY order and any number.
 *
 * The bracket shorthand accepts the alias and the decorations interleaved --
 * `[Consumer] <<service>> as consumer_service` puts the stereotype FIRST
 * (zozutu-82-pupa220), and `[C] as c <<s>>` puts it last -- so the alias
 * belongs inside the repetition rather than pinned ahead of it.
 *
 * It stays a CLOSED set for the same reason the base trailer is one: a
 * description command must not claim a line it cannot actually build.
 * `[*] --> state1` matches no alternative here, so the rule declines and the
 * source reaches the state factory, exactly as upstream's anchored
 * `CommandCreateElementFull` tail does (`:108-115`).
 */
export const BRACKET_TRAILER =
  '((?:\\s*(?:as\\s+\\S+|\\$[\\w]+|<<[^>]+>>|#[\\w:;.#\\\\/|-]+|\\[\\[[^\\]]*\\]\\]))*)\\s*';

export function shorthandNode(
  state: ParseState,
  name: string,
  symbol: DescriptiveNode['symbol'],
  trailer: string | undefined,
): void {
  const { id, display, stereotype, color, tags, stereotypeSprite, url } = parseNameSection(
    name + ' ' + (trailer ?? '').trim(),
  );
  declareNode(state, makeNode(id, display, symbol, stereotype, color, tags, stereotypeSprite, { url }));
}
