/**
 * Authored gate for the issues the description move onto the core svek driver closed (dsd T17):
 *
 * - #252: an edge label wraps at the arrow style's `wrapWidth()`, else at `maxMessageSize()` (`SvekEdge.java:288-294`);
 *   `skinparam wrapWidth` reaches the style (`FromSkinparamToStyle.java:260`).
 * - #254: an edge label is built in `CreoleMode.SIMPLE_LINE` (`SvekEdge.java:299-300`,
 *   `CreoleStripeSimpleParser.java:121-139`), so a leading `** ` or `* ` is never a bullet.
 * - #278: an empty package comes after its cluster's leaves (`GraphvizImageBuilder.java:425-427, 440-442`).
 *
 * Rows are the `.puml` files under `tests/fixtures/description-label-members/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). `azure_iot` and `k8s_example` are upstream's `vega/stdlib/azure/azure_iot.puml` and
 * `vega/stdlib/k8s/example.puml` at b066ee08c; their `stdlib2` twins are the same bytes. Rendered as
 * `scripts/svg-parity-survey.ts` renders a row.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeAuthoredRows } from '../../helpers/authored-rows.js';
import { fixtureIncludeStore } from '../../helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../helpers/sprite-assets-store.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/description-label-members');

/** Rows with 0 diffs and the jar's comments, all 2026-12-12. */
const ZERO: readonly string[] = [
  // #252
  'azure_iot',
  'label-skinparam-wrap',
  'label-arrow-max-width',
  'label-max-message-size',
  // #254
  'k8s_example',
  'label-simple-line',
  // #278
  'empty-package-after-leaf',
];

const assetStore = buildSpriteAssetsStore();

describeAuthoredRows({
  title: 'description label members authored fixtures',
  fixtures: FIXTURES,
  rows: ZERO,
  options: () => ({ assetStore, includeStore: fixtureIncludeStore() }),
});
