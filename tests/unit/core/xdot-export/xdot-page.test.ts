/**
 * The page parts of an xdot graph (#431): title, header, footer, caption, legend and mainframe are drawn on the
 * page where the SVG has them, the diagram moves with them, and a note is a node with its connector an edge.
 */
import { describe, expect, it } from 'vitest';
import { renderSync, renderXdotSync, type RenderOptions, type XdotResult } from '../../../../src/index.js';
import { capturePage, pageXdot } from '../../../helpers/description-picture.js';
import { writtenOps } from '../../../helpers/xdot-export.js';
import { readBack, type ReadBack } from '../../../helpers/xdot-graph.js';
import { markDifferences, svgMarks, xdotMarks, type Mark } from '../../../helpers/xdot-marks.js';

const BODY = 'component A\ncomponent B\nA --> B : uses';
const diagram = (...lines: string[]): string => ['@startuml', ...lines, BODY, '@enduml'].join('\n');

/** The SVG puts each stacked part in a group of its own; the xdot draws all of them on the page. */
const PART_GROUP = /^class=(?:title|header|footer|caption|legend)$/;
const onPage = (marks: readonly Mark[]): Mark[] =>
  marks.map((mark) => (PART_GROUP.test(mark.owner) ? { ...mark, owner: '(page)' } : mark));

function graphOf(result: XdotResult): Extract<XdotResult, { kind: 'graph' }> {
  if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
  return result;
}

function read(source: string, options?: RenderOptions): ReadBack {
  return readBack(graphOf(renderXdotSync(source, options)).xdot);
}

/** Where the page of the xdot export differs from the SVG of the same source. */
function differences(source: string, options?: RenderOptions): string[] {
  const xdot = pageXdot(capturePage(source, options));
  const svg = onPage(svgMarks(renderSync(source, options)));
  expect(svg.length).toBeGreaterThan(0);
  return markDifferences(svg, xdotMarks(xdot.getLayers(), xdot.getImages()));
}

/** The size of the page as the SVG states it: the view box, a whole number of pixels. */
function svgSize(source: string, options?: RenderOptions): number[] {
  const viewBox = /viewBox="0 0 (\S+) (\S+)"/.exec(renderSync(source, options))!;
  return [Number(viewBox[1]), Number(viewBox[2])];
}

const bbOf = (graph: ReadBack): number[] => graph.graph['bb']!.split(',').map(Number);

/** The places that the steps of one drawing name, as points with y up: the points of a shape, the anchor of the rest. */
function placesOf(drawing: string): [number, number][] {
  return writtenOps(drawing).flatMap(({ numbers, points = numbers.slice(0, 2) }) => {
    const places: [number, number][] = [];
    for (let i = 0; i + 1 < points.length; i += 2) places.push([points[i]!, points[i + 1]!]);
    return places;
  });
}

/** Every place that the drawings of a graph name. */
function drawnPoints(graph: ReadBack): [number, number][] {
  const holders = [graph.graph, ...graph.nodes.map((n) => n.attributes), ...graph.edges.map((e) => e.attributes)];
  return holders.flatMap((attributes) =>
    Object.entries(attributes).flatMap(([key, value]) => (/^_\w*draw_$/.test(key) ? placesOf(value) : [])),
  );
}

const PARTS: readonly { name: string; lines: string[]; texts: string[] }[] = [
  { name: 'a title', lines: ['title The **bold** title'], texts: ['The', 'bold', 'title'] },
  { name: 'a header', lines: ['header Page header'], texts: ['Page header'] },
  { name: 'a footer', lines: ['footer Page footer'], texts: ['Page footer'] },
  { name: 'a caption', lines: ['caption A caption'], texts: ['A caption'] },
  {
    name: 'a legend',
    lines: ['legend', 'First line', 'Second line', 'end legend'],
    texts: ['First line', 'Second line'],
  },
  { name: 'a legend at the top left', lines: ['legend top left', 'Up here', 'end legend'], texts: ['Up here'] },
  { name: 'a legend at the right', lines: ['legend right', 'Over there', 'end legend'], texts: ['Over there'] },
  { name: 'a mainframe', lines: ['mainframe The frame'], texts: ['The frame'] },
];

