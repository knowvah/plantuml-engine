/**
 * Authored gate for notes drawn by core `EntityImageNote` (#304): the note leaf of `GeneralImageBuilder.java:167-168`,
 * and a class member's tips drawn by core `EntityImageTips` (`GeneralImageBuilder.java:224-225`).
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

import { beforeAll } from 'vitest';

import { combineAssetStores } from '../../../src/core/asset-store.js';
import type { ElkBackend } from '../../../src/core/elk/elk-backend.js';
import { loadElk } from '../../../src/core/elk/load-elk.js';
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
  // description: the notch stops where the other node's border pulls it (`EntityImageNote.java:241-254`)
  'desc-folder-tab',
  // a link read as folded when its ends are built keeps no arrowhead once the fold is refused (`SvekEdge.java:729`,
  // `:821-822`, `Link.java:234-236`)
  'desc-chain',
  // description: the body
  'desc-m202a', // #202: an emoji in a note draws its artwork
  'desc-m202b',
  'desc-seps',
  'desc-creole',
  'desc-embed',
  'desc-emoji',
  'desc-sprite',
  'desc-wide',
  // description: style
  'desc-m256a', // #256: the note style's `FontSize` and `MinimumWidth` size the note
  'desc-m256b',
  'desc-colour',
  'desc-skin',
  'desc-style',
  'desc-stereo',
  'desc-url',
  'desc-dark',
  'desc-hand',
  // description: where the note stands and what it is linked to
  'desc-positions',
  'desc-lr',
  'desc-two',
  'desc-shapes',
  'desc-hidden',
  'desc-onlink',
  'desc-groups',
  'desc-lone',
  'desc-elk',
  // class: the body
  'class-seps',
  'class-titled',
  'class-creole',
  'class-lists',
  'class-table',
  // a cell's and a line's alignment marker (`StripeSimple.java:148`, `:160-197`)
  'class-cellalign',
  'class-cellalign2',
  'class-linealign',
  'class-embed',
  'class-emoji',
  'class-sprite',
  'class-wide',
  'class-wrap',
  'class-empty2',
  // class: style
  'class-colour2',
  'class-skin',
  'class-style', // #256: the note style's `FontSize` and `MinimumWidth` size the note
  'class-stereo',
  'class-align',
  'class-shadow',
  'class-noteshadow',
  'class-classshadow',
  'class-dark',
  'class-mono',
  'class-url', // only the block form keeps its link (`CommandFactoryNoteOnEntity.java:202`, `:256-262`)
  'class-tags',
  'class-tags-remove',
  'class-tags-remove-block',
  'class-tags-hide',
  'class-tags-restore',
  // class: where the note stands and what it is linked to
  'class-positions',
  'class-lr',
  'class-free',
  'class-two',
  'class-onlink2',
  'class-n2n', // #270: a note's links to other notes and to groups count (`GraphvizImageBuilder.java:132`, `:367`)
  'class-pkg',
  'class-ns',
  'class-hidden',
  'class-remove',
  'class-chain',
  'class-last',
  'class-obj',
  'class-iface',
  'class-together',
  'class-kermor',
  // class: a member's tips, one leaf per side (`EntityImageTips.java:68-205`, `CommandFactoryTipOnEntity.java:212-259`)
  'class-tips',
  'class-tips-colour',
  'class-tips-miss',
  'class-tips-lr',
  'class-tips-style',
  'class-tips-obj',
  'class-tips-quoted',
];

/** The emoji and OpenIconic artwork a note body may name (`<:smile:>`, `<&star>`). */
const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());

let elk: ElkBackend | undefined;
beforeAll(async () => {
  elk = await loadElk();
});

describeAuthoredRows({
  title: 'notes through core EntityImageNote (#304)',
  fixtures: FIXTURES,
  rows: ZERO,
  options: () => ({ assetStore, elk }),
});
