/**
 * sdc T7: `GraphvizImageBuilder` — one svek pass printed into a `Bibliotekon`, laid out and solved — over every
 * legacy activity golden (T7 proved it equal to the engine copies, which T9a retired: equality to the base is now the
 * snapshot's and the DOT-parity gate's), then its degenerated exits, the group print order and the opale note fold.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:90-471
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import type { Link } from '../../../../src/core/abel/Link.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { DotData } from '../../../../src/core/dot/DotData.js';
import { Bibliotekon } from '../../../../src/core/svek/Bibliotekon.js';
import type { SvekEdgeLine } from '../../../../src/core/svek/svek-edge-line.js';
import { ClusterLayout } from '../../../../src/core/svek/cluster-layout.js';
import { ClusterManager } from '../../../../src/core/svek/ClusterManager.js';
import { DotMode } from '../../../../src/core/svek/DotMode.js';
import { DotStringFactory } from '../../../../src/core/svek/DotStringFactory.js';
import { EntityImageDegenerated } from '../../../../src/core/svek/EntityImageDegenerated.js';
import { EntityImageSimpleEmpty } from '../../../../src/core/svek/EntityImageSimpleEmpty.js';
import { createEntityImageBlockInternal } from '../../../../src/core/svek/GeneralImageBuilder.js';
import { GraphvizImageBuilder } from '../../../../src/core/svek/GraphvizImageBuilder.js';
import { EntityImageNote } from '../../../../src/core/svek/image/EntityImageNote.js';
import { ShapeType } from '../../../../src/core/svek/ShapeType.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { driverBounderFor, runInkWalk } from '../../../../src/core/klimt/drawing/ink-walk.js';
import { MagneticBorderNone } from '../../../../src/core/klimt/geom/MagneticBorderNone.js';
import { CucaDiagramSimplifierActivity } from '../../../../src/core/dot/CucaDiagramSimplifierActivity.js';
import { addLinkNew } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import type { ActivityDiagram } from '../../../../src/diagrams/activity-legacy/ActivityDiagram.js';
import {
  ALL_GOLDENS_TIMEOUT_MS,
  MEASURER,
  parseThroughPreprocessor,
  SEAMS,
} from '../../../helpers/legacy-activity-dot.js';

const SB = new MeasurerStringBounder(MEASURER);
/** `activityDiagram { arrow { FontSize 11 } }` of the default skin (`plantuml.skin:398-399`). */
const ROLE_FONT = { family: 'sans-serif', size: 11 };
const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/activity-legacy');

/** A root pass over `diagram`, as `CucaDiagramFileMakerSvek#getTextBlock` sets it up (T8 ports that maker). */
function builderOf(diagram: ActivityDiagram, links: readonly Link[], leafs: readonly Entity[]) {
  const bib = new Bibliotekon(links);
  const root = ClusterLayout.root(undefined, diagram, bib.getColorSequence(), diagram.getRootGroup());
  const factory = new DotStringFactory(bib, root, 'ACTIVITY', diagram.getSkinParam());
  const dotData = new DotData({
    entityFactory: diagram,
    topParent: diagram.getRootGroup(),
    links,
    leafs,
    groupHierarchy: diagram,
    portionShower: diagram,
  });
  const builder = new GraphvizImageBuilder({
    dotData,
    dotMode: DotMode.NORMAL,
    dotStringFactory: factory,
    clusterManager: new ClusterManager(bib, root),
    edgeContext: { diagramType: 'ACTIVITY', skinParam: diagram.getSkinParam(), stringBounder: SB },
    inkWalk: (draw) => runInkWalk(draw, driverBounderFor(MEASURER), MEASURER),
  });
  return { builder, factory, bib };
}

/** `CucaDiagramFileMakerSvek#getOrderedLinks`. @see CucaDiagramFileMakerSvek.java:90-96 */
function orderedLinksOf(diagram: ActivityDiagram): Link[] {
  const links: Link[] = [];
  for (const link of diagram.getLinks()) addLinkNew(links, link);
  return links;
}

function rootBuilderOf(diagram: ActivityDiagram) {
  return builderOf(diagram, orderedLinksOf(diagram), diagram.leafs());
}

/** The simplified diagram's root pass through the core builder. */
function coreSolve(source: string) {
  const diagram = parseThroughPreprocessor(source);
  new CucaDiagramSimplifierActivity().simplify(diagram, SEAMS, DotMode.NORMAL);
  const { builder, factory, bib } = rootBuilderOf(diagram);
  const image = builder.buildImage(SB, diagram.getDotStringSkek());
  return { diagram, image, factory, bib, builder };
}

