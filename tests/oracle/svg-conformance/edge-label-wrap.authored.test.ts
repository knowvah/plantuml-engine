/**
 * Authored gate for #252 outside description: an edge label wraps at the arrow style's `wrapWidth()`, else at
 * `maxMessageSize()` (`SvekEdge.java:288-294`), and `skinparam wrapWidth` reaches the style
 * (`FromSkinparamToStyle.java:260`). Class, object, state and legacy activity build their link labels through the same
 * core code as description (`src/core/svek/svek-edge-texts.ts`), so each has the three probes that
 * `description-label-members` has. `class-quantifier-wrap` shows that the two quantifiers of a link are not wrapped.
 *
 * Rows are the `.puml` files under `tests/fixtures/edge-label-wrap/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`).
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeAuthoredRows } from '../../helpers/authored-rows.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/edge-label-wrap');

/** Rows with 0 diffs and the jar's comments, all 2026-12-28. */
const ZERO: readonly string[] = [
  'class-skinparam-wrap',
  'class-arrow-max-width',
  'class-max-message-size',
  'class-quantifier-wrap',
  'object-skinparam-wrap',
  'state-skinparam-wrap',
  'state-arrow-max-width',
  'state-max-message-size',
  'activity-skinparam-wrap',
  'activity-arrow-max-width',
  'activity-max-message-size',
];

describeAuthoredRows({ title: 'edge label wrap authored fixtures', fixtures: FIXTURES, rows: ZERO });