const ALL_PARTS = [
  'header Page header',
  'footer Page footer',
  'title The title',
  'caption A caption',
  'legend right',
  'A legend',
  'end legend',
  'mainframe The frame',
];

describe('page parts of an xdot graph', () => {
  it.each(PARTS)('$name is drawn on the page where the SVG has it', ({ lines, texts }) => {
    const source = diagram(...lines);
    expect(differences(source)).toEqual([]);

    const graph = read(source);
    const pageTexts = writtenOps(graph.graph['_draw_']!).flatMap(({ op, text }) => (op === 'T' ? [text] : []));
    expect(pageTexts).toEqual(texts);
    // A page part is no node: the graph has the elements of the diagram and nothing else.
    expect(graph.nodes.map((node) => node.name)).toEqual(['A', 'B']);
    expect(graph.edges.map((edge) => [edge.tail, edge.head])).toEqual([['A', 'B']]);
  });

  it('draws all of them together', () => {
    const source = diagram(...ALL_PARTS);
    expect(differences(source)).toEqual([]);
    const pageTexts = writtenOps(read(source).graph['_draw_']!).flatMap(({ op, text }) => (op === 'T' ? [text] : []));
    expect(pageTexts).toEqual(['Page header', 'The title', 'The frame', 'A legend', 'A caption', 'Page footer']);
  });
});

const SPRITE = ['sprite $dot {', '0F0', 'F0F', '0F0', '}'];

const STYLED: readonly { name: string; lines: string[]; options?: RenderOptions }[] = [
  {
    name: 'a title with a box of its own',
    lines: [
      '<style>',
      'title { BackgroundColor yellow; LineColor red; LineThickness 2; RoundCorner 10; Margin 7; Padding 9 }',
      '</style>',
      'title Boxed',
    ],
  },
  {
    name: 'a legend with a gradient',
    lines: ['<style>', 'legend { BackgroundColor red/blue }', '</style>', 'legend', 'Shaded', 'end legend'],
  },
  {
    name: 'a dashed mainframe with a gradient',
    lines: ['<style>', 'mainframe { LineStyle 4-2; BackgroundColor white|green }', '</style>', 'mainframe Dashed'],
  },
  {
    name: 'creole in a title',
    lines: [...SPRITE, 'title <$dot> a [[http://example.com link]] and <back:yellow>marked</back>'],
  },
  { name: 'a table in a legend', lines: ['legend', '|= Key |= Value |', '| a | 1 |', 'end legend'] },
  { name: 'a title of several lines', lines: ['title', 'One', '----', 'Two', 'end title'] },
  { name: 'every part in the dark theme', lines: ALL_PARTS, options: { theme: 'dark' } },
  { name: 'every part in monochrome', lines: ['skinparam monochrome true', ...ALL_PARTS] },
  {
    name: 'the stacked parts in reverse monochrome',
    lines: ['skinparam monochrome reverse', ...ALL_PARTS.filter((line) => !line.startsWith('mainframe'))],
  },
  { name: 'every part of a handwritten diagram', lines: ['!option handwritten true', ...ALL_PARTS] },
  { name: 'a warning banner', lines: ['skinparam ParticipantPadding 10'] },
  { name: 'a warning banner on a handwritten diagram', lines: ['skinparam handwritten true'] },
  { name: 'a warning banner over every part', lines: ['skinparam handwritten true', ...ALL_PARTS] },
  {
    name: 'a border around the page',
    lines: ['skinparam diagramBorderColor red', 'skinparam diagramBorderThickness 3'],
  },
  {
    name: 'a border around the page parts',
    lines: ['skinparam diagramBorderColor red', 'skinparam diagramBorderThickness 3', ...ALL_PARTS],
  },
  { name: 'a margin of the page', lines: ['<style>', 'document { Margin 30 }', '</style>'] },
  { name: 'a margin around the page parts', lines: ['<style>', 'document { Margin 30 }', '</style>', ...ALL_PARTS] },
  { name: 'a background behind the page parts', lines: ['skinparam backgroundColor #EEE', ...ALL_PARTS] },
  {
    // Each walk of the block moves the group (`Cluster.java:342`), and the frame takes its width, its height and its
    // delta from a walk each (`BigFrame.java:80, 88`, `DiagramChromeFactory.java:337`).
    name: 'a mainframe around a group that its port moves',
    lines: [
      'mainframe The frame',
      'component "A component title that is quite long indeed" as Wide {',
      'portout p',
      '}',
      'component Closing',
      'component Idle',
      'Wide --> Closing',
      'p --> Idle',
      'Idle --> Wide',
      'Closing --> Wide',
    ],
  },
];