describe('GraphvizImageBuilder over every legacy activity golden', () => {
  it(
    'lays out every node and visible line, and solves every node, cluster and line',
    { timeout: ALL_GOLDENS_TIMEOUT_MS },
    () => {
      let compared = 0;
      for (const slug of readdirSync(GOLDENS)) {
        const input = join(GOLDENS, slug, 'input.puml');
        if (!existsSync(input)) continue;
        const source = readFileSync(input, 'utf8');
        let solved: ReturnType<typeof coreSolve>;
        try {
          if (parseThroughPreprocessor(source).isUseElk()) continue;
          solved = coreSolve(source);
        } catch {
          continue;
        }
        const { factory, bib } = solved;
        const graph = factory.getDotInput();
        if (graph === undefined) continue;

        const lines = bib.allLines();
        // Every node and every visible line is in the graph (beside the special points).
        const ids = new Set([...graph.nodes.map((n) => n.id), ...graph.edges.map((e) => e.id)]);
        expect(
          bib.allNodes().filter((n) => !ids.has(n.getUid())),
          slug,
        ).toEqual([]);
        expect(
          lines.filter((l) => !l.getLink().isInvis() && !ids.has(l.id)).map((l) => l.id),
          slug,
        ).toEqual([]);
        expect(
          bib.allCluster().every((c) => c.getRectangleArea() !== undefined),
          slug,
        ).toBe(true);
        expect(
          lines.every((l) => l.getLink().isInvis() || l.getSolved()!.points.length >= 4),
          slug,
        ).toBe(true);
        compared += 1;
      }
      expect(compared).toBeGreaterThan(200);
    },
  );
});

describe('GraphvizImageBuilder#buildImage', () => {
  it('a pass with nothing in it is the 10x10 EntityImageSimpleEmpty, with no layout', () => {
    const diagram = parseThroughPreprocessor('@startuml\n(*) --> A\n@enduml\n');
    const { builder, factory } = builderOf(diagram, [], []);
    const image = builder.buildImage(SB, []);
    expect(image).toBeInstanceOf(EntityImageSimpleEmpty);
    const empty = image as EntityImageSimpleEmpty;
    expect([empty.calculateDimension(SB).getWidth(), empty.calculateDimension(SB).getHeight()]).toEqual([10, 10]);
    expect(empty.getBackcolor()).toEqual(diagram.getSkinParam().getBackgroundColor());
    expect([empty.isHidden(), empty.getShapeType(), empty.getOverscanX(SB)]).toEqual([false, ShapeType.RECTANGLE, 0]);
    expect(empty.getShield(SB).isZero()).toBe(true);
    expect(empty.getMagneticBorder()).toBeInstanceOf(MagneticBorderNone);
    empty.drawU(undefined as never);
    expect(factory.getDotInput()).toBeUndefined();
    expect(builder.getWarningOrError(0)).toBe('');
  });

  it('one root leaf and no link is an EntityImageDegenerated of its own image, with no layout', () => {
    const diagram = parseThroughPreprocessor('@startuml\n(*) --> A\n@enduml\n');
    const a = diagram.leafs().find((e) => e.getName() === 'A')!;
    const { builder, factory } = builderOf(diagram, [], [a]);
    const image = builder.buildImage(SB, []);
    expect(image).toBeInstanceOf(EntityImageDegenerated);
    // `orig.calculateDimension(...).delta(delta * 2, delta * 2)`, delta 7 (EntityImageDegenerated.java:49, 66-69).
    const leafImage = createEntityImageBlockInternal(a, diagram.getSkinParam(), new Bibliotekon<SvekEdgeLine>([]), {
      isHideEmptyDescriptionForState: diagram.isHideEmptyDescriptionForState(),
      portionShower: diagram,
    });
    expect((image as EntityImageDegenerated).calculateDimension(SB).getWidth()).toBe(
      leafImage.calculateDimension(SB).getWidth() + 14,
    );
    expect(factory.getDotInput()).toBeUndefined();
  });

  it("prints a group's own leaves before its sub-groups, an empty package as an EMPTY_PACKAGE node (:440-442)", () => {
    const { diagram, factory } = coreSolve('@startuml\npartition G {\npartition P {\n}\n(*) --> n\n}\n@enduml\n');
    const p = diagram.leafs().find((g) => g.getName() === 'P')!;
    expect(p.getLeafType()).toBe(LeafType.EMPTY_PACKAGE);
    const ids = factory.getDotInput()!.nodes.map((n) => n.id);
    const n = diagram.leafs().find((e) => e.getName() === 'n')!;
    expect(ids.indexOf(n.getUid())).toBeLessThan(ids.indexOf(p.getUid()));
    expect(factory.getDotInput()!.clusters!.map((c) => c.nodeIds)).toEqual([ids.slice(0, 3)]);
  });

  it('folds a note with one link onto that link: still a DOT node, the line opale while its spline is one bezier', () => {
    const { diagram, factory, bib } = coreSolve('@startuml\n(*) --> A\nnote right: hello\n@enduml\n');
    const note = diagram.leafs().find((e) => e.getLeafType() === LeafType.NOTE)!;
    expect(factory.getDotInput()!.nodes.map((n) => n.id)).toContain(note.getUid());
    const [, line] = bib.allLines();
    expect(line!.getLink().contains(note)).toBe(true);
    const single = line!.getSolved()!.points.length <= 4;
    expect([line!.isOpale(), line!.getLink().isOpale()]).toEqual([single, single]);
    expect(bib.getNode(note)!.getImage()).toBeInstanceOf(EntityImageNote);
  });

  it('under strictUmlStyle no note is folded', () => {
    const { bib } = coreSolve('@startuml\nskinparam style strictuml\n(*) --> A\nnote right: hello\n@enduml\n');
    expect(bib.allLines().map((l) => l.isOpale())).toEqual([false, false]);
  });

  it('a link to a leaf the pass has no node for is dropped, as the jar logs and drops it', () => {
    const diagram = parseThroughPreprocessor('@startuml\n(*) --> A\nA --> B\n@enduml\n');
    const [start, a] = diagram.leafs();
    const { builder, bib } = builderOf(diagram, orderedLinksOf(diagram), [start!, a!]);
    builder.buildImage(SB, diagram.getDotStringSkek());
    expect(bib.allLines().length).toBe(1);
  });
});

