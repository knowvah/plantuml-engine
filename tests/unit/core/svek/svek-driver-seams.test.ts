/**
 * ssd T3: the two port-only driver seams. `leafImageOf` (D2) answers a leaf's image after the entity's own override and
 * before core `GeneralImageBuilder`; `minMaxOf` (D4) replaces `SvekResult#calculateDimension`'s ink walk and keeps its
 * one `moveDelta`. With neither, the driver is unchanged (the five-engine snapshot holds that).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:386-402
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:126-135
 */
import { describe, it, expect } from 'vitest';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { DotData } from '../../../../src/core/dot/DotData.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../../../src/core/graph-layout.js';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { MinMax } from '../../../../src/core/klimt/geom/MinMax.js';
import { Bibliotekon } from '../../../../src/core/svek/Bibliotekon.js';
import { ClusterLayout } from '../../../../src/core/svek/cluster-layout.js';
import { ClusterManager } from '../../../../src/core/svek/ClusterManager.js';
import { DotMode } from '../../../../src/core/svek/DotMode.js';
import { DotStringFactory } from '../../../../src/core/svek/DotStringFactory.js';
import { GraphvizImageBuilder } from '../../../../src/core/svek/GraphvizImageBuilder.js';
import { Margins } from '../../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { ShapeType } from '../../../../src/core/svek/ShapeType.js';
import type { LeafImageOf, MinMaxOf } from '../../../../src/core/svek/svek-driver-seams.js';
import type { SvekNodeImage } from '../../../../src/core/svek/SvekNode.js';
import type { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import type { StateDiagram } from '../../../../src/diagrams/state/StateDiagram.js';
import { SEAMS } from '../../../helpers/legacy-activity-dot.js';
import { parseStyledState } from '../../../helpers/state-style-source.js';

const SOURCE = '@startuml\n[*] --> A\nA --> B\n@enduml';
/** The fake image's size: no state sizer answers it, so a node carrying it came through the seam. */
const FAKE = { width: 77, height: 33 };

function fakeImage(): SvekNodeImage {
  return {
    calculateDimension: () => new XDimension2D(FAKE.width, FAKE.height),
    drawU: () => undefined,
    getShapeType: () => ShapeType.ROUND_RECTANGLE,
    getShield: () => Margins.NONE,
    getOverscanX: () => 0,
    isHidden: () => false,
  };
}

/** A root pass over the parsed diagram, as `CucaDiagramFileMakerSvek#imageBuilder` sets it up. */
function rootPass(diagram: StateDiagram, seams: { leafImageOf?: LeafImageOf; minMaxOf?: MinMaxOf }) {
  const links = diagram.getLinks();
  const bib = new Bibliotekon(links);
  const root = ClusterLayout.root(undefined, diagram, bib.getColorSequence(), diagram.getRootGroup());
  const factory = new DotStringFactory(bib, root, 'STATE', diagram.getSkinParam());
  const dotData = new DotData({
    entityFactory: diagram,
    topParent: diagram.getRootGroup(),
    links,
    leafs: diagram.leafs(),
    groupHierarchy: diagram,
    portionShower: diagram,
  });
  const builder = new GraphvizImageBuilder({
    dotData,
    dotMode: DotMode.NORMAL,
    dotStringFactory: factory,
    clusterManager: new ClusterManager(bib, root),
    edgeContext: {
      diagramType: 'STATE',
      skinParam: diagram.getSkinParam(),
      stringBounder: SEAMS.stringBounder,
    },
    inkWalk: SEAMS.inkWalk,
    ...seams,
  });
  return { builder, bib };
}

function laidOut(seams: { leafImageOf?: LeafImageOf; minMaxOf?: MinMaxOf }) {
  const diagram = parseStyledState(SOURCE).diagram!;
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    const { builder, bib } = rootPass(diagram, seams);
    const result = builder.buildImage(SEAMS.stringBounder, diagram.getDotStringSkek());
    return { diagram, result, bib, graph: graphs[0]! };
  } finally {
    setLayoutInputObserver(undefined);
  }
}

function entityNamed(diagram: StateDiagram, name: string): Entity {
  return diagram.leafs().find((e) => e.getName() === name)!;
}

describe('leafImageOf (ssd D2)', () => {
  it('sizes the leaves it answers, and lets core image the ones it does not', () => {
    const asked: string[] = [];
    const { diagram, graph } = laidOut({
      leafImageOf: (ent) => {
        asked.push(ent.getName());
        return ent.getLeafType() === LeafType.STATE ? fakeImage() : undefined;
      },
    });
    const a = graph.nodes.find((n) => n.id === entityNamed(diagram, 'A').getUid())!;
    const start = graph.nodes.find(
      (n) =>
        n.id ===
        diagram
          .leafs()
          .find((e) => e.getLeafType() === LeafType.CIRCLE_START)!
          .getUid(),
    )!;
    expect(asked).toEqual(['*start*', 'A', 'B']);
    expect([a.width, a.height, a.shape]).toEqual([77, 33, 'rounded']);
    // CIRCLE_START: core `EntityImageCircleStart`, 20x20 (`EntityImageCircleStart.java:61`).
    expect([start.width, start.height, start.shape]).toEqual([20, 20, 'circle']);
  });

  it('is not asked for an overridden group image', () => {
    const diagram = parseStyledState('@startuml\nstate G {\n  state X\n}\n@enduml').diagram!;
    const g = diagram.groups()[0]!;
    g.overrideImage(fakeImage() as never, LeafType.STATE);
    const asked: string[] = [];
    setLayoutInputObserver(() => undefined);
    try {
      const { builder } = rootPass(diagram, {
        leafImageOf: (ent) => {
          asked.push(ent.getName());
          return undefined;
        },
      });
      expect(() => builder.buildImage(SEAMS.stringBounder, diagram.getDotStringSkek())).toThrow(
        /an svek image override that no ported group maker builds, on /,
      );
    } finally {
      setLayoutInputObserver(undefined);
    }
    expect(asked).toEqual([]);
  });
});

describe('minMaxOf (ssd D4)', () => {
  it('answers the extent plus 15, and moves the pass once by 6 - min', () => {
    const extent = MinMax.getEmpty(false).addPoint(10, 20).addPoint(110, 70);
    let calls = 0;
    const { diagram, result, bib } = laidOut({
      leafImageOf: (ent) => (ent.getLeafType() === LeafType.STATE ? fakeImage() : undefined),
      minMaxOf: () => {
        calls++;
        return extent;
      },
    });
    const node = bib.getNode(entityNamed(diagram, 'A'))!;
    const before = node.getPosition();
    const svek = result as SvekResult;
    const first = svek.calculateDimension(SEAMS.stringBounder);
    const second = svek.calculateDimension(SEAMS.stringBounder);
    expect([first.getWidth(), first.getHeight()]).toEqual([115, 65]);
    expect([second.getWidth(), second.getHeight()]).toEqual([115, 65]);
    expect(calls).toBe(1);
    expect(node.getPosition()).toEqual({ x: before.x + 6 - 10, y: before.y + 6 - 20 });
  });
});