describe('page parts in every style', () => {
  it.each(STYLED)('$name: the page shows what the SVG shows', ({ lines, options }) => {
    expect(differences(diagram(...lines), options)).toEqual([]);
  });
});

describe('the colour mapper of a diagram and its page parts', () => {
  /** The steps of the page: the page parts and the background. */
  const pageSteps = (source: string): ReturnType<typeof writtenOps> => writtenOps(read(source).graph['_draw_']!);

  /** The colour that is current when the step at `index` is drawn. */
  function colorAt(steps: ReturnType<typeof writtenOps>, index: number, op: 'C' | 'c'): string | undefined {
    return steps
      .slice(0, index)
      .filter((step) => step.op === op)
      .at(-1)?.text;
  }

  // The page parts are drawn through the diagram's mapper, as upstream draws them (`BigFrame.java:96`,
  // `TextBlockExporter.java:176-178`). The jar's SVG of these two sources has `fill="#000"` on the frame and
  // `fill="#B3B3B3"` on the word; our SVG, which maps three colours of each style beforehand, has `#FFF` and `#F00`.
  it('fills a mainframe with the page background as the mapper gives it', () => {
    const steps = pageSteps(diagram('skinparam monochrome reverse', 'mainframe The frame'));
    // The background of the page, then the frame.
    const polygons = steps.flatMap((step, index) => (step.op === 'P' ? [index] : []));
    expect(polygons.map((index) => colorAt(steps, index, 'C'))).toEqual(['#000000', '#000000']);
  });

  it('maps a colour that is stated inside a title', () => {
    const steps = pageSteps(diagram('skinparam monochrome reverse', 'title <color:red>red</color> title'));
    const word = steps.findIndex((step) => step.op === 'T' && step.text === 'red');
    expect(colorAt(steps, word, 'c')).toBe('#b3b3b3');
  });
});

/** Sources whose page is larger than the diagram, or moved inside it. */
const PAGES: readonly { name: string; source: string }[] = [
  { name: 'no page part', source: diagram() },
  { name: 'every page part', source: diagram(...ALL_PARTS) },
  { name: 'a legend at the top left', source: diagram('legend top left', 'Up here', 'end legend') },
  { name: 'a margin of the page', source: diagram('<style>', 'document { Margin 30 }', '</style>') },
  { name: 'a margin and every part', source: diagram('<style>', 'document { Margin 30 }', '</style>', ...ALL_PARTS) },
  { name: 'a warning banner', source: diagram('skinparam ParticipantPadding 10') },
  { name: 'a warning banner and a title', source: diagram('skinparam ParticipantPadding 10', 'title T') },
  { name: 'one element and a title', source: '@startuml\ntitle A long title over one element\ncomponent A\n@enduml' },
  { name: 'one element and a mainframe', source: '@startuml\nmainframe The frame\ncomponent A\n@enduml' },
  {
    name: 'packages and a note',
    source: [
      '@startuml',
      'title T',
      BODY,
      'package P {',
      'component D',
      '}',
      'note right of D : a note',
      'D --> A',
      '@enduml',
    ].join('\n'),
  },
];