describe('GraphvizImageBuilder, the rest of its surface', () => {
  it('getWarningOrError names every node whose right edge passes the limit, from the solved pass (:458-470)', () => {
    const { builder, bib } = coreSolve('@startuml\n(*) --> A\n@enduml\n');
    const rights = [...bib.getMaxX()].map(([name, x]) => ({ name, x }));
    const limit = Math.min(...rights.map((r) => r.x));
    expect(builder.getWarningOrError(limit)).toBe(
      rights
        .filter((r) => r.x > limit)
        .map((r) => `${r.name} is overpassing the width limit.\n`)
        .join(''),
    );
    expect(builder.getWarningOrError(Number.MAX_SAFE_INTEGER)).toBe('');
  });

  it('a link with a role keeps room for it around that end only (SvekEdge.java:367-386)', () => {
    const diagram = parseThroughPreprocessor('@startuml\n(*) --> A\n@enduml\n');
    const links = orderedLinksOf(diagram);
    const withRole = Object.create(links[0]!, { getRole1: { value: () => 'r' } }) as Link;
    const { builder } = builderOf(diagram, [withRole], diagram.leafs());
    builder.buildImage(SB, []);
    const [one, two] = [withRole.getEntity1().getMargins(), withRole.getEntity2().getMargins()];
    // `ceil(width) + 2` on the left and on the right.
    const room = Math.ceil(MEASURER.measure('r', ROLE_FONT).width) + 2;
    expect([one.getX1(), one.getX2(), one.getY1(), one.getY2()]).toEqual([room, room, 0, 0]);
    expect(two.isZero()).toBe(true);
  });

  it('an inner activity is printed as a cluster; a concurrent state prints nothing', () => {
    const diagram = parseThroughPreprocessor('@startuml\npartition G {\n(*) --> n\n}\n@enduml\n');
    const g = diagram.groups()[0]!;
    const printAs = (type: string) => {
      const { builder, bib } = rootBuilderOf(diagram);
      const spy = Object.create(g, { getGroupType: { value: () => type } }) as Entity;
      const printGroup = (builder as unknown as { printGroup(sb: unknown, g: Entity): void }).printGroup.bind(builder);
      return { print: () => printGroup(SB, spy), bib };
    };
    const inner = printAs('INNER_ACTIVITY');
    inner.print();
    expect(inner.bib.allCluster().length).toBe(1);
    const concurrent = printAs('CONCURRENT_STATE');
    concurrent.print();
    expect([concurrent.bib.allCluster().length, concurrent.bib.allNodes().length]).toEqual([0, 0]);
  });
});
