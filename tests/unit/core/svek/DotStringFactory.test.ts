/**
 * sdc T6: `DotStringFactory` — the `DotInputGraph` of one svek pass and the read of its layout — golden by golden: a
 * fresh factory refilled from the core driver's solved pass builds the same graph and solves to the same geometry (T6
 * proved it against the legacy activity copy, which T9a retired; base equality is the snapshot's and the DOT-parity
 * gate's; one golden's graph is also checked in absolute values against its jar `svek-1.dot`), then the label-node
 * alignment `solve` runs under `splines=ortho`.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/DotStringFactory.java:70-690
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { Bibliotekon } from '../../../../src/core/svek/Bibliotekon.js';
import { ClusterLayout } from '../../../../src/core/svek/cluster-layout.js';
import { DotMode } from '../../../../src/core/svek/DotMode.js';
import { DotStringFactory, SEAM_GRAPHVIZ_VERSION } from '../../../../src/core/svek/DotStringFactory.js';
import { SvekEdgeLine } from '../../../../src/core/svek/svek-edge-line.js';
import { rebuildPathWithCorner } from '../../../../src/core/svek/dot-string-factory-align.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { layoutGraph } from '../../../../src/core/graph-layout.js';
import type { ActivityDiagram } from '../../../../src/diagrams/activity-legacy/ActivityDiagram.js';
import { dotOf, MEASURER, parseThroughPreprocessor } from '../../../helpers/legacy-activity-dot.js';

/** The driver reads its pass in the jar's svek frame (`DotStringFactory#getSvg`). */
const SVEK_FRAME = { svekFrame: true } as const;

const SB = new MeasurerStringBounder(MEASURER);
const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/activity-legacy');

/** The core driver's solved root pass, in the shape the factory is refilled from. */
function solvedPass(diagram: ActivityDiagram) {
  const pass = dotOf(diagram);
  return {
    dot: pass.graph,
    nodes: pass.nodes,
    clusters: pass.clusters.map((c) => ({
      header: c.getClusterHeader(),
      group: c.getGroup(),
      ...c.getRectangleArea()!,
      title: c.getTitlePosition(),
    })),
    edges: pass.edges.map(({ link, line }) => ({ id: line.id, link, ...line.getSolved()! })),
  };
}

type Geometry = ReturnType<typeof solvedPass>;

/**
 * A fresh factory refilled from a solved pass: its clusters opened in order under their parents, each node created in
 * the pass's order into the cluster that lists it, each line in the pass's order.
 */
function factoryOf(diagram: ActivityDiagram, geometry: Geometry): DotStringFactory {
  const bib = new Bibliotekon(diagram.getLinks());
  const root = ClusterLayout.root(undefined, diagram, bib.getColorSequence(), diagram.getRootGroup());
  const byId = new Map<string, ClusterLayout>();
  const memberOf = new Map<string, ClusterLayout>();
  for (const [index, dc] of (geometry.dot.clusters ?? []).entries()) {
    const solvedCluster = geometry.clusters[index]!;
    const parent = dc.parentId === undefined ? root : byId.get(dc.parentId)!;
    const cluster = parent.createChild(undefined, solvedCluster.header, bib.getColorSequence(), solvedCluster.group);
    bib.addCluster(cluster);
    byId.set(dc.id, cluster);
    for (const id of dc.nodeIds) memberOf.set(id, cluster);
  }
  for (const n of geometry.nodes) {
    const node = bib.createNode(n.entity, n.image, SB);
    (memberOf.get(n.id) ?? root).addNode(node);
  }
  const ctx = {
    diagramType: 'ACTIVITY' as const,
    skinParam: diagram.getSkinParam(),
    stringBounder: SB,
    measurer: MEASURER,
  };
  for (const edge of geometry.edges) bib.addLine(new SvekEdgeLine(edge.id, edge.link, ctx, bib));
  return new DotStringFactory(bib, root, 'ACTIVITY', diagram.getSkinParam());
}

interface Golden {
  readonly slug: string;
  readonly diagram: ActivityDiagram;
  readonly geometry: Geometry;
}