describe('the page of an xdot graph', () => {
  it.each(PAGES)('$name: the page is the size of the SVG, and holds everything drawn', ({ source }) => {
    expect(differences(source)).toEqual([]);
    const graph = read(source);
    const [x0, y0, width, height] = bbOf(graph);
    expect([x0, y0]).toEqual([0, 0]);
    // `SvgGraphics#ensureVisible` rounds the page up to whole pixels (`document-margin.ts#applyDocumentMargin`).
    expect([Math.floor(width! + 1), Math.floor(height! + 1)]).toEqual(svgSize(source));

    const points = drawnPoints(graph);
    expect(points.length).toBeGreaterThan(8);
    for (const [x, y] of points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(width!);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(height!);
    }
  });

  /** The box that a node states, and the box of what its `_draw_` draws, both with y up. */
  function boxes(node: ReadBack['nodes'][number]): { stated: number[]; drawn: number[] } {
    const [cx, cy] = node.attributes['pos']!.split(',').map(Number);
    const [w, h] = [Number(node.attributes['width']) * 72, Number(node.attributes['height']) * 72];
    const points = placesOf(node.attributes['_draw_']!);
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    return {
      stated: [cx! - w / 2, cy! - h / 2, cx! + w / 2, cy! + h / 2],
      drawn: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    };
  }

  it('moves a package with what it holds', () => {
    const graph = read(PAGES.at(-1)!.source);
    const cluster = graph.subgraphs.find((subgraph) => subgraph.name === 'cluster_P')!;
    const [x0, y0, x1, y1] = cluster.attributes['bb']!.split(',').map(Number);
    const inside = graph.nodes.find((node) => node.name === 'P.D')!;
    const { stated } = boxes(inside);
    expect(stated[0]).toBeGreaterThan(x0!);
    expect(stated[1]).toBeGreaterThan(y0!);
    expect(stated[2]).toBeLessThan(x1!);
    expect(stated[3]).toBeLessThan(y1!);
    // The frame of the package is drawn where its box is.
    const frame = placesOf(cluster.attributes['_draw_']!);
    expect(Math.min(...frame.map(([x]) => x))).toBeCloseTo(x0!, 2);
    expect(Math.max(...frame.map(([, y]) => y))).toBeCloseTo(y1!, 2);
  });

  it.each(PAGES)('$name: each node is where its shapes are drawn', ({ source }) => {
    const nodes = read(source).nodes.filter((node) => node.attributes['type'] === 'component');
    expect(nodes.length).toBeGreaterThan(0);
    for (const node of nodes) {
      const { stated, drawn } = boxes(node);
      // A component is a rectangle as large as its box.
      stated.forEach((value, index) => expect(drawn[index]).toBeCloseTo(value, 2));
    }
  });

  it('is the same whatever `scale` says: a viewer zooms', () => {
    const scaled = (scale: string): string => ['@startuml', ...ALL_PARTS, BODY, scale, '@enduml'].join('\n');
    const plain = graphOf(renderXdotSync(scaled("' no scale")));
    for (const scale of ['scale 2', 'scale 300 width', 'scale 0.5', 'scale max 50 height']) {
      expect(renderSync(scaled(scale))).not.toBe(renderSync(scaled("' no scale")));
      expect(graphOf(renderXdotSync(scaled(scale)))).toEqual(plain);
    }
    expect(graphOf(renderXdotSync(scaled('skinparam dpi 200')))).toEqual(plain);
  });
});

