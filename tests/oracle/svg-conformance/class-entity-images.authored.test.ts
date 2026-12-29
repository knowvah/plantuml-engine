/**
 * Authored gate for the class engine's leaves that are core `GeneralImageBuilder` images (#303): a `json`, a `map`, a
 * lollipop, an association's diamond and point, and under `allowmixing` a usecase, a `circle`, a `state`, a description
 * element, a port and an empty package (`GeneralImageBuilder.java:104-262`).
 *
 * - A multi-line `json` hands its value to the entity's `BodierJSon` when its body closes
 *   (`CommandCreateJson.java:154`); the single-line form at once (`CommandCreateJsonSingleLine.java:146`).
 * - A `json` or `map` cell is `Display.getWithNewlines(...).create0(fc, LEFT, skinParam, wordWrap, CreoleMode.FULL)`
 *   (`TextBlockCucaJSon.java:183-189`, `TextBlockMap.java:172-181`): a `\n` in a string value breaks the line, and a
 *   `{{ }}` block in a map value is an embedded diagram.
 * - The half-rounded header is drawn when `backcolor.equals(headerBackcolor) == false` (`EntityImageMap.java:204`,
 *   `EntityImageJson.java:199`). Only `HColorSimple` compares by value (`HColorSimple.java:84-89`), so a gradient read
 *   off the element's style and the same gradient read off its header style differ: `map-gradient` draws the header.
 * - `diamond X` is a `LeafType.STATE_CHOICE` leaf (`LeafType.java:76-77`), `EntityImageBranch`'s
 *   (`GeneralImageBuilder.java:156-157`), in its own entity group; `<> X` is `EntityImageAssociation`'s, a bare polygon.
 * - An interface lollipop is a fixed circle, a half one the arc facing its link, and its label is drawn under it, outside
 *   the entity group and outside the node (`EntityImageLollipopInterface.java:88-134`). The point of an association
 *   class is a bare ellipse filled with the arrow style's line colour (`EntityImageAssociationPoint.java:76-81`).
 * - A hidden leaf is drawn through `UHidden`, which leaves the comment its image writes (`SvekResult.java:82-90`,
 *   `AbstractUGraphic.java:199-217`): the ELK maker's too.
 * - A document of one leaf is `EntityImageDegenerated` over the same image (`GraphvizImageBuilder.java:233-236`), and
 *   the ELK maker builds its images with the same dispatch (`CucaDiagramFileMakerElk.java:471`), where a hexagon
 *   has no svek polygon to draw.
 *
 * Rows are the `.puml` files under `tests/fixtures/class-entity-images/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). Rendered as `scripts/svg-parity-survey.ts` renders a row.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { beforeAll } from 'vitest';

import type { ElkBackend } from '../../../src/core/elk/elk-backend.js';
import { loadElk } from '../../../src/core/elk/load-elk.js';
import { describeAuthoredRows } from '../../helpers/authored-rows.js';
import { fixtureIncludeStore } from '../../helpers/fixture-include-store.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/class-entity-images');

/** Rows with 0 diffs and the jar's comments, all 2026-12-28. */
const ZERO: readonly string[] = [
  // json
  'json-multiline',
  'json-single',
  'json-styled',
  'json-newline',
  'json-lone',
  // map
  'map-plain',
  'map-links',
  'map-stereo',
  'map-header-colour',
  'map-gradient',
  'map-embedded',
  'map-lone',
  // allowmixing
  'usecase-in-class',
  'circle-state',
  'description-leaves',
  'mix-styled',
  'ports',
  'empty-package',
  'lone-usecase',
  'lone-hexagon',
  'port-note',
  'ports-nested',
  // what the retired class-local sizers and drawers were unit-tested for
  'json-maxwidth',
  'minwidth',
  'minwidth-style',
  'usecase-sprite',
  'description-leaves-2',
  'style-late',
  'strictuml-map-json',
  'map-creole-empty',
  'json-nested-inline',
  'json-primitive',
  'map-json-skin',
  'db-skin',
  'lone-circle',
  'lone-circle-interface',
  // #405: an actor's `MinimumWidth` block is not the image's ink (`SvekResult.java:128-134`)
  'actor-minwidth',
  // hidden and removed
  'hidden-mix',
  'json-hidden',
  'remove-mix',
  'map-shadow',
  // diamond: `EntityImageBranch`; `<> X`: `EntityImageAssociation`
  'diamond-links',
  'diamond-styled',
  'diamond-hidden',
  'diamond-lone',
  'assoc-diamond',
  // ELK
  'elk-mixed',
  'hidden-mix-elk',
  'diamond-elk',
  // `EntityImageLollipopInterface`: `()` full, `((` half at the angle its line reports
  'lollipop-basic',
  'lollipop-half-angles',
  'lollipop-half-styled',
  'lollipop-styled',
  'lollipop-skin',
  'lollipop-shadow',
  'lollipop-hidden',
  'lollipop-object',
  'lollipop-rankdir',
  'lollipop-newpage',
  'lollipop-elk',
  // `EntityImageAssociation`, `EntityImageAssociationPoint`
  'assoc-diamond-styled',
  'assoc-point',
  'assoc-point-styled',
  // the SVG drivers run for a hidden shape, and `SvgGraphics` defines its shadow filter before it skips the element
  // (`UGraphicSvg.java:103-116`, `SvgGraphics.java:654-668`).
  'map-hidden-shadow',
  // 2026-12-28 (#303): an object is core's `EntityImageObject`, its fields core's `BodyEnhanced1` and
  // `MethodsOrFieldsArea` (`GeneralImageBuilder.java:184-185`, `EntityImageObject.java:90-121`).
  'object-empty',
  'object-stereo',
  'object-add',
  'object-class-mix',
  'object-color-override',
  'object-creole',
  'object-dark',
  'object-diagram',
  'object-elk',
  'object-emb',
  'object-generic-stereo',
  'object-hand',
  'object-hidden',
  'object-hide-empty',
  'object-hide-stereo',
  'object-hide',
  'object-icon0',
  'object-maxwidth',
  'object-minwidth',
  'object-mono',
  'object-names',
  'object-note',
  'object-package',
  'object-ports',
  'object-rankdir',
  'object-separators',
  'object-show-fields',
  'object-separator-spacing',
  'object-skinparam',
  'object-stereo-only',
  'object-stereo-style',
  'object-strict',
  'object-style',
  'object-tab-port',
  'object-table',
  'object-theme',
  'object-tip',
  'object-tree',
  'object-url',
  'object-visibility',
  'object-wrap',
  // Class-like leaves, which core's `EntityImageClass` draws (#303 step 3c).
  'class-body-creole',
  'class-dark',
  'class-elk',
  'class-generic-old',
  'class-generic',
  'class-header-colours',
  'class-hidden',
  'class-hide-show',
  'class-icon-size0',
  'class-kinds',
  'class-lone',
  'class-min-width',
  'class-same-width',
  'class-separators',
  'class-skin',
  'class-spot-size',
  'class-spot',
  'class-stereo-multi',
  'class-style',
  'class-tip',
  'class-url',
  'class-visibility',
  'class-visibility-modifier',
  'class-wrap',
];

let elk: ElkBackend;
beforeAll(async () => {
  elk = await loadElk();
});

describeAuthoredRows({
  title: 'class entity images authored fixtures',
  fixtures: FIXTURES,
  rows: ZERO,
  options: () => ({ includeStore: fixtureIncludeStore(), elk }),
});
