/**
 * The Chen DOT build and layout (cheneer T2c), since sdc T10 the core svek driver's: the DOT graph it hands the one
 * dot-engine seam, compared structurally with the jar's `svek-1.dot` of the planning probes, and the one-leaf
 * short-circuit that never reaches graphviz (`GraphvizImageBuilder.java:145-158`).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setLayoutInputObserver } from '../../../src/core/graph-layout.js';
import type { DotInputGraph } from '../../../src/core/graph-layout.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { Bibliotekon } from '../../../src/core/svek/Bibliotekon.js';
import type { SvekEdgeLine } from '../../../src/core/svek/svek-edge-line.js';
import { EntityImageDegenerated } from '../../../src/core/svek/EntityImageDegenerated.js';
import { createEntityImageBlockInternal } from '../../../src/core/svek/GeneralImageBuilder.js';
import { layoutChen } from '../../../src/diagrams/cheneer/layout.js';
import { rootPassOf } from '../../helpers/svek-root-pass.js';
import { compareStructural, dotInputToStructural, parseSvekDot } from '../../oracle/svek-dot.js';
import { structuralFailures } from '../../oracle/dot-parity-backlogs.js';
import { graphvizProbeSlugs, oracleDot, parseProbe, probeSource } from './oracle-fixtures.js';
import { renderChen } from './render-chen.js';

let captured: DotInputGraph[] = [];
beforeEach(() => {
  captured = [];
  setLayoutInputObserver(({ graph }) => captured.push(graph));
});
afterEach(() => setLayoutInputObserver(undefined));

const measurer = new DeterministicMeasurer();

describe('layoutChen: the DOT against the jar svek-1.dot', () => {
  it.each(['vega-chen-movie', 'cov-cardinality', 'cov-rankdir'])('%s is structurally equal', (slug) => {
    layoutChen(parseProbe(slug), measurer);
    expect(captured).toHaveLength(1);
    const diff = compareStructural(parseSvekDot(oracleDot(slug)), dotInputToStructural(captured[0]!));
    expect(structuralFailures(diff)).toEqual([]);
  });

  // Through `renderSync`, so `skinparam` and `<style>` lines reach the diagram; its render step is T2d's and its error
  // is the page `renderSync` answers, after the layout graph has been observed.
  it.each(graphvizProbeSlugs())('%s: every probe the jar laid out matches', (slug) => {
    renderChen(probeSource(slug));
    expect(captured).toHaveLength(1);
    const diff = compareStructural(parseSvekDot(oracleDot(slug)), dotInputToStructural(captured[0]!));
    expect(structuralFailures(diff)).toEqual([]);
    expect(diff.maxSizeDeltaIn).toBeLessThan(0.01);
  });

  it('sets rankdir=LR from `left to right direction`', () => {
    layoutChen(parseProbe('cov-rankdir'), measurer);
    expect(captured[0]!.rankDir).toBe('LR');
  });

  it('writes the non-activity separators: 35px nodesep, 60px ranksep', () => {
    layoutChen(parseProbe('vega-chen-movie'), measurer);
    expect(captured[0]!.nodeSep).toBe(35);
    expect(captured[0]!.rankSep).toBe(60);
  });
});

describe('layoutChen: a diagram with one leaf and no link', () => {
  it('sends no graph to the observer and answers the leaf with its 7px delta', () => {
    const diagram = parseProbe('cov-entity-empty');
    const block = layoutChen(diagram, measurer);
    expect(captured).toEqual([]);
    expect(block).toBeInstanceOf(EntityImageDegenerated);
    // `orig.calculateDimension(...).delta(delta * 2, delta * 2)`, delta 7 (EntityImageDegenerated.java:49, 66-69).
    const sb = new MeasurerStringBounder(measurer);
    const leaf = diagram.leafs()[0]!;
    const orig = createEntityImageBlockInternal(leaf, diagram.getSkinParam(), new Bibliotekon<SvekEdgeLine>([]), {
      isHideEmptyDescriptionForState: diagram.isHideEmptyDescriptionForState(),
      portionShower: diagram,
    });
    expect(block.calculateDimension(sb).getWidth()).toBe(orig.calculateDimension(sb).getWidth() + 14);
    expect(block.calculateDimension(sb).getHeight()).toBe(orig.calculateDimension(sb).getHeight() + 14);
  });

  it('answers a relationship the same way', () => {
    const block = layoutChen(parseProbe('cov-relationship'), measurer);
    expect(captured).toEqual([]);
    expect(block).toBeInstanceOf(EntityImageDegenerated);
  });
});

describe('layoutChen: the solved geometry', () => {
  it('places every leaf and gives every link a spline', () => {
    const pass = rootPassOf(layoutChen(parseProbe('cov-cardinality'), measurer));
    expect(pass.nodes.length).toBeGreaterThan(1);
    expect(pass.edges.length).toBe(pass.graph.edges.length);
    expect(pass.edges.every((e) => e.line.getSolved()!.points.length >= 4)).toBe(true);
  });
});

describe('layoutChen: a link to a group (`{ A, }` resolves "" to the root)', () => {
  // `Bibliotekon#getNodeUid` answers `Cluster.getSpecialPointId` for a group (Bibliotekon.java:134-135), so
  // `SvekEdge`'s constructor calls `getCluster2`, which finds no cluster holding the root and throws
  // `IllegalArgumentException` (SvekEdge.java:219-225, 254-256). `buildImage` catches only
  // `IllegalStateException` (GraphvizImageBuilder.java:260), so the jar crashes (cov-multi-trailing-comma).
  it('throws the IllegalArgumentException the jar crashes on', () => {
    const diagram = parseProbe('cov-multi-trailing-comma');
    expect(() => layoutChen(diagram, new DeterministicMeasurer())).toThrow(
      'IllegalArgumentException: SvekEdge#getCluster2',
    );
  });
});

describe('layoutChen: the pragma lines of getDotStringSkek (net/atmp/CucaDiagram.java:399-415)', () => {
  // The jar's svek-1.dot carries `ratio=0.5;` and `aspect=0.8;` (`!pragma aspect 0,8`, comma replaced).
  it('passes `!pragma ratio` verbatim', () => {
    renderChen(probeSource('cov-pragma-ratio'));
    expect(captured[0]!.ratio).toBe('0.5');
    expect(captured[0]!.aspect).toBeUndefined();
  });

  it('passes `!pragma aspect` with its comma replaced by a dot', () => {
    renderChen(probeSource('cov-pragma-aspect'));
    expect(captured[0]!.aspect).toBe('0.8');
    expect(captured[0]!.ratio).toBeUndefined();
  });
});