describe('notes in an xdot graph', () => {
  const NOTES = [
    '@startuml',
    'component A',
    'component B',
    'component C',
    'A --> B : uses',
    'note on link',
    '  on the link',
    'end note',
    'note right of A : beside A',
    'note "floating **bold**\\nsecond line" as N',
    'note "shared" as S',
    'S .. B',
    'S .. C',
    'note "alone" as L',
    '@enduml',
  ].join('\n');

  it('writes a note as a node with its text as the label', () => {
    const graph = read(NOTES);
    const notes = graph.nodes.filter((node) => node.attributes['type'] === 'note');
    expect(notes.map((node) => [node.name, node.attributes['label']])).toEqual([
      ['GMN5', 'beside A'],
      ['N', 'floating bold\\nsecond line'],
      ['S', 'shared'],
      ['L', 'alone'],
    ]);
    for (const note of notes) expect(note.attributes['_draw_']).toMatch(/^S /);
  });

  it('writes the connector of a note as an edge', () => {
    const graph = read(NOTES);
    expect(graph.edges.map((edge) => [edge.tail, edge.head, edge.attributes['type']])).toEqual([
      ['A', 'B', 'dependency'],
      ['A', 'GMN5', 'association'],
      ['S', 'B', 'association'],
      ['S', 'C', 'association'],
    ]);
    for (const edge of graph.edges) expect(edge.attributes['_draw_']).toMatch(/ B \d+ /);
  });

  // `EntityImageNote#drawOpale` (`EntityImageNote.java:237-265`): a note with one link, solved as one curve.
  it('writes the connector that a note draws as part of its own outline as an edge with a route and no drawing', () => {
    const result = graphOf(renderXdotSync('@startuml\ncomponent A\nnote right of A : beside A\n@enduml'));
    expect(result).toMatchObject({ nodes: 2, edges: 1 });
    const [edge] = readBack(result.xdot).edges;
    expect([edge!.tail, edge!.head]).toEqual(['A', 'GMN2']);
    expect(edge!.attributes).toMatchObject({ type: 'association', dir: 'none', line: '3' });
    expect(Object.keys(edge!.attributes).filter((key) => /^_\w+_$/.test(key))).toEqual([]);
    expect(edge!.attributes['pos']!.split(' ')).toHaveLength(4);
  });

  const FOLDED_PAGES = [
    { name: 'a page without parts', parts: [] },
    { name: 'a page with parts', parts: ['title A long title that is wider', 'legend top left', 'L', 'end legend'] },
    { name: 'a page with a margin', parts: ['<style>', 'document { Margin 30 }', '</style>'] },
  ];

  it.each(FOLDED_PAGES)('on $name, that route starts at the element and ends at the note', ({ parts }) => {
    const graph = read(['@startuml', ...parts, 'component A', 'note right of A : beside A', '@enduml'].join('\n'));
    const [a, note] = graph.nodes;
    const route = graph.edges[0]!.attributes['pos']!.split(' ').map((point) => point.split(',').map(Number));
    expect(route).toHaveLength(4);
    const right = (node: ReadBack['nodes'][number]): number =>
      Number(node.attributes['pos']!.split(',')[0]) + Number(node.attributes['width']) * 36;
    const left = (node: ReadBack['nodes'][number]): number =>
      Number(node.attributes['pos']!.split(',')[0]) - Number(node.attributes['width']) * 36;
    // From the right side of A to the left side of the note, within the layout's gap at each end.
    expect(route[0]![0]! - right(a!)).toBeGreaterThanOrEqual(0);
    expect(route[0]![0]! - right(a!)).toBeLessThan(2);
    expect(left(note!) - route[3]![0]!).toBeGreaterThanOrEqual(0);
    expect(left(note!) - route[3]![0]!).toBeLessThan(2);
    // The tip of the note's outline is the start of the route.
    const tip = placesOf(note!.attributes['_draw_']!).map(([x]) => x);
    expect(tip).toContain(route[0]![0]);
  });

  it('gives a note on a link no node and no edge of its own: it is drawn with the link', () => {
    const graph = read(NOTES);
    expect(graph.nodes.map((node) => node.name)).toEqual(['A', 'B', 'C', 'GMN5', 'N', 'S', 'L']);
    const link = graph.edges[0]!.attributes;
    const texts = Object.entries(link)
      .filter(([key]) => /^_\w+_$/.test(key))
      .flatMap(([, value]) => writtenOps(value))
      .flatMap(({ op, text }) => (op === 'T' ? [text] : []));
    expect(texts).toEqual(['uses', 'on the link']);
  });

  it('moves notes and connectors with the page parts', () => {
    expect(differences(NOTES.replace('@startuml', '@startuml\ntitle T\nlegend left\nL\nend legend'))).toEqual([]);
  });
});
