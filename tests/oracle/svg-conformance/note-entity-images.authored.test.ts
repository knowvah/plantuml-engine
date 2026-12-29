/**
 * Authored gate for notes drawn by core `EntityImageNote` (#304): the note leaf of `GeneralImageBuilder.java:167-168`.
 *
 * - The body is `BodyFactory.create3` (`EntityImageNote.java:114-118`), a `BodyEnhanced2`: a block separator line
 *   (`--`, `==`, `..`, `__`, titled or not) ends a block and the next one is drawn under a rule
 *   (`BodyEnhanced2.java:84-116`), and each block is a full creole sheet (lists, tables, `<sub>`, an embedded diagram).
 * - The note's font, colours, `MinimumWidth`, `RoundCorner`, shadow and alignment come from its `note` style, signed
 *   with the entity's stereotype (`EntityImageNote.java:100-110`, `:188-189`); a `#colour;line:…` on the command wins.
 * - A note with exactly one link to a drawn node folds that link into its outline as a notch (`Opale.java:144-199`,
 *   `GraphvizImageBuilder.java:132-147`, `:324-337`); a note with no link, two links, or a link to a cluster keeps the
 *   plain folded-corner box (`EntityImageNote.java:224-242`).
 * - A note is a leaf of the pass its scope belongs to (`GroupMakerState.java:113-136`), so one inside a composite or a
 *   concurrent region is drawn, and measured, there.
 *
 * Rows are the `.puml` files under `tests/fixtures/note-entity-images/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). Rendered as `scripts/svg-parity-survey.ts` renders a row.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { combineAssetStores } from '../../../src/core/asset-store.js';
import { describeAuthoredRows } from '../../helpers/authored-rows.js';
import { buildEmojiAssetsStore } from '../../helpers/emoji-assets-store.js';
import { buildSpriteAssetsStore } from '../../helpers/sprite-assets-store.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/note-entity-images');

/** Rows with 0 diffs and the jar's comments, all 2026-12-28. */
const ZERO: readonly string[] = [
  // state: the body
  'state-m209', // #209: a `--` line is a rule, not text
  'state-seps',
  'state-creole',
  'state-embed',
  'state-emoji',
  'state-wide',
  'state-long',
  // state: style
  'state-colour',
  'state-skin',
  'state-style',
  'state-stereo',
  'state-url2',
  // state: where the note stands and what it is linked to
  'state-positions',
  'state-lr',
  'state-two',
  'state-pseudo',
  'state-hidden',
  'state-onlink',
  'state-chain3',
  'state-n2n',
  'state-comp',
  'state-regions-horiz',
  'state-regions-vert',
];

/** The emoji and OpenIconic artwork a note body may name (`<:smile:>`, `<&star>`). */
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());

describeAuthoredRows({
  title: 'notes through core EntityImageNote (#304)',
  fixtures: FIXTURES,
  rows: ZERO,
  options: () => ({ assetStore }),
});
