/**
 * Authored gate for the class engine's leaves that are core `GeneralImageBuilder` images (#303): a `json`, a `map`, and
 * under `allowmixing` a usecase, a `circle`, a `state`, a description element, a port and an empty package
 * (`GeneralImageBuilder.java:104-262`).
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
