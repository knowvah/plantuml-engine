/**
 * The xdot backend on real description diagrams (#419): for each fixture, the recorded drawing replayed into
 * the SVG backend gives the direct SVG, and the xdot steps show what that SVG shows.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi, type MockInstance } from 'vitest';
import {
  captureDescription,
  directSvg,
  recordPicture,
  replayedSvg,
  replayedXdot,
} from '../../../../../helpers/description-picture.js';
import {
  markDifferences,
  svgMarks,
  svgPageBackground,
  type Mark,
  xdotMarks,
} from '../../../../../helpers/xdot-marks.js';
import type { UGraphicXdot } from '../../../../../../src/core/klimt/drawing/xdot/u-graphic-xdot.js';
import type { XdotLayer } from '../../../../../../src/core/klimt/drawing/xdot/xdot-graphics.js';
import { renderSync, renderXdotSync } from '../../../../../../src/index.js';
import { writtenOps } from '../../../../../helpers/xdot-export.js';
import { positionedNodes, readBack } from '../../../../../helpers/xdot-graph.js';

const FIXTURES = join(process.cwd(), 'tests', 'fixtures');

/** Folders of description fixtures; every `.puml` in them is compared unless it is listed in `NOT_COMPARED`. */
const FOLDERS = [
  'component-node-label',
  'description-edge-label',
  'description-label-members',
  'description-packagestyle',
  'description-style',
  'description-svek-driver',
  'description-url',
  'usecase-title-style',
] as const;

/**
 * Why a fixture of the folders is not a description picture here. The render of this test is the plain
 * synchronous one: it runs no ELK layout and loads no standard library, so a source that needs either
 * comes out as an error page.
 */
const REASONS = {
  errorPage: { what: 'an error page: the source needs ELK or the standard library', inSvg: '[From string (line ' },
  welcome: {
    what: 'the welcome page: nothing is left when its includes are not loaded',
    inSvg: 'Welcome to PlantUML!',
  },
  classDiagram: { what: 'a class diagram', inSvg: 'data-diagram-type="CLASS"' },
} as const;

/** Fixtures of the folders that are not compared, each with the reason. */
const NOT_COMPARED: Readonly<Record<string, keyof typeof REASONS>> = {
  'component-node-label/elk.puml': 'errorPage',
  'description-label-members/azure_iot.puml': 'errorPage',
  'description-label-members/k8s_example.puml': 'errorPage',
  'description-style/Archimate-Elements.puml': 'welcome',
  'description-style/archimate_deployment.puml': 'errorPage',
  'description-style/azure_simple.puml': 'errorPage',
  'description-style/probe_json_stereotype_font.puml': 'classDiagram',
  'description-style/probe_link_cardinality_fontsize_elk.puml': 'errorPage',
  'description-style/probe_link_headcolor_elk.puml': 'errorPage',
  'description-style/probe_link_maximum_width_after_elk.puml': 'errorPage',
  'description-style/probe_link_maximum_width_elk.puml': 'errorPage',
  'description-style/probe_link_stereo_style_elk.puml': 'errorPage',
  'description-style/probe_map_stereotype_font.puml': 'classDiagram',
  'description-style/stdlib2_Archimate-Elements.puml': 'welcome',
  'description-style/stdlib2_archimate_deployment.puml': 'errorPage',
  'description-style/stdlib2_azure_simple.puml': 'errorPage',
  'description-svek-driver/dsd-elk-empty-package.puml': 'errorPage',
  'usecase-title-style/skin-title-allowmixing.puml': 'classDiagram',
};

/** The one fixture that draws an image (#425). */
const DRAWS_AN_IMAGE = 'description-svek-driver/dsd-embedded-class.puml';

/** The description fixtures of a folder that is mostly other diagrams: text with and without a stated length. */
const LENGTH_ADJUST = ['default', 'glyphs', 'none', 'onechar'].flatMap((name) => [
  `lengthadjust/component-${name}.puml`,
  `lengthadjust/usecase-${name}.puml`,
]);

