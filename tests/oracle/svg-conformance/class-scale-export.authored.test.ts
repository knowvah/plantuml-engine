/**
 * Authored gate for the export scale (#344, #198, #406): upstream scales a document once, at export, over the block, its
 * chrome and its margin (`core/TextBlockExporter.java:171-178, 310-320`), and formats each number as it draws it
 * (`klimt/drawing/svg/SvgGraphics.java:540-542`).
 *
 * Rows are the `.puml` files under `tests/fixtures/class-scale-export/<set>/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`), at the 1b659af4e pin. Rendered as `scripts/svg-parity-survey.ts` renders a row.
 */
import { beforeAll } from 'vitest';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { combineAssetStores, type ElkBackend, type RenderOptions } from '../../../src/index.js';
import { describeAuthoredPages, describeAuthoredRows } from '../../helpers/authored-rows.js';
import { buildEmojiAssetsStore } from '../../helpers/emoji-assets-store.js';
import { fixtureIncludeStore } from '../../helpers/fixture-include-store.js';
import { buildSpriteAssetsStore } from '../../helpers/sprite-assets-store.js';
import { prepareElkOnce } from './render-fixture-class.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/class-scale-export');

const assetStore = combineAssetStores(buildSpriteAssetsStore(), buildEmojiAssetsStore());
let elk: ElkBackend | undefined;

beforeAll(async () => {
  elk = await prepareElkOnce();
});

const options = (): RenderOptions => ({ assetStore, includeStore: fixtureIncludeStore(), elk });

describeAuthoredRows({
  title: 'class-scale-export: what the shared exporter draws in the other engines',
  fixtures: join(FIXTURES, 'engines'),
  rows: [
    // A text that reads like an attribute is text (`SvgGraphics.java:540-542` formats numbers, never a string).
    'state-text',
    'sequence-text',
    'description-text',
    'unscaled-text',
    // Nor does the colour mapper read a text (`DriverRectangleSvg.java:90-104` maps a shape's paint).
    'state-mono-text',
    'sequence-mono-text',
    'activity-mono-text',
    'description-mono-text',
    // `maybeDrawBorder` (`core/TextBlockExporter.java:326-343`) has no branch per diagram type.
    'state-border-title',
    'state-border-title-scale',
    'state-border-thick',
    'state-border-roundplain',
    'state-border-monochrome',
    // The corner is a skinparam (`SkinParam.java:911-925`), so a `<style>` one leaves the border square.
    'state-border-corner-root',
    // A border thicker than the document draws nothing (`SvgGraphics.java:618-619`).
    // Chen EER and legacy activity are exported by the same core module as state (`titled-text-block-export.ts`).
    'chen-border',
    'chen-border-title-scale',
    'legacy-activity-border',
    'legacy-activity-border-title-scale',
    // Unchromed and scaled: the root's `width` and `height` are `format(maxX)`, untruncated (`SvgGraphics.java:854-855`).
    'state-scale',
    // 610 x 1.4 is 853.9999999999999: `style` and `viewBox` say 853, `height` says 854.
    'state-scale-truncated',
    'chen-scale',
    'legacy-activity-scale',
    // Under a mainframe the block is drawn in its raw svek frame (`DiagramChromeFactory.java:298-304`).
    'chen-mainframe',
    'legacy-activity-mainframe',
    'legacy-activity-mainframe-title',
    'state-border-overthick',
    'sequence-border-overthick',
    'activity-border-overthick',
    'description-border-overthick',
    'description-border-overthick-plain',
    'sequence-border-monochrome',
    'activity-border',
    'activity-border-title',
    'activity-border-title-scale',
    'activity-border-scale',
    'activity-border-thick',
    'activity-border-thick-only',
    'activity-border-round',
    'activity-border-monochrome',
    'description-border',
    'description-border-title',
    'description-border-title-scale',
    'description-border-scale',
    'description-border-thick',
    'description-border-thick-only',
    'description-border-round',
    'description-border-monochrome',
    // An ELK body, and a handwritten one, whose border the filter leaves alone (`:282-286`).
    'description-border-elk',
    'description-border-hand',
    // A warning banner is the only chrome.
    'description-border-banner',
    // The background rect is `format(maxX)` by `format(maxY)` (`SvgGraphics.java:864-867`).
    'state-background',
  ],
  options,
});

describeAuthoredRows({
  title: 'class-scale-export: class',
  fixtures: join(FIXTURES, 'class'),
  rows: [
    // The border: around the title and the margin, by thickness alone, with a corner, through the colour mapper.
    'border-title',
    'border-thick',
    'border-thick-only',
    'border-roundplain',
    'border-monochrome',
    'border-scheme',
    'border-overthick',
    'border-corner-root',
    'border-corner-class',
    'border-corner-both',
    // #344: the title, the margin and the canvas scale with the body, by `scale` and by `dpi`.
    'dpi-title',
    'scale-title',
    'title-text',
    'empty-title',
    'mainframe',
    'legend-all',
    'small',
    'cerulean',
    // Each `scale` form reads the chrome-composed dimension (`TextBlockExporter.java:310-320`).
    'maxw',
    'scaleh',
    'scalewh',
    'single-maxw',
    'single-leaf',
    'margin',
    // The document around a scaled body: border, background, shadow, colours, hover rule.
    'border',
    'border-title-scale',
    'border-round',
    'bg',
    'bggrad',
    'grad',
    'shadow',
    'monochrome',
    'hover',
    'hover-transparent',
    'hover-alpha',
    'hover-gradient',
    'hover-none',
    'scheme-half',
    // #406: a sprite's path is drawn at 1x, so `USegment#affine` never meets its cubics (`USegment.java:93-111`).
    'emoji',
    'emoji-dpi',
    'sprite',
    'sprite-jar',
    'sprite-jar-dpi',
    'svgsprite',
    'stack',
    'img',
    // Text that reads like an attribute.
    'textattr',
    'textattr-title',
    'tooltip-scale',
    'tooltip-title',
    'tooltip-mono',
    'mono-text',
    'header-dollar',
    'ent',
    // What a leaf, a cluster or a line is drawn by.
    'assoc',
    'bodies',
    'foreign-leaves',
    'more-leaves',
    'member-url',
    'group-inheritance',
    'numbered',
    'round-note',
    'groups',
    'json',
    'kermor',
    'nested',
    'obj',
    'tbl',
    'url',
    'usym',
    'wbadge',
    // `!option handwritten` reaches the diagram through its preprocessing artifact (`TitledDiagram.java:113-118`).
    'hand-option',
    'hand-option-title',
  ],
  options,
});

describeAuthoredRows({
  title: 'class-scale-export: class under !pragma layout elk (#198)',
  fixtures: join(FIXTURES, 'elk'),
  rows: ['elk-scale', 'elk-dpi-title', 'elk-margin', 'elk-sprite', 'elk-border'],
  options,
});

// Each page exports its own diagram (`NewpagedDiagram.java:122-146`); only `dpi` is handed on
// (`descdiagram/command/CommandNewpage.java:83-95`).
describeAuthoredPages({
  title: 'class-scale-export: newpage',
  fixtures: join(FIXTURES, 'pages'),
  rows: { unscaled: 2, 'scale-first': 2, 'scale-second': 2, dpi: 2, 'dpi-chain': 3, 'theme-dpi': 2, border: 2 },
});
