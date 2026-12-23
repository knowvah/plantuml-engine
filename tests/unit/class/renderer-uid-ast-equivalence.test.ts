/**
 * `sametail` names an entity by uid in the DOT, before anything is drawn; the page must then draw that very uid on the
 * entity the link leaves from (`DotData.java:122-151`, `SvekEdge.java:473`). Checked on every cached class fixture that
 * sets `skinparam groupInheritance`, the one gate that produces a `sametail`.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { captureGraphs } from '../../helpers/capture-graphs.js';

const CACHE = join(dirname(fileURLToPath(import.meta.url)), '../../../test-results/dot-cache/class');

/** `skinparam groupInheritance N` is the only gate that can produce a
 *  `sametail` at all (`SkinParam.java:1041-1044`: absent or <= 1 means no tail
 *  can reach the limit), so it selects exactly the fixtures whose uids this
 *  path is responsible for. Matched case-insensitively — skinparam names are
 *  not case-sensitive upstream. */
function fixturesWithGroupInheritance(): string[] {
  if (!existsSync(CACHE)) return [];
  return readdirSync(CACHE).filter((slug) => {
    const puml = join(CACHE, slug, 'in.puml');
    if (!statSync(join(CACHE, slug)).isDirectory() || !existsSync(puml)) return false;
    return /groupinheritance/i.test(readFileSync(puml, 'utf8'));
  });
}

/** The jar draws an error page for `zuduxu-90-kosi876`, so no uid is on it. */
const slugs = fixturesWithGroupInheritance().filter((slug) => slug !== 'zuduxu-90-kosi876');

describe('sametail uids are the drawn ones', () => {
  it.each(slugs)('%s', (slug) => {
    const puml = readFileSync(join(CACHE, slug, 'in.puml'), 'utf8');
    let svg = '';
    const graphs = captureGraphs(() => {
      svg = renderSync(puml, { measurer: new DeterministicMeasurer() });
    });
    const tails = graphs.flatMap((g) => g.edges).filter((e) => e.attributes?.sametail !== undefined);
    expect(tails.map((e) => e.attributes!.sametail)).toEqual(tails.map((e) => e.from));
    expect(tails.filter((e) => !svg.includes(`id="${e.from}"`)).map((e) => e.from)).toEqual([]);
  });

  it('at least one fixture has a sametail to check', () => {
    expect(slugs).toContain('lazeju-60-boki114');
  });
});
