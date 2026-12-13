/**
 * A port cluster's title table on its anchor node (`ClusterHeader#getTitleAndAttributeWidth/Height`, then
 * `ClusterDotString.java:119-123, 175-179`'s `-5`). Verified against 4 jar-cached `svek-1.dot` anchors
 * (`label=<TABLE ... WIDTH=".." HEIGHT="..">`): component `comp` -> 34x9 (component/gafegu-06-nito976,
 * gocexi-61-biso565, rapaji-98-xato067), node `srv1`/`srv2` -> 86x14 (component/bujige-52-gase998).
 */
import { describe, test, expect } from 'vitest';
import { graphsOfSource } from '../../helpers/description-layout.js';

/** The anchor tables of the port clusters `lines` declare, in order. */
function anchorTables(...lines: string[]): { width: number; height: number }[] {
  const [graph] = graphsOfSource(['@startuml', ...lines, '@enduml'].join('\n'));
  return graph!.nodes
    .filter((n) => n.titleLabelWidth !== undefined)
    .map((n) => ({ width: n.titleLabelWidth!, height: n.titleLabelHeight! }));
}

const portGroup = (symbol: string, name: string): string[] => [`${symbol} ${name} {`, `portin ${name}_in`, '}'];

describe('port-cluster title table', () => {
  test('component symbol: no supp — jar-exact 34x9 (gafegu-06-nito976)', () => {
    expect(anchorTables(...portGroup('component', 'comp'))).toEqual([{ width: 34, height: 9 }]);
  });

  test('node symbol: +60 width / +5 height supp — jar-exact 86x14 (bujige-52-gase998, both clusters)', () => {
    expect(anchorTables(...portGroup('node', 'srv1'), ...portGroup('node', 'srv2'))).toEqual([
      { width: 86, height: 14 },
      { width: 86, height: 14 },
    ]);
  });

  test('database symbol: +15 height supp, no width supp (USymbolDatabase.java:173-175)', () => {
    const [plain] = anchorTables(...portGroup('component', 'db'));
    expect(anchorTables(...portGroup('database', 'db'))).toEqual([{ width: plain!.width, height: plain!.height + 15 }]);
  });
});