function goldens(): Golden[] {
  const out: Golden[] = [];
  for (const slug of readdirSync(GOLDENS)) {
    try {
      const diagram = parseThroughPreprocessor(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8'));
      if (diagram.isUseElk()) continue;
      out.push({ slug, diagram, geometry: solvedPass(diagram) });
    } catch {
      // A golden the driver refuses (an error page) or that lays nothing out (degenerated) has no pass to compare.
    }
  }
  return out;
}

const GOLDEN_LIST = goldens();

describe('DotStringFactory refilled from the core pass, every legacy activity golden', () => {
  it('builds the same DotInputGraph', () => {
    let compared = 0;
    for (const { slug, diagram, geometry } of GOLDEN_LIST) {
      const factory = factoryOf(diagram, geometry);
      const graph = factory.createDotString(SB, DotMode.NORMAL, diagram.getDotStringSkek());
      expect(graph, slug).toEqual(geometry.dot);
      compared += 1;
    }
    expect(compared).toBeGreaterThan(200);
  });

  it("builds the jar's graph for furaka-10-cidi951, in absolute values (its svek-1.dot)", () => {
    const golden = GOLDEN_LIST.find((g) => g.slug === 'furaka-10-cidi951')!;
    const graph = factoryOf(golden.diagram, golden.geometry).createDotString(
      SB,
      DotMode.NORMAL,
      golden.diagram.getDotStringSkek(),
    );
    const inches = (points: number) => Number((points / 72).toFixed(6));
    // nodesep=0.277778; ranksep=0.555556 (the activity floors, DotStringFactory.java:268-284).
    expect([inches(graph.nodeSep!), inches(graph.rankSep!)]).toEqual([0.277778, 0.555556]);
    // sh0006 [shape=circle,width=0.277778,height=0.277778]; sh0007 [shape=rect,style=rounded,width=0.787153,height=0.444444]
    expect(graph.nodes.map((n) => [inches(n.width), inches(n.height)])).toEqual([
      [0.277778, 0.277778],
      [0.787153, 0.444444],
    ]);
    // sh0006->sh0007[...,minlen=1,...]
    expect(graph.edges.map((e) => e.attributes?.minLen)).toEqual([1]);
  });

  it('solves every node, cluster and line to the same geometry', () => {
    let clusters = 0;
    for (const { slug, diagram, geometry } of GOLDEN_LIST) {
      const factory = factoryOf(diagram, geometry);
      const result = layoutGraph(factory.createDotString(SB, DotMode.NORMAL, diagram.getDotStringSkek()), SVEK_FRAME);
      factory.solve(result);
      const bib = factory.getBibliotekon();
      expect(
        bib.allNodes().map((n) => n.getPosition()),
        slug,
      ).toEqual(geometry.nodes.map((n) => ({ x: n.x, y: n.y })));
      for (const [i, cl] of bib.allCluster().entries()) {
        const solvedCluster = geometry.clusters[i]!;
        expect(cl.getRectangleArea(), slug).toEqual({
          x: solvedCluster.x,
          y: solvedCluster.y,
          width: solvedCluster.width,
          height: solvedCluster.height,
        });
        expect(cl.getTitlePosition(), slug).toEqual(solvedCluster.title);
        clusters += 1;
      }
      for (const [i, line] of bib.allLines().entries()) {
        const { points, labelX, labelY, tailLabelX, tailLabelY, headLabelX, headLabelY, epX, epY, reversed } =
          geometry.edges[i]!;
        const read = { points, labelX, labelY, tailLabelX, tailLabelY, headLabelX, headLabelY, epX, epY, reversed };
        const expected = Object.fromEntries(Object.entries(read).filter(([, v]) => v !== undefined));
        expect(line.getSolved(), slug).toMatchObject(expected);
      }
    }
    expect(clusters).toBeGreaterThan(0);
  });
});

describe('DotStringFactory, the rest of its surface', () => {
  const diagram = parseThroughPreprocessor('@startuml\n(*) --> A\nA -> B\n@enduml\n');
  const geometry = solvedPass(diagram);

  it('a nested pass writes no separator; the version is the modern one; there is no dot executable', () => {
    const factory = factoryOf(diagram, geometry);
    const graph = factory.createDotString(SB, DotMode.NORMAL, []);
    expect(graph.omitSepAttrs).toBe(true);
    expect(graph.nodeSep).toBeUndefined();
    expect(factory.getGraphvizVersion()).toBe(SEAM_GRAPHVIZ_VERSION);
    expect(factory.illegalDotExe()).toBe(false);
    expect(() => factory.getDotExe()).toThrow(/UnsupportedOperationException/);
  });

  it('writes aspect= and ratio= verbatim, and refuses a line it does not know', () => {
    const factory = factoryOf(diagram, geometry);
    const graph = factory.createDotString(SB, DotMode.NORMAL, ['nodesep=.20;', 'aspect=0.5;', 'ratio=fill;']);
    expect([graph.aspect, graph.ratio, graph.nodeSep, graph.rankSep, graph.omitSepAttrs]).toEqual([
      '0.5',
      'fill',
      20,
      undefined,
      undefined,
    ]);
    expect(() => factory.createDotString(SB, DotMode.NORMAL, ['layout=neato;'])).toThrow(/unported/);
  });

  it('NO_LEFT_RIGHT_AND_XLABEL asks each line for an xlabel', () => {
    const diagramL = parseThroughPreprocessor('@startuml\n(*) --> A\nA -->[yes] B\n@enduml\n');
    const geo = solvedPass(diagramL);
    const factory = factoryOf(diagramL, geo);
    const normal = factory.createDotString(SB, DotMode.NORMAL, []);
    const xlabel = factory.createDotString(SB, DotMode.NO_LEFT_RIGHT_AND_XLABEL, []);
    const lines = factory.getBibliotekon().allLines();
    expect(xlabel.edges).toEqual(lines.map((l) => l.appendLine(true, SB)));
    expect(xlabel.edges).not.toEqual(normal.edges);
  });

  it('under kermor: the vertical dzeta divisor is 100 and the linked groups are implicit nodes', () => {
    const diagramK = parseThroughPreprocessor(
      '@startuml\n!pragma kermor on\npartition P {\n(*) --> A\n}\nP -->[a long label on the link] B\n@enduml\n',
    );
    const geo = solvedPass(diagramK);
    const graph = factoryOf(diagramK, geo).createDotString(SB, DotMode.NORMAL, diagramK.getDotStringSkek());
    expect(graph).toEqual(geo.dot);
    expect(graph.kermor).toBe(true);
    expect(graph.nodes.filter((n) => n.implicit === true).length).toBe(1);
  });

  it('solve refuses a layout missing a node, and leaves a missing line unsolved (SvekEdge.java:679-681)', () => {
    const factory = factoryOf(diagram, geometry);
    const result = layoutGraph(factory.createDotString(SB, DotMode.NORMAL, []), SVEK_FRAME);
    expect(() => factory.solve({ ...result, nodes: result.nodes.slice(1) })).toThrow(/did not lay out node/);
    factory.solve({ ...result, edges: result.edges.slice(1) });
    const lost = result.edges[0]!.id;
    const lines = factory.getBibliotekon().allLines();
    expect(lines.filter((l) => l.getSolved() === undefined).map((l) => l.id)).toEqual([lost]);
  });

  it('moveDelta moves every node and cluster, and accumulates on every line', () => {
    const diagramP = parseThroughPreprocessor('@startuml\npartition P {\n(*) --> A\n}\nA --> B\n@enduml\n');
    const geo = solvedPass(diagramP);
    const factory = factoryOf(diagramP, geo);
    factory.solve(layoutGraph(factory.createDotString(SB, DotMode.NORMAL, diagramP.getDotStringSkek()), SVEK_FRAME));
    const bib = factory.getBibliotekon();
    const before = bib.allNodes().map((n) => n.getPosition());
    const box = bib.allCluster()[0]!.getRectangleArea()!;
    factory.moveDelta(3, 7);
    expect(bib.allNodes().map((n) => n.getPosition())).toEqual(before.map((p) => ({ x: p.x + 3, y: p.y + 7 })));
    expect(bib.allCluster()[0]!.getRectangleArea()).toEqual({ ...box, x: box.x + 3, y: box.y + 7 });
    expect(bib.allLines().map((l) => l.getDelta())).toEqual(bib.allLines().map(() => ({ x: 3, y: 7 })));
  });
});

describe('DotStringFactory#alignEdgesAtLabelNodes under splines=ortho (DotStringFactory.java:496-662)', () => {
  const diagram = parseThroughPreprocessor(
    '@startuml\nskinparam linetype ortho\n(*) --> "x" as transition_1\ntransition_1 --> B\n@enduml\n',
  );
  const geometry = solvedPass(diagram);
  const LABEL = { x: 100, y: 200 };

  type P = { x: number; y: number };
  const seg = (a: P, b: P): P[] => [a, a, b, b];

  /**
   * Solves a layout with every node centred on the label node, which stands at {@link LABEL}, and the two lines on the
   * given paths. With one centre for both ends, no line is reversed (`inversed < normal`, SvekEdge.java:699-707).
   */
  function solveWith(path0: P[], path1: P[]) {
    const factory = factoryOf(diagram, geometry);
    const result = layoutGraph(factory.createDotString(SB, DotMode.NORMAL, diagram.getDotStringSkek()), SVEK_FRAME);
    const bib = factory.getBibliotekon();
    const label = bib.allNodes().find((n) => bib.getLeaf(n).getName() === 'transition_1')!;
    const center = { x: LABEL.x + label.getWidth() / 2, y: LABEL.y + label.getHeight() / 2 };
    const nodes = result.nodes.map((n) => {
      const node = bib.allNodes().find((candidate) => candidate.getUid() === n.id)!;
      return { ...n, x: center.x - node.getWidth() / 2, y: center.y - node.getHeight() / 2 };
    });
    const edges = result.edges.map((e, i) => ({ ...e, points: i === 0 ? path0 : path1 }));
    factory.solve({ ...result, nodes, edges });
    const lines = bib.allLines();
    return {
      cx: center.x,
      cy: center.y,
      solved: lines.map((l) => l.getSolved()!.points),
    };
  }

  /** The label's centre, from a first solve (the node size is the image's). */
  const { cx, cy } = solveWith(seg({ x: 0, y: 0 }, { x: 0, y: 1 }), seg({ x: 0, y: 2 }, { x: 0, y: 3 }));
  const inPath = seg({ x: 50, y: cy - 100 }, { x: 50, y: cy - 5 });
  const outPath = seg({ x: 60, y: cy + 5 }, { x: 60, y: cy + 100 });
  // Incoming: vertical to endY - 20, a jog to the label centre x, vertical to the end (`:620-635`).
  const inCorner = [
    { x: 50, y: cy - 100 },
    { x: 50, y: cy - 100 },
    { x: 50, y: cy - 25 },
    { x: 50, y: cy - 25 },
    { x: 50, y: cy - 25 },
    { x: cx, y: cy - 25 },
    { x: cx, y: cy - 25 },
    { x: cx, y: cy - 25 },
    { x: cx, y: cy - 5 },
    { x: cx, y: cy - 5 },
  ];
  // Outgoing: vertical at the label centre x to startY + 20, a jog to the end x, vertical to the end (`:637-655`).
  const outCorner = [
    { x: cx, y: cy + 5 },
    { x: cx, y: cy + 5 },
    { x: cx, y: cy + 25 },
    { x: cx, y: cy + 25 },
    { x: cx, y: cy + 25 },
    { x: 60, y: cy + 25 },
    { x: 60, y: cy + 25 },
    { x: 60, y: cy + 25 },
    { x: 60, y: cy + 100 },
    { x: 60, y: cy + 100 },
  ];

  it('the line ending nearer the label centre is the incoming one; both get their corners', () => {
    expect(solveWith(inPath, outPath).solved).toEqual([inCorner, outCorner]);
  });

  it('when the first line starts nearer the centre, the second is the incoming one (`:546-552`)', () => {
    expect(solveWith(outPath, inPath).solved).toEqual([outCorner, inCorner]);
  });

  it('ends already within 5 in x, or more than 30 apart in y, are left alone (`:578-585`)', () => {
    const near = seg({ x: 53, y: cy + 5 }, { x: 53, y: cy + 100 });
    expect(solveWith(inPath, near).solved).toEqual([inPath, near]);
    const far = seg({ x: 60, y: cy + 40 }, { x: 60, y: cy + 100 });
    expect(solveWith(inPath, far).solved).toEqual([inPath, far]);
  });

  it('a path whose both ends sit within 1 of the target is not rebuilt (`:612-615`)', () => {
    expect(rebuildPathWithCorner({ x: 10.5, y: 0 }, { x: 9.5, y: 40 }, 10, true)).toBeUndefined();
    expect(rebuildPathWithCorner({ x: 10.5, y: 0 }, { x: 12, y: 40 }, 10, false)).toEqual([
      { x: 10, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 20 },
      { x: 10, y: 20 },
      { x: 10, y: 20 },
      { x: 12, y: 20 },
      { x: 12, y: 20 },
      { x: 12, y: 20 },
      { x: 12, y: 40 },
      { x: 12, y: 40 },
    ]);
  });
});
