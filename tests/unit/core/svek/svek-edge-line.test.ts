/**
 * sdc T5: `SvekEdgeLine` (the construction half of `SvekEdge`) — its ends and colours, `solveLine`, and the
 * `SvekEdgeInput` the drawing half takes. Legacy activity: a fresh registry refilled from the core driver's solved
 * pass names, solves and builds what the driver's own lines did (T5 proved them against the activity copy, which T9a
 * retired; base equality is the snapshot's). Chen: the same, over the core pass of a diagram with a subset link (its
 * copy retired in T10).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:219-358, 641-990
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { Bibliotekon } from '../../../../src/core/svek/Bibliotekon.js';
import { SvekEdgeLine } from '../../../../src/core/svek/svek-edge-line.js';
import { createSvekEdgeInput } from '../../../../src/core/svek/svek-edge-input.js';
import { drawEdges, edgeInputsOf } from '../../../../src/core/svek/svek-result-edges.js';
import { renderDrawableToFragment } from '../../../../src/core/klimt/document-shell-fragment.js';
import { buildEdgeTexts } from '../../../../src/core/svek/svek-edge-texts.js';
import { ClusterLayout } from '../../../../src/core/svek/cluster-layout.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { layoutGraph } from '../../../../src/core/graph-layout.js';
import { IllegalArgumentException } from '../../../../src/core/real/AbstractReal.js';
import { MagneticBorderNone } from '../../../../src/core/klimt/geom/MagneticBorderNone.js';
import type { SvekEdgeInput } from '../../../../src/core/svek/SvekEdge.js';
import type { ActivityDiagram } from '../../../../src/diagrams/activity-legacy/ActivityDiagram.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { NO_GUIDE } from '../../../helpers/guide-line.js';
import {
  ALL_GOLDENS_TIMEOUT_MS,
  dotOf,
  MEASURER,
  parseThroughPreprocessor,
  SEAMS,
} from '../../../helpers/legacy-activity-dot.js';
import { rootPassOf } from '../../../helpers/svek-root-pass.js';
import { parseOk as parseChenOk } from '../../cheneer/helpers.js';

/** The driver reads its pass in the jar's svek frame (`DotStringFactory#getSvg`). */
const SVEK_FRAME = { svekFrame: true } as const;

const SB = new MeasurerStringBounder(MEASURER);
const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/activity-legacy');

/** The input with its function-valued members (resolvers, magnets) replaced by their presence. */
function comparable(input: SvekEdgeInput): Record<string, unknown> {
  const json = JSON.stringify(input, (_key, value: unknown) =>
    typeof value === 'function' ? 'fn' : value instanceof MagneticBorderNone ? 'magnet' : value,
  );
  return JSON.parse(json) as Record<string, unknown>;
}

/** The core driver's solved root pass of `diagram`, read as the lines and clusters it laid out. */
function passOf(diagram: ActivityDiagram) {
  const pass = dotOf(diagram);
  return {
    dot: pass.graph,
    nodes: pass.nodes,
    clusters: pass.clusters.map((c) => ({
      group: c.getGroup(),
      header: c.getClusterHeader(),
      ...c.getRectangleArea()!,
    })),
    edges: pass.edges.map(({ link, line }) => ({
      id: line.id,
      link,
      line,
      startUid: line.startUid,
      endUid: line.endUid,
      points: line.getSolved()!.points,
      tailCluster: line.ltail,
    })),
  };
}

type Pass = ReturnType<typeof passOf>;

type PlacedNode = Pass['nodes'][number];

/** Creates each node where the pass solved it: `solveLine` orients a line by its nodes' centres (SvekEdge.java:693-707). */
function placeNodes(bib: Bibliotekon, nodes: readonly PlacedNode[]): void {
  for (const n of nodes) bib.createNode(n.entity, n.image, SB).moveDelta(n.x, n.y);
}

/** A fresh registry of one root pass: a node per placed leaf, in the pass's order. */
function registry(diagram: ActivityDiagram, geometry: Pass): Bibliotekon {
  const bib = new Bibliotekon(diagram.getLinks());
  placeNodes(bib, geometry.nodes);
  return bib;
}

