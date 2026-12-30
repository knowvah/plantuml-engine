/**
 * Authored warning-banner gate (issue #457): the banner is part of the exported block (`TitledDiagram.java:478`), which
 * one graphic draws with the diagram's muted colour mapper (`UgDiagram.java:195`, `TitledDiagram.java:294`), so
 * `monochrome` and `reverseColor` map the banner as they map the diagram, and once. `monochrome true` cannot tell once
 * from twice, because a grey stays the same grey; `reverse` and `reverseColor` can.
 *
 * Rows are exactly the `.puml` files under `tests/fixtures/warning-banner/`, `<diagram type>-<colour mode>`, each with
 * its jar `.svg` beside it (`scripts/oracle-render.sh`). Every row renders at 0 diffs.
 */
import { describe, expect, it } from 'vitest';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { measureRow, readJarSvg, renderObserved, rowsOnDisk } from '../../helpers/authored-render.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/warning-banner');

type ColourMode = 'plain' | 'monochrome' | 'monochrome-reverse' | 'reversecolor';

/** Colour mode -> the banner's fill and stroke on the jar's page. */
const BANNER: Readonly<Record<ColourMode, readonly [fill: string, stroke: string]>> = {
  plain: ['#FFC', '#FD8'],
  monochrome: ['#F9F9F9', '#DDD'],
  'monochrome-reverse': ['#060606', '#222'],
  reversecolor: ['#050501', '#251C01'],
};

const ALL_MODES: readonly ColourMode[] = ['plain', 'monochrome', 'monochrome-reverse', 'reversecolor'];
const REVERSED: readonly ColourMode[] = ['monochrome-reverse', 'reversecolor'];

/** Diagram type -> its colour modes. */
const MODES: Readonly<Record<string, readonly ColourMode[]>> = {
  activity: ALL_MODES,
  class: ALL_MODES,
  description: ALL_MODES,
  sequence: ALL_MODES,
  state: ALL_MODES,
  // The types that draw the banner with `addWarnings`, on a graphic with the mapper.
  'activity-legacy': REVERSED,
  board: REVERSED,
  chart: REVERSED,
  ebnf: REVERSED,
  gantt: REVERSED,
  mindmap: REVERSED,
  object: REVERSED,
  packet: REVERSED,
  regex: REVERSED,
  salt: REVERSED,
  timing: REVERSED,
  wbs: REVERSED,
  wire: REVERSED,
};

const ROWS = Object.entries(MODES).flatMap(([type, modes]) =>
  modes.map((mode) => [`${type}-${mode}`, BANNER[mode]] as const),
);

/** The colours of the banner's `<rect>`: the only one with a stroke of 3 (`DiagramChromeFactory.java:235`). */
function bannerColours(svg: string): readonly (string | undefined)[] {
  const rect = /<rect [^>]*stroke-width:3[^>]*>/.exec(svg)?.[0] ?? '';
  return [/fill="([^"]*)"/.exec(rect)?.[1], /stroke:([^;]*);/.exec(rect)?.[1]];
}

describe('warning-banner authored fixtures (#457)', () => {
  it('rows are exactly the .puml files on disk', () => {
    expect(ROWS.map(([row]) => row).sort()).toEqual(rowsOnDisk(FIXTURES));
  });

  it.each(ROWS)('%s: the banner has the mapped colours, on both sides', (row, colours) => {
    expect(bannerColours(readJarSvg(FIXTURES, row))).toEqual(colours);
    expect(bannerColours(renderObserved(FIXTURES, row).svg)).toEqual(colours);
  });

  it.each(ROWS)('%s: 0 diffs, and no invalid colour on either side', (row) => {
    expect(measureRow(FIXTURES, row)).toEqual({ diffs: 0, ours: [], jar: [] });
  });
});
