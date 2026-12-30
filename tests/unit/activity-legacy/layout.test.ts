/**
 * laep T2b: the solved root pass of a legacy activity diagram, against the positions the jar drew (cached `in.svg` of
 * the rows; the jar's frame is ours plus a constant translation, which `SvekResult#calculateDimension` owns, so the
 * checks are distances inside one frame). Since sdc T9a the pass is the core svek driver's (`dotOf`), read before
 * `calculateDimension` moves it.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EntityImageSimpleEmpty } from '../../../src/core/svek/EntityImageSimpleEmpty.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { SvekResult } from '../../../src/core/svek/SvekResult.js';
import { activityLegacyPlugin } from '../../../src/diagrams/activity-legacy/index.js';
import { layoutActivityLegacy } from '../../../src/diagrams/activity-legacy/layout.js';
import { dotOf, MEASURER, parseThroughPreprocessor, rowSource } from '../../helpers/legacy-activity-dot.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { emptyDiagram } from './helpers.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';
import { renderLegacy } from '../../helpers/legacy-activity-render.js';

const FIXTURES = join(import.meta.dirname, 'fixtures');

const geometryOf = (slug: string) => dotOf(parseThroughPreprocessor(rowSource('activity', slug)));

describe('layoutActivityLegacy', () => {
  it('bokuba-91-poda774: one column, the jar ranks 60/72/48/48/72 apart (oracle in.svg tops 6/66/138/186/234/306)', () => {
    const geometry = geometryOf('bokuba-91-poda774');

    expect(geometry.nodes.map((n) => n.entity.getName())).toEqual([
      'start',
      'VerifyReservation',
      'Y1',
      'Y2',
      'GiveTravelDocumentation',
      'end',
    ]);
    // The svek frame: each oracle top plus the 2 `moveDelta(6 - minY)` takes off (`SvekResult.java:130`).
    expect(geometry.nodes.map((n) => n.y)).toEqual([8, 68, 140, 188, 236, 308]);
    for (const node of geometry.nodes) expect(node.x + node.width / 2).toBeCloseTo(79.37, 1);
  });

  it('bokuba-91-poda774: the first spline starts under the start circle (oracle path M86.37,26.44 - 7, 6)', () => {
    const edge = geometryOf('bokuba-91-poda774').edges[0]!;

    const points = edge.line.getSolved()!.points;
    expect(points[0]!.x).toBeCloseTo(79.37, 2);
    expect(points[0]!.y).toBeCloseTo(28.44, 2);
    expect(points.at(-1)!.y).toBeCloseTo(67.56, 2);
    expect(edge.link.getEntity1().getName()).toBe('start');
  });

  it('cozepi-30-jenu085: two partitions boxed 66 wide around their nodes, 105 between the two activities', () => {
    const geometry = geometryOf('cozepi-30-jenu085');
    const [first, second] = geometry.clusters.map((c) => ({ group: c.getGroup(), ...c.getRectangleArea()! }));
    const [start, a1, a2] = geometry.nodes;

    expect(first!.group.getName()).toBe('P1');
    expect(second!.group.getName()).toBe('P2');
    expect([first!.width, first!.height, second!.width, second!.height]).toEqual([66, 141, 66, 81]);
    expect(a2!.y - a1!.y).toBe(105);
    expect(a1!.y - start!.y).toBe(60);
    expect(first!.x).toBeLessThan(a1!.x);
    expect(first!.y + first!.height).toBeLessThan(second!.y + second!.height);
    // The title table's min corner `solveClusters` read (label centre less half its size), in the svek frame.
    const title = geometry.clusters[0]!.getTitlePosition()!;
    expect(title.x).toBeCloseTo(40.5, 9);
    // The topmost ink of the pass: `moveDelta(6 - minY)` takes it to the 6 the oracle's title stands at (baseline
    // 18.889 less the 12.889 ascent).
    expect(title.y).toBe(28);
    expect(geometry.graph.clusters![0]!.titleTableWidth).toBe(17);
  });

  it('a note link keeps its label table centre (guzecu-01-didu313: two minlen 0 links, no label)', () => {
    const geometry = geometryOf('guzecu-01-didu313');

    expect(geometry.edges).toHaveLength(4);
    expect(geometry.edges.filter((e) => e.link.getLength() === 1)).toHaveLength(2);
    expect(geometry.edges.every((e) => e.line.getSolved()!.points.length >= 4)).toBe(true);
  });

  it('a labelled link reports the label centre (petora-44-nafe514: [true] is 20 wide)', () => {
    const geometry = geometryOf('petora-44-nafe514');
    const labelled = geometry.edges.filter((e) => e.line.getSolved()!.labelX !== undefined);
    const widthOf = (id: string) => geometry.graph.edges.find((g) => g.id === id)?.attributes?.labelWidth;

    expect(labelled.length).toBeGreaterThan(0);
    expect(labelled.some((e) => widthOf(e.line.id) === 20)).toBe(true);
  });

  it('a diagram with nothing in it is the 10x10 of EntityImageSimpleEmpty', () => {
    const block = layoutActivityLegacy(emptyDiagram(), MEASURER);
    const dim = block.calculateDimension(new MeasurerStringBounder(MEASURER));

    expect(block).toBeInstanceOf(EntityImageSimpleEmpty);
    expect([dim.getWidth(), dim.getHeight()]).toEqual([10, 10]);
  });

  it('an empty partition alone is a group, not a degenerated diagram (DotData.java:68-70): muted to a node, as the jar', () => {
    // `printGroup` mutes it to an EMPTY_PACKAGE node (GraphvizImageBuilder.java:416-418), so the pass lays one node
    // out; the jar's svg is `scripts/oracle-render.sh`'s.
    const puml = readFileSync(join(FIXTURES, 'empty-partition-alone.puml'), 'utf8');
    const oracle = readFileSync(join(FIXTURES, 'empty-partition-alone.svg'), 'utf8');

    expect(dotOf(parseThroughPreprocessor(puml)).nodes.map((n) => n.entity.getName())).toEqual(['P']);
    expect(compareSvg(renderLegacy(puml), oracle, 'deterministic').diffs).toEqual([]);
  });

  it('a note embedding another legacy activity ({{ }}) draws both, each through its own maker, as the jar', () => {
    // Two makers, two `Bibliotekon`s and colour sequences: the nested one draws `ent0001`-numbered ids of its own.
    const puml = readFileSync(join(FIXTURES, 'nested-legacy-note.puml'), 'utf8');
    const oracle = readFileSync(join(FIXTURES, 'nested-legacy-note.svg'), 'utf8');
    const svg = renderLegacy(puml);

    expect(compareSvg(svg, oracle, 'deterministic').diffs).toEqual([]);
    const href = /<image [^>]*xlink:href="data:image\/svg\+xml;base64,([^"]+)"/.exec(svg)![1]!;
    const nested = atob(href);
    expect(nested.match(/<ellipse /g)).toHaveLength(3);
    expect(nested).toContain('>B</text>');
  });

  it('the plugin lays out through layoutActivityLegacy', () => {
    const diagram = parseThroughPreprocessor(rowSource('activity', 'bokuba-91-poda774'));
    const { textBlock } = activityLegacyPlugin.layoutSync(diagram, defaultTheme, MEASURER);

    expect(textBlock).toBeInstanceOf(SvekResult);
    const factory = (textBlock as SvekResult).getDotStringFactory();
    expect(factory.getBibliotekon().allNodes()).toHaveLength(6);
    expect(factory.getDotInput()!.rankDir).toBeUndefined();
  });

  it('an autarkic group is one leaf of the parent pass: start and the 61.625 x 115 group (fozoxu-26-fibu076)', () => {
    const { nodes, edges } = geometryOf('fozoxu-26-fibu076');

    expect(nodes.map((n) => [n.entity.getName(), n.width, n.height])).toEqual([
      ['start', 20, 20],
      ['##2', 61.625, 115],
    ]);
    expect(edges).toHaveLength(1);
  });

  it('swimlane partitions solve as four lanes and the scaffolding stays out (cutuzu-67-sona398)', () => {
    const { nodes, clusters } = geometryOf('cutuzu-67-sona398');

    expect(clusters).toHaveLength(4);
    expect(nodes.map((n) => n.id).filter((id) => /Point|In/.test(id))).toEqual([]);
  });
});