describe('SvekEdgeLine refilled from the core pass, every cluster-free legacy activity golden', () => {
  it(
    'names the same ends, solves the same spline and builds the same SvekEdgeInput',
    { timeout: ALL_GOLDENS_TIMEOUT_MS },
    () => {
      let compared = 0;
      for (const slug of readdirSync(GOLDENS)) {
        let diagram: ActivityDiagram;
        let geometry: Pass;
        try {
          diagram = parseThroughPreprocessor(readFileSync(join(GOLDENS, slug, 'input.puml'), 'utf8'));
          geometry = passOf(diagram);
        } catch {
          continue;
        }
        if (geometry.clusters.length > 0) continue;

        const bib = registry(diagram, geometry);
        const result = layoutGraph(geometry.dot, SVEK_FRAME);
        const ctx = {
          diagramType: 'ACTIVITY' as const,
          skinParam: diagram.getSkinParam(),
          stringBounder: SB,
          measurer: MEASURER,
        };
        const inputCtx = {
          ...ctx,
          nodes: geometry.nodes,
          nodeMagnetOf: () => undefined,
          nodeAreaOf: () => undefined,
          magnetOf: () => new MagneticBorderNone(),
        };
        for (const edge of geometry.edges) {
          const line = new SvekEdgeLine(edge.id, edge.link, ctx, bib);
          bib.addLine(line);
          expect([line.startUid, line.endUid], slug).toEqual([edge.startUid, edge.endUid]);
          line.solveLine(result.edges.find((e) => e.id === edge.id)!);
          expect(line.getSolved()!.points, slug).toEqual(edge.points);
          expect(comparable(createSvekEdgeInput(line, inputCtx)), slug).toEqual(
            comparable(createSvekEdgeInput(edge.line, inputCtx)),
          );
          compared += 1;
        }
      }
      expect(compared).toBeGreaterThan(600);
    },
  );

  it('takes four colours after the nodes, and answers the registry queries', () => {
    const diagram = parseThroughPreprocessor('@startuml\n(*) --> A\nA -> B\n@enduml\n');
    const geometry = passOf(diagram);
    const bib = registry(diagram, geometry);
    const ctx = {
      diagramType: 'ACTIVITY' as const,
      skinParam: diagram.getSkinParam(),
      stringBounder: SB,
      measurer: MEASURER,
    };
    const [l1, l2] = geometry.edges.map((e) => new SvekEdgeLine(e.id, e.link, ctx, bib));
    const nodes = geometry.nodes.length;
    expect([l1!.lineColor, l1!.noteLabelColor, l1!.startTailColor, l1!.endHeadColor]).toEqual(
      [2, 3, 4, 5].map((c) => c + nodes),
    );
    expect(l2!.lineColor).toBe(6 + nodes);
    expect(l1!.getLength()).toBe(2);
    expect(l2!.getLength()).toBe(1);
    expect(l1!.hasNoteLabelText()).toBe(false);
    expect(l1!.isLink(geometry.edges[0]!.link)).toBe(true);
    expect(l1!.isLinkFromOrTo(geometry.edges[1]!.link.getEntity1())).toBe(true);
    expect(l1!.sameConnections(l2!)).toBe(false);
    expect(l1!.getLink()).toBe(geometry.edges[0]!.link);
    expect(l1!.getSolved()).toBeUndefined();
    expect(() =>
      createSvekEdgeInput(l1!, {
        ...ctx,
        nodes: [],
        nodeMagnetOf: () => undefined,
        nodeAreaOf: () => undefined,
        magnetOf: () => new MagneticBorderNone(),
      }),
    ).toThrow(/not solved/);
    // A length-2 link asks no width; its height is its decor margins (`getDecorDzeta`, SvekEdge.java:1183-1188).
    expect(l1!.getHorizontalDzeta(SB)).toBe(0);
    expect(l1!.getVerticalDzeta(SB)).toBe(geometry.edges[0]!.line.getVerticalDzeta(SB));
    expect(l1!.getVerticalDzeta(SB)).toBeGreaterThan(0);
    expect(l1!.appendLine(false, SB)).toEqual(geometry.dot.edges[0]);
  });

  it('a partition end is its cluster special point, clipped to the solved cluster box (ltail)', () => {
    const diagram = parseThroughPreprocessor('@startuml\npartition P {\n(*) --> A\n}\nP --> B\n@enduml\n');
    const geometry = passOf(diagram);
    const bib = registry(diagram, geometry);
    const group = geometry.clusters[0]!.group;
    const cluster = ClusterLayout.root(undefined, diagram, bib.getColorSequence(), diagram.getRootGroup()).createChild(
      undefined,
      geometry.clusters[0]!.header,
      bib.getColorSequence(),
      group,
    );
    bib.addCluster(cluster);
    const box = geometry.clusters[0]!;
    cluster.setPosition(box.x, box.y, box.width, box.height);
    const ctx = {
      diagramType: 'ACTIVITY' as const,
      skinParam: diagram.getSkinParam(),
      stringBounder: SB,
      measurer: MEASURER,
    };
    const edge = geometry.edges.find((e) => e.tailCluster !== undefined)!;
    const line = new SvekEdgeLine(edge.id, edge.link, ctx, bib);
    expect(line.startUid).toBe(edge.startUid);
    expect(line.ltail).toBe(cluster);
    const raw = layoutGraph(geometry.dot, SVEK_FRAME).edges.find((e) => e.id === edge.id)!;
    line.solveLine(raw);
    expect(line.getSolved()!.points).toEqual(edge.points);
  });

  it('a line graphviz lost stays unsolved and is not drawn (SvekEdge.java:675-681, 890-893)', () => {
    const diagram = parseThroughPreprocessor('@startuml\n(*) --> A\nA --> B\n@enduml\n');
    const geometry = passOf(diagram);
    const bib = registry(diagram, geometry);
    const ctx = {
      diagramType: 'ACTIVITY' as const,
      skinParam: diagram.getSkinParam(),
      stringBounder: SB,
      measurer: MEASURER,
    };
    const [lost, kept] = geometry.edges.map((e) => new SvekEdgeLine(e.id, e.link, ctx, bib));
    bib.addLine(lost!);
    bib.addLine(kept!);
    const raw = layoutGraph(geometry.dot, SVEK_FRAME).edges;
    lost!.solveLine({ ...raw.find((e) => e.id === lost!.id)!, points: [] });
    kept!.solveLine(raw.find((e) => e.id === kept!.id)!);
    const inputs = edgeInputsOf(bib, ctx);
    expect([...inputs.keys()]).toEqual([kept]);
    expect([lost!.getSolved(), lost!.getStartContactPoint(), lost!.getEndContactPoint()]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    // Its extremities were never built: the type they are built from is read in `solveLine` (`SvekEdge.java:729`).
    expect(() => lost!.getExtremityType()).toThrow('the line is not solved');
    const { body } = renderDrawableToFragment(
      { drawU: (ug) => drawEdges(ug, bib, inputs) },
      { uid: 'lost-line', width: 1000, height: 1000, measurer: MEASURER },
    );
    expect(body.match(/<g class="link"/g)).toHaveLength(1);
  });

  it('a group end with no opened cluster is an IllegalArgumentException', () => {
    const diagram = parseThroughPreprocessor('@startuml\npartition P {\n(*) --> A\n}\nP --> B\n@enduml\n');
    const geometry = passOf(diagram);
    const bib = registry(diagram, geometry);
    const ctx = {
      diagramType: 'ACTIVITY' as const,
      skinParam: diagram.getSkinParam(),
      stringBounder: SB,
      measurer: MEASURER,
    };
    const edge = geometry.edges.find((e) => e.tailCluster !== undefined)!;
    expect(() => new SvekEdgeLine(edge.id, edge.link, ctx, bib)).toThrow(IllegalArgumentException);
  });
});

describe('core SvekEdge construction on a Chen pass', () => {
  it('a subset link takes labelShield 7; a fresh line solves and builds what the driver line did', () => {
    const diagram = parseChenOk(
      '@startchen',
      'entity A {',
      '}',
      'entity B {',
      '}',
      'relationship R {',
      '}',
      'A -1- R',
      'A ->- B',
      'R =N= B',
      '@endchen',
    );
    const pass = rootPassOf(new CucaDiagramFileMakerSvek(diagram).getTextBlock(SEAMS));
    const result = layoutGraph(pass.graph, SVEK_FRAME);
    const skinParam = diagram.getSkinParam();
    const ctx = { diagramType: diagram.getDiagramType(), skinParam, stringBounder: SB, measurer: MEASURER };
    const inputCtx = {
      ...ctx,
      nodes: pass.nodes,
      nodeMagnetOf: () => undefined,
      nodeAreaOf: () => undefined,
      magnetOf: () => new MagneticBorderNone(),
    };
    const bib = new Bibliotekon(diagram.getLinks());
    placeNodes(bib, pass.nodes);
    const shields = pass.edges.map(({ link, line: driven }) => {
      const texts = buildEdgeTexts(link, ctx, NO_GUIDE);
      expect(texts.labelDim).toEqual(driven.texts.labelDim);
      expect(texts.labelShield).toBe(driven.texts.labelShield);
      const line = new SvekEdgeLine(driven.id, link, ctx, bib);
      line.solveLine(result.edges.find((e) => e.id === driven.id)!);
      expect(line.getSolved()!.points).toEqual(driven.getSolved()!.points);
      expect(comparable(createSvekEdgeInput(line, inputCtx))).toEqual(
        comparable(createSvekEdgeInput(driven, inputCtx)),
      );
      return texts.labelShield;
    });
    expect(shields).toContain(7);
  });
});
