/** `ClusterHeader`'s visibility icon and legend, against the jar (csd T5). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { classCoreDotOf, clusterGroups, withSortedAttributes } from '../../../helpers/class-core-dot.js';

const FIXTURES = join(import.meta.dirname, '../../../fixtures');

function sourceOf(name: string): string[] {
  const lines = readFileSync(join(FIXTURES, `${name}.puml`), 'utf8')
    .trim()
    .split('\n');
  return lines.filter((l) => !/^@(start|end)uml/.test(l));
}

/** A `<back>` filter's id is seeded by the whole document, and class gives its groups no location yet. */
const comparable = (svg: string): string =>
  withSortedAttributes(svg.replace(/url\(#b[^)]*\)/g, 'url(#b)').replace(/ data-source-line="\d+"/g, ''));

function jarClusters(name: string): string[] {
  return clusterGroups(readFileSync(join(FIXTURES, `${name}.svg`), 'utf8')).map(comparable);
}

describe('ClusterHeader', () => {
  it.each([
    ['class-svek/cluster-legend', 3],
    ['class-svek/cluster-legend-style', 2],
    ['diagram-style-scope/class__x-icon-package', 1],
    ['diagram-style-scope/class__x-icon-header-skin', 1],
  ])('draws the headers of %s as the jar does', (name, count) => {
    const jar = jarClusters(name);
    expect(jar).toHaveLength(count);
    expect(
      classCoreDotOf(...sourceOf(name))
        .drawClusters()
        .map(comparable),
    ).toEqual(jar);
  });

  it('reserves the title table of the jar for a legend and a stereotype', () => {
    const { graph } = classCoreDotOf(...sourceOf('class-svek/cluster-legend'));
    // WIDTH and HEIGHT of each title table in the jar's svek-1.dot of this fixture.
    expect((graph.clusters ?? []).map((c) => [c.titleTableWidth, c.titleTableHeight])).toEqual([
      [144, 86],
      [135, 72],
      [119, 58],
    ]);
  });
});
