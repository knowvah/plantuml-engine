/**
 * Authored gate for the options `TextBlockExporter#createUGraphicSVG` hands its `SvgOption`
 * (`core/TextBlockExporter.java:393-425`), on the engines whose document is core's export of the maker's text block:
 * the hover colour of a path (`:395, 505-514`), the target of a link (`:400, 516-522`), the root's
 * `preserveAspectRatio` (`:394, 524-530`) and the interactive assets (`:411-417`).
 *
 * Rows are the `.puml` files of `tests/fixtures/titled-export-options/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`).
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeAuthoredRows } from '../../helpers/authored-rows.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/titled-export-options');

describeAuthoredRows({
  title: 'titled-export-options: the SvgOption of a document core exports',
  fixtures: FIXTURES,
  rows: [
    'activity-aspect-target',
    'activity-hover',
    'chen-aspect-target',
    'chen-hover',
    'state-aspect',
    'state-aspect-title',
    'state-hover',
    // `HColor#toRGB` drops the alpha (`klimt/color/HColor.java:69-72`).
    'state-hover-alpha',
    // A gradient is its first colour (`klimt/color/HColorGradient.java`, `toColor`).
    'state-hover-gradient',
    'state-hover-mainframe',
    // The mapper of the document maps the hover colour too (`TextBlockExporter.java:511`).
    'state-hover-monochrome',
    'state-hover-title',
    'state-hover-transparent',
    // `getColorOrWhite` (`skin/SkinParam.java:1163`).
    'state-hover-unknown',
    'state-interactive',
    'state-interactive-title',
    'state-link-target',
    'state-link-target-title',
  ],
});
