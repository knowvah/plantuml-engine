/**
 * Under `!pragma layout smetana` a hexagon leaf draws its label alone. `SvekNode#setPolygon`'s only caller is the svek
 * maker's `DotStringFactory.java:454`; `CucaDiagramFileMakerSmetana` stores none, so `EntityImageDescription#drawHexagon`
 * finds `node.getPolygon()` null and draws nothing (`EntityImageDescription.java:365-369`). The jar draws one
 * `<polygon>` for each source below, the arrowhead.
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../../src/index.js';

const PRAGMA = '!pragma layout smetana';
const DESCRIPTION = ['hexagon h [', 'more', 'and', ']', 'component C', 'C --> h'];
const CLASS = ['allowmixing', 'class C', 'hexagon "Hex\\nagon" as h', 'C --> h'];

/** The `<polygon>` count of `body`, with and without the pragma. */
function polygons(body: readonly string[], pragma: boolean): number {
  const source = ['@startuml', ...(pragma ? [PRAGMA] : []), ...body, '@enduml'].join('\n');
  return renderSync(source, { measurer: new DeterministicMeasurer() }).match(/<polygon/g)?.length ?? 0;
}

describe('a hexagon leaf under !pragma layout smetana', () => {
  it.each([
    ['description', DESCRIPTION],
    ['class', CLASS],
  ])('%s: the outline is drawn by the svek maker only', (_engine, body) => {
    expect([polygons(body, false), polygons(body, true)]).toEqual([2, 1]);
  });
});
