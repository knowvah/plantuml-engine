/**
 * Link-line command for the descriptive diagram dispatch table (rule 9 of
 * the original command-table.ts COMMANDS array). Split out of
 * command-table.ts to stay under the line cap; order preserved (must run
 * before the bracket (10) and paren (11) shorthands).
 */

import type { Command } from './command-table-types.js';
import { LINK_LINE_RE, parseLinkLine } from './link-grammar.js';
import { executeLinkLine } from './link-entities.js';
import { resolveEndpointNamespace } from './parse-state-entities.js';

/**
 * Order matters: patterns are tested top-to-bottom; first match wins.
 */
export const LINK_COMMANDS: readonly Command[] = [
  // 9. Links — MUST come before bracket (10) and paren (11) shorthands.
  //    Full CommandLinkElement.java grammar (see link-grammar.ts): endpoint
  //    shapes ([Comp], () IFace, (UseCase), :Actor:, bare/quoted identifier),
  //    LinkDecor head tokens, direction hints (-r->, -left->), inline
  //    [#color,style] brackets, and qualifier labels ("1" --> "0..*").
  {
    pattern: LINK_LINE_RE,
    execute(state, match) {
      // LINK_LINE_RE always carries named capture groups, so `.groups` is
      // never undefined when the pattern matches (see parseLinkLine).
      const parsed = parseLinkLine(match.groups!);
      const from = resolveEndpointNamespace(state, parsed.from);
      const to = resolveEndpointNamespace(state, parsed.to);
      executeLinkLine(state, match.groups!, parsed, from, to);
    },
  },
];
