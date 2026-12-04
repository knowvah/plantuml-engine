/**
 * sdc T8: `GroupMakerActivity` (an autarkic group's own svek pass, wrapped in an `InnerActivity`) and
 * `CucaDiagramSimplifierActivity` (every autarkic group overridden to an `ACTIVITY` leaf, until none is left).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GroupMakerActivity.java:62-155
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/dot/CucaDiagramSimplifierActivity.java:50-68
 */
import { describe, it, expect } from 'vitest';
import { GroupType } from '../../../../src/core/abel/GroupType.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../../../src/core/graph-layout.js';
import { CucaDiagramSimplifierActivity } from '../../../../src/core/dot/CucaDiagramSimplifierActivity.js';
import { DotMode } from '../../../../src/core/svek/DotMode.js';
import { GroupMakerActivity } from '../../../../src/core/svek/GroupMakerActivity.js';
import { InnerActivity } from '../../../../src/core/svek/InnerActivity.js';
import { EntityImageState } from '../../../../src/core/svek/image/EntityImageState.js';
import { StyleQueries } from '../../../../src/core/style/StyleQueries.js';
import { parseThroughPreprocessor, SEAMS } from '../../../helpers/legacy-activity-dot.js';

const TWO_GROUPS = '@startuml\n(*) --> {\nB --> C\n}\n--> {\nD --> E\n}\n--> (*)\n@enduml';

function layoutsOf(run: () => void): DotInputGraph[] {
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    run();
    return graphs;
  } finally {
    setLayoutInputObserver(undefined);
  }
}

function innerGroup(source: string): { diagram: ReturnType<typeof parseThroughPreprocessor>; group: Entity } {
  const diagram = parseThroughPreprocessor(source);
  return { diagram, group: diagram.groups().find((g) => g.getGroupType() === GroupType.INNER_ACTIVITY)! };
}

describe('CucaDiagramSimplifierActivity', () => {
  it('lays every autarkic group out on its own, in group order, and leaves no group', () => {
    const diagram = parseThroughPreprocessor(TWO_GROUPS);
    const graphs = layoutsOf(() => new CucaDiagramSimplifierActivity().simplify(diagram, SEAMS, DotMode.NORMAL));
    // `B --> C`, then `D --> E`: each nested pass is its two leaves and one link, with no separators.
    expect(graphs.map((g) => [g.nodes.length, g.edges.length, g.omitSepAttrs])).toEqual([
      [2, 1, true],
      [2, 1, true],
    ]);
    expect(diagram.groups().filter((g) => g.isAutarkic())).toEqual([]);
    expect(diagram.leafs().filter((e) => e.getSvekImage() instanceof InnerActivity).length).toBe(graphs.length);
  });
});

describe('GroupMakerActivity#getImage', () => {
  it('an inner activity is its nested pass in an InnerActivity frame; the nested DOT writes no separators', () => {
    const { diagram, group } = innerGroup('@startuml\n(*) --> {\nB --> C\n}\n--> (*)\n@enduml');
    let image: unknown;
    const graphs = layoutsOf(() => {
      image = new GroupMakerActivity(diagram, group, SEAMS).getImage();
    });
    expect(image).toBeInstanceOf(InnerActivity);
    expect(graphs.map((g) => [g.nodes.length, g.omitSepAttrs])).toEqual([[2, true]]);
  });

  it('an empty group is an EntityImageState, with no layout (:113-114)', () => {
    const { diagram, group } = innerGroup('@startuml\n(*) --> {\n}\n--> (*)\n@enduml');
    let image: unknown;
    const graphs = layoutsOf(() => {
      image = new GroupMakerActivity(diagram, group, SEAMS).getImage();
    });
    expect(image).toBeInstanceOf(EntityImageState);
    expect(graphs).toEqual([]);
  });

  it('a group other than an inner activity is unsupported (:144)', () => {
    const { diagram, group } = innerGroup('@startuml\n(*) --> {\nB --> C\n}\n--> (*)\n@enduml');
    const pkg = Object.create(group, { getGroupType: { value: () => GroupType.PACKAGE } }) as Entity;
    expect(() => new GroupMakerActivity(diagram, pkg, SEAMS).getImage()).toThrow(
      /UnsupportedOperationException: PACKAGE/,
    );
    expect(new GroupMakerActivity(diagram, group, SEAMS).getDefaultStyleDefinitionGroup()).toBe(
      StyleQueries.ACTIVITYDIAG_GROUP,
    );
    expect(group.getLeafType()).not.toBe(LeafType.ACTIVITY);
  });
});
