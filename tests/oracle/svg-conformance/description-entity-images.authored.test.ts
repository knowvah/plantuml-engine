/**
 * Authored gate for the issues the move of description's leaf images onto core `GeneralImageBuilder` closed (#303):
 *
 * - #260: a leaf is sized with its style's shadow (`EntityImageDescription.java:167`, `ActorStickMan.java:120-122`).
 * - #294: a leaf is sized with the stroke its `#line.dashed`/`.dotted`/`.bold` gives it
 *   (`EntityImageDescription.java:168`, `Style.java:347-353`).
 * - #253: a sprite takes the colour and the size of the font where it stands in its line
 *   (`StripeSimple.java:227-232`, `CommandCreoleSprite.java:79-81`), so `<color:X>` and `<size:N>` reach it.
 * - #377: a stereotype with a sprite draws the sprite in place of its label (`EntityImageDescription.java:194-195`).
 * - A Problem Frames image reads its fonts off the skin param (`FontParam.MACHINE`, `DESIGNED_DOMAIN`,
 *   `REQUIREMENT_STEREOTYPE`: `EntityImageMachine.java:72-81`, `EntityImageRequirement.java:86-90`), and its stereotype
 *   label is cut with the skin param's guillemet, which the label's creole then leaves alone.
 * - A port is `EntityImagePort` (`EntityImagePort.java:64-143`): its label above in the upper half of its parent.
 * - `EntityImageDescription` reads its entity's style builder, the one current at its creation or the last once a
 *   `skinparam` ran (`EntityImageDescription.java:152-160`, `Entity.java:760-773`); a note, a port, a json, a map and a
 *   requirement read the diagram's last (`EntityImageNote.java:102`, `AbstractEntityImageBorder.java:61-64`).
 * - The title's alignment, the body's `MinimumWidth` and the symbol's round corner are style reads
 *   (`EntityImageDescription.java:152-166, 175-191`): the root `HorizontalAlignment` under the element's own, a usecase
 *   centred by `plantuml.skin:452-454`.
 * - A leaf draws its three styles (`EntityImageDescription.java:149-191`), an inline colour before the title style's;
 *   an SVG sprite path with no `stroke-width` of its own draws at the title style's thickness
 *   (`SvgNanoParser.java:187-215`).
 * - A hexagon's outline is its svek node's polygon, read at the draw (`EntityImageDescription.java:360-370`): the ELK
 *   maker's nodes have none, so the jar draws no outline there.
 *
 * Rows are the `.puml` files under `tests/fixtures/description-entity-images/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). `rose-usecase` is `BundledSkinTest`'s `usecase` diagram under `skin rose`.
 * `material7-common-*` are upstream's `vega/stdlib/material7/Common{Default,ChangedDefault}Sample.puml` and
 * `azure-iot-t06`/`-t04` are `vega/stdlib/azure/T06.01-azure-iot.puml` and `vega/stdlib2/azure/T04.01-azure-iot.puml`,
 * front matter stripped. Rendered as `scripts/svg-parity-survey.ts` renders a row.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { beforeAll } from 'vitest';

import type { ElkBackend } from '../../../src/core/elk/elk-backend.js';
import { loadElk } from '../../../src/core/elk/load-elk.js';
import { combineAssetStores } from '../../../src/core/asset-store.js';
import { describeAuthoredRows } from '../../helpers/authored-rows.js';
import { buildEmojiAssetsStore } from '../../helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../helpers/sprite-assets-store.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/description-entity-images');

/** Rows with 0 diffs and the jar's comments, all 2026-12-28. */
const ZERO: readonly string[] = [
  // #260
  'rose-usecase',
  'shadow-skinparam',
  'shadow-style',
  'shadow-awesome',
  'shadow-hollow',
  // #294
  'line-dashed',
  'line-dotted',
  'line-bold',
  'line-other-symbols',
  // #253
  'sprite-color-label',
  'sprite-color-note',
  'sprite-color-mono',
  'sprite-size-label',
  'material7-common-default',
  'material7-common-changed',
  // #377
  'archimate-keyword',
  'archimate-rectangle',
  'archimate-application',
  'archimate-include',
  'azure-iot-t06',
  'azure-iot-t04',
  // Problem Frames
  'problem-frames-fonts',
  'problem-frames-guillemet',
  // ports
  'port-sides',
  'port-plain',
  'port-color',
  'port-stereotype-style',
  // a display written with `\n` is one line per element; a multi-line json reaches its bodier
  // (`CommandCreateElementFull.java:328`, `CommandCreateJson.java:154`)
  'port-multiline',
  'json-multiline',
  // every path that builds a leaf's display from a string with `\n`, `\l` or `\r`: a declaration, a link end
  // (`getDummy`), and a node-style link's label, whose display its command builds (`CommandLinkElement.java:341, 462`)
  'display-decl-escapes',
  'display-dummy-bracket',
  'display-dummy-interface',
  'display-dummy-usecase',
  'display-link-end-quoted',
  'display-label-node-escapes',
  // the style builder each image reads
  'builder-positional',
  'builder-skinparam-last',
  'builder-last-images',
  // alignment, minimum width, round corner
  'align-default',
  'align-root',
  'align-own',
  'minwidth-own',
  'minwidth-all',
  'round-own',
  'round-root',
  'round-both',
  // the three styles of a leaf, and the stroke a sprite inherits
  'styled-leaf',
  'styled-leaf-inline',
  'sprite-stroke-default',
  'sprite-stroke-style',
  // per-element and per-stereotype font sizes, paints and shadow
  'fs-title',
  'fs-stereo',
  'fs-fallback',
  'stereo-font-by-name',
  'stereo-font-style',
  'paint-border',
  'paint-gradient',
  'shadow-sname',
  // the hexagon's polygon
  'hexagon-svek',
  'hexagon-lone',
  'hexagon-elk',
  // 2026-12-28: the SVG drivers run for a hidden shape, and `SvgGraphics` defines its shadow filter before it skips the element
  // (`UGraphicSvg.java:103-116`, `SvgGraphics.java:654-668`).
  'hidden-shadow',
];

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());

let elk: ElkBackend;
beforeAll(async () => {
  elk = await loadElk();
});

describeAuthoredRows({
  title: 'description entity images authored fixtures',
  fixtures: FIXTURES,
  rows: ZERO,
  options: () => ({ assetStore, includeStore: fixtureIncludeStore(), elk }),
});
