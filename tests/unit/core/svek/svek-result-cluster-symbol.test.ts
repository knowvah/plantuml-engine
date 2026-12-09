/**
 * `svek-result-cluster.ts` `symbolOptionsOf` (through `buildCluster`, its only caller): a legacy-activity `partition`
 * is a PACKAGE group with no symbol, and `Cluster#getMagneticBorder` keeps the package style's border for it
 * (`Cluster.java:728-729`: only a symbol-less group that is not a PACKAGE gets `MagneticBorderNone`).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:726-760
 */
import { describe, expect, it } from 'vitest';
import { GroupType } from '../../../../src/core/abel/GroupType.js';
import { MagneticBorderNone } from '../../../../src/core/klimt/geom/MagneticBorderNone.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import { buildCluster } from '../../../../src/core/svek/svek-result-cluster.js';
import { parseThroughPreprocessor, SEAMS } from '../../../helpers/legacy-activity-dot.js';

const SOURCE = '@startuml\npartition P {\n(*) --> A\n}\nA --> B\n@enduml\n';

/** The one `partition` group's cluster of the root pass, built as `SvekResult` builds it. */
function partitionCluster(groupType?: GroupType) {
  const diagram = parseThroughPreprocessor(SOURCE);
  const group = diagram.groups().find((g) => g.getName() === 'P')!;
  const result = new CucaDiagramFileMakerSvek(diagram).getTextBlock(SEAMS);
  if (!(result instanceof SvekResult)) throw new Error('expected a solved svek pass');
  // `groupType` is fixed at construction; the bare field is rewritten to reach the non-PACKAGE arm in the same pass.
  if (groupType !== undefined) (group as unknown as { groupType: GroupType }).groupType = groupType;
  const layout = result.getDotStringFactory().getBibliotekon().allCluster()[0]!;
  expect(layout.getGroup()).toBe(group);
  return buildCluster(layout, 'ACTIVITY', diagram.getSkinParam());
}

describe('symbolOptionsOf (via buildCluster)', () => {
  it('a symbol-less PACKAGE group keeps a magnetic border', () => {
    const cluster = partitionCluster();
    expect(cluster.getMagneticBorder()).not.toBeInstanceOf(MagneticBorderNone);
  });

  it('a symbol-less group that is not a PACKAGE has none', () => {
    const cluster = partitionCluster(GroupType.INNER_ACTIVITY);
    expect(cluster.getMagneticBorder()).toBeInstanceOf(MagneticBorderNone);
  });
});