const ALL = [
  ...FOLDERS.flatMap((folder) =>
    readdirSync(join(FIXTURES, folder))
      .filter((file) => file.endsWith('.puml'))
      .map((file) => `${folder}/${file}`),
  ),
  ...LENGTH_ADJUST,
];
const COMPARED = ALL.filter((name) => !(name in NOT_COMPARED));

const sourceOf = (name: string): string => readFileSync(join(FIXTURES, name), 'utf8');

/**
 * Five `description-packagestyle` fixtures draw a package whose decoration fails, in every backend: `Cluster#drawU`
 * reports it on the console and goes on. That report is expected here and kept off the test output; any other is not.
 */
const KNOWN_REPORT = 'Cluster.drawU: decoration failed';
let reports: MockInstance<typeof console.error>;
beforeAll(() => {
  reports = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterAll(() => {
  const others = reports.mock.calls.filter(([first]) => first !== KNOWN_REPORT);
  reports.mockRestore();
  expect(others).toEqual([]);
});

describe('description fixtures drawn as xdot', () => {
  it('compares 93 fixtures, and every fixture left out is one the test names', () => {
    expect(COMPARED).toHaveLength(93);
    expect(Object.keys(NOT_COMPARED).filter((name) => !ALL.includes(name))).toEqual([]);
  });

  it.each(Object.entries(NOT_COMPARED))('%s is left out because it is %s', (name, reason) => {
    expect(() => captureDescription(sourceOf(name))).toThrow('the description plugin did not render this source');
    expect(renderSync(sourceOf(name))).toContain(REASONS[reason].inSvg);
  });

  it.each(COMPARED)(
    '%s: the recorded drawing replays to the same SVG, and the xdot shows what the SVG shows',
    (name) => {
      const captured = captureDescription(sourceOf(name));
      const list = recordPicture(captured);
      const svg = directSvg(captured);
      expect(replayedSvg(captured, list)).toBe(svg);

      const xdot = replayedXdot(captured, list);
      const marks = svgMarks(svg);
      expect(marks.length).toBeGreaterThan(0);
      expect(markDifferences(marks, xdotMarks(xdot.getLayers(), xdot.getImages()))).toEqual([]);
    },
  );

  it.each(COMPARED)('%s: every node of the written graph has a position, so a viewer needs no layout', (name) => {
    const result = renderXdotSync(sourceOf(name));
    if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
    const { nodes, positioned } = positionedNodes(result.xdot);
    expect(nodes).toBeGreaterThanOrEqual(result.nodes);
    expect(nodes).toBeGreaterThan(0);
    expect(positioned).toBe(nodes);
  });

  it('draws the image of a diagram that has one where the SVG has it, with the data the SVG holds', () => {
    const captured = captureDescription(sourceOf(DRAWS_AN_IMAGE));
    const xdot = replayedXdot(captured, recordPicture(captured));
    const images = svgMarks(directSvg(captured)).filter((mark) => mark.kind === 'image');
    expect(images).toHaveLength(1);
    expect(xdotMarks(xdot.getLayers(), xdot.getImages()).filter((mark) => mark.kind === 'image')).toEqual(images);
    expect([...xdot.getImages().keys()]).toEqual(['_image_0_']);
  });
});

/**
 * Sources written for what no fixture of the folders draws. The reference is our own SVG, so they need no
 * oracle from the jar.
 */
interface Authored {
  readonly name: string;
  readonly source: string;
  /** What the SVG must hold for the case to test what its name says. */
  readonly inSvg: readonly string[];
  readonly losses: readonly string[];
  /** The page background of the SVG; no drawing call makes it, so it is no mark. */
  readonly background?: string;
}

const AUTHORED: readonly Authored[] = [
  {
    name: 'every leaf symbol',
    source: `@startuml
actor U
usecase UC
interface I
database D
cloud C
queue Q
storage S
stack K
person P
hexagon H
boundary B
control Ct
entity E
collections Co
file F
folder Fo
frame Fr
node N
artifact A
agent Ag
card Ca
label L
U --> UC
I - D
C ..> Q
S ==> K
@enduml`,
    inSvg: ['<ellipse', '<path', '<polygon', '<line', ' A'],
    losses: ['dash-pattern 7,7'],
  },
  {
    name: 'gradients in the four directions, and link styles',
    source: `@startuml
component A #red/blue
component B #red|blue
component C #red-blue
component D #red\\blue
A --> B
C -[#green,dashed,thickness=3]-> D
A -[dotted]-> D
@enduml`,
    inSvg: ['<linearGradient', 'stroke-width:3;stroke-dasharray:7,7;'],
    // A slanted gradient on a box that is not square, whatever the size of the box.
    losses: ['dash-pattern 1,3', 'dash-pattern 7,7', 'gradient-angle'],
  },
  {
    name: 'colours with an alpha, as a fill and as a line',
    source: `@startuml
rectangle R #FF000088
rectangle T #transparent
component V #00FF0080;line:0000FF80;line.dashed
R --> T
@enduml`,
    inSvg: ['fill-opacity="0.533"', 'stroke:#0000FF80;', 'fill="none"'],
    losses: ['dash-pattern 7,7'],
  },
  {
    name: 'a handwritten diagram',
    source: `@startuml
skinparam handwritten true
actor U
component C
database D
U --> C
C --> D
note right of C : a note
@enduml`,
    inSvg: ['<path'],
    losses: [],
  },
  {
    name: 'notes with styled text',
    source: `@startuml
left to right direction
package P {
  [A]
  node N {
    [B]
  }
}
note top of A : <b>bold</b> <i>italic</i> <u>under</u> <s>strike</s> <color:red>red</color>
note bottom of B
  <back:yellow>marked</back> <w>wavy</w> <font:monospaced>mono space</font>
  <u:blue>blue line</u>
end note
A --> B : label
A -up-> N : <<use>>
@enduml`,
    inSvg: [
      'font-weight="700"',
      'font-style="italic"',
      'text-decoration="underline"',
      'text-decoration="line-through"',
      'font-family="monospace"',
      'filter="url(#',
    ],
    losses: ['dash-pattern 7,7', 'text-background yellow', 'wavy-underline wavy underline'],
  },
  {
    name: 'a page with a background and a thick border',
    source: `@startuml
skinparam diagramBorderColor blue
skinparam diagramBorderThickness 5
skinparam backgroundColor #EEE
component A
component B
A --> B
@enduml`,
    inSvg: ['fill="#EEE" style="stroke:none;"', 'stroke:#00F;stroke-width:5;'],
    losses: [],
    background: '#eeeeee',
  },
  {
    name: 'lines whose colour is a gradient',
    source: `@startuml
<style>
arrow { LineColor #0A0-#00A }
component { LineColor #0A0-#00A }
</style>
component A
component B
A --> B : l
@enduml`,
    inSvg: ['style="stroke:url(#'],
    losses: ['stroke-gradient #00AA00'],
  },
  {
    name: 'shadows and round corners',
    source: `@startuml
skinparam shadowing true
skinparam roundcorner 20
skinparam componentStyle uml1
[A] --> (B)
() I - [A]
@enduml`,
    inSvg: ['filter="url(#', 'rx="10"'],
    losses: ['shadow 3', 'shadow 4'],
  },
];

/** The losses of a drawing, each once: its kind and what was lost. The box of a slanted gradient is left out. */
function lossesOf(xdot: UGraphicXdot): string[] {
  const named = xdot
    .getLosses()
    .map((loss) => (loss.kind === 'gradient-angle' ? loss.kind : `${loss.kind} ${loss.detail}`));
  return [...new Set(named)].sort();
}

describe('authored description diagrams drawn as xdot', () => {
  it.each(AUTHORED)('$name', ({ source, inSvg, losses, background }) => {
    const captured = captureDescription(source);
    const list = recordPicture(captured);
    const svg = directSvg(captured);
    for (const part of inSvg) expect(svg).toContain(part);
    expect(replayedSvg(captured, list)).toBe(svg);

    const xdot = replayedXdot(captured, list);
    expect(markDifferences(svgMarks(svg), xdotMarks(xdot.getLayers()))).toEqual([]);
    expect(lossesOf(xdot)).toEqual(losses);
    expect(svgPageBackground(svg)).toEqual(background);
  });
});

describe('description fixtures through renderXdotSync', () => {
  /** The steps of every drawing of a written graph, by letter, and its texts. */
  function written(xdot: string): { shapes: Record<string, number>; texts: string[] } {
    const graph = readBack(xdot);
    const holders = [
      graph.graph,
      ...graph.subgraphs.map((subgraph) => subgraph.attributes),
      ...graph.nodes.map((node) => node.attributes),
      ...graph.edges.map((edge) => edge.attributes),
    ];
    const drawings = holders.flatMap((attributes) =>
      Object.entries(attributes).filter(([key]) => /^_\w*draw_$/.test(key)),
    );
    const ops = drawings.flatMap(([, value]) => writtenOps(value));
    const shapes: Record<string, number> = {};
    for (const { op } of ops) if (/[EePpLBb]/.test(op)) shapes[op.toUpperCase()] = (shapes[op.toUpperCase()] ?? 0) + 1;
    return { shapes, texts: ops.filter(({ op }) => op === 'T').map(({ text }) => text!) };
  }

  const LETTER = { ellipse: 'E', polygon: 'P', polyline: 'L', bezier: 'B' } as const;

  it.each(COMPARED)('%s: the text holds every shape and every text of the SVG', (name) => {
    const source = sourceOf(name);
    const result = renderXdotSync(source);
    if (result.kind !== 'graph') throw new Error(`no graph: ${JSON.stringify(result)}`);
    const captured = captureDescription(source);
    const svg = svgMarks(directSvg(captured));
    const layers = replayedXdot(captured, recordPicture(captured)).getLayers();

    const { shapes, texts } = written(result.xdot);
    const expected: Record<string, number> = {};
    for (const step of layers.flatMap((layer) => layer.steps)) {
      if (step.op !== 'text' && step.op !== 'image') expected[LETTER[step.op]] = (expected[LETTER[step.op]] ?? 0) + 1;
    }
    // The page background is no drawing call: the export draws it, where the SVG states one.
    if (/^S [^P]*P 4 0 /.test(readBack(result.xdot).graph['_draw_'] ?? '')) expected['P'] = (expected['P'] ?? 0) + 1;
    expect(shapes).toEqual(expected);
    const inSvg = svg.flatMap((mark) => (mark.kind === 'text' ? [mark.text] : []));
    expect([...texts].sort()).toEqual([...inSvg].sort());

    const graph = readBack(result.xdot);
    // An anchor is a node of the text and no element of the diagram.
    const elements = graph.nodes.filter((node) => node.attributes['style'] !== 'invis');
    expect([elements.length, graph.edges.length]).toEqual([result.nodes, result.edges]);
  });
});

describe('what the fixtures cover', () => {
  let drawn: { name: string; xdot: UGraphicXdot }[] = [];
  let layers: XdotLayer[] = [];
  beforeAll(() => {
    drawn = COMPARED.map((name) => {
      const captured = captureDescription(sourceOf(name));
      return { name, xdot: replayedXdot(captured, recordPicture(captured)) };
    });
    layers = drawn.flatMap(({ xdot }) => [...xdot.getLayers()]);
  });

  it('every kind of step', () => {
    const ops = new Set(layers.flatMap((layer) => layer.steps.map((step) => step.op)));
    expect([...ops].sort()).toEqual(['bezier', 'ellipse', 'image', 'polygon', 'polyline', 'text']);
  });

  it('entities, clusters, links and shapes on the page', () => {
    const owners = new Set(layers.map((layer) => layer.group?.get('CLASS') ?? '(page)'));
    expect([...owners].sort()).toEqual(['(page)', 'cluster', 'entity', 'link']);
  });

  it('the losses a description diagram has: dash patterns and shadows', () => {
    const kinds = new Set(drawn.flatMap(({ xdot }) => lossesOf(xdot)));
    expect([...kinds].sort()).toEqual(['dash-pattern 1,3', 'dash-pattern 7,7', 'shadow 3']);
  });
});

describe('the comparison itself', () => {
  const captured = captureDescription(sourceOf('description-packagestyle/database.puml'));
  const svg = svgMarks(directSvg(captured));
  const xdot = xdotMarks(replayedXdot(captured, recordPicture(captured)).getLayers());

  /** `marks` with the first mark of a kind changed. */
  function changed<K extends Mark['kind']>(
    marks: readonly Mark[],
    kind: K,
    change: (mark: Extract<Mark, { kind: K }>) => Mark,
  ): Mark[] {
    const index = marks.findIndex((mark) => mark.kind === kind);
    return marks.map((mark, i) => (i === index ? change(mark as Extract<Mark, { kind: K }>) : mark));
  }

  it('reads fills, strokes and text from both sides', () => {
    expect(markDifferences(svg, xdot)).toEqual([]);
    expect(new Set(svg.map((mark) => mark.kind))).toEqual(new Set(['fill', 'stroke', 'text']));
    expect(svg.filter((mark) => mark.kind === 'text').map((mark) => (mark.kind === 'text' ? mark.text : ''))).toEqual([
      'Pk',
      'A',
      'B',
    ]);
  });

  it('reports a step that is missing', () => {
    const differences = markDifferences(svg, xdot.slice(0, -1));
    expect(differences[0]).toBe(`the SVG has ${svg.length} marks and the xdot has ${svg.length - 1}`);
  });

  it.each([
    ['another colour', (marks: Mark[]) => changed(marks, 'fill', (mark) => ({ ...mark, paint: '#f1f1f2' }))],
    [
      'another owner',
      (marks: Mark[]) => changed(marks, 'fill', (mark) => ({ ...mark, owner: 'class=entity id=other' })),
    ],
    [
      'a shape moved by a twentieth of a unit',
      (marks: Mark[]) =>
        changed(marks, 'fill', (mark) => ({
          ...mark,
          box: [mark.box[0] + 0.05, mark.box[1], mark.box[2] + 0.05, mark.box[3]],
        })),
    ],
    [
      'a shape of another size in the same box',
      (marks: Mark[]) => changed(marks, 'fill', (mark) => ({ ...mark, size: mark.size * 1.01 })),
    ],
    [
      'another line width',
      (marks: Mark[]) => changed(marks, 'stroke', (mark) => ({ ...mark, width: mark.width + 0.5 })),
    ],
    ['a dashed line', (marks: Mark[]) => changed(marks, 'stroke', (mark) => ({ ...mark, dashed: true }))],
    ['another text', (marks: Mark[]) => changed(marks, 'text', (mark) => ({ ...mark, text: 'pk' }))],
    ['text on another baseline', (marks: Mark[]) => changed(marks, 'text', (mark) => ({ ...mark, y: mark.y + 0.05 }))],
    ['text that is not bold', (marks: Mark[]) => changed(marks, 'text', (mark) => ({ ...mark, flags: 0 }))],
    [
      'text of another measured width',
      (marks: Mark[]) => changed(marks, 'text', (mark) => ({ ...mark, width: (mark.width ?? 0) + 1 })),
    ],
  ])('reports %s', (_name, change) => {
    const differences = markDifferences(svg, change([...xdot]));
    expect(differences).toHaveLength(1);
    expect(differences[0]).toMatch(/^mark \d+: SVG /);
  });
});
