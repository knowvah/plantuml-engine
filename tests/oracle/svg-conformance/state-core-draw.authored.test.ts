/**
 * Authored gate for the state engine drawn by core (#436): the root pass through `SvekResult#drawU`
 * (`svek/SvekResult.java:69`), a composite by its own image (`svek/InnerStateAutonom.java:130`,
 * `svek/ConcurrentStates.java:118`), and the document by core's export of the maker's text block.
 *
 * Rows are the `.puml` files of `tests/fixtures/state-core-draw/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). The named rows are the cases the retired state drawing differed from the jar on, or
 * never reached; a `unit-NN` row is a source only a test of that retired drawing rendered.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeAuthoredRows } from '../../helpers/authored-rows.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/state-core-draw');

/** `unit-00` to `unit-70`. */
const UNIT_ROWS = Array.from({ length: 71 }, (_, i) => `unit-${String(i).padStart(2, '0')}`);

describeAuthoredRows({
  title: 'state-core-draw: a state diagram drawn by the core pass and exported by core',
  fixtures: FIXTURES,
  rows: [
    // The one draw of a chromed block writes the body's defs, at the document's scale (`TextBlockExporter.java:288`).
    'chrome-gradient',
    'chrome-shadow-scale',
    'composite-o-o',
    'empty-frame-link',
    'entry-point-mainframe-title',
    // A frame is refitted onto its exit point on every walk of the block, and each refit moves it
    // (`svek/Cluster.java:342`, `svek/FrontierCalculator.java:154-167`): the export walks it as often as the jar.
    'exit-point-refit-mainframe',
    'exit-point-refit-mainframe-page-parts',
    'exit-point-refit-page-parts',
    'exit-point-refit-title',
    'exit-point-wide-title',
    'handwritten',
    'mixed-separators',
    'mixed-separators-linked',
    'option-handwritten',
    'removed-all',
    'removed-all-after-restore',
    'removed-note-host',
    'removed-unlinked',
    ...UNIT_ROWS,
  ],
});
