/**
 * The lines of a class page, drawn by core `drawEdges` into the class document (csd T13, D3): their decor, their
 * group and their place on each page. The jar's own drawings of the same shapes, and of lines at a scale, are the
 * authored rows of `tests/fixtures/class-svek/` (`scale-labelled-link`, `inheritance-scaled`).
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { layoutClass, type ClassGeometry } from '../../../src/diagrams/class/layout.js';
import { renderClass } from '../../../src/diagrams/class/renderer.js';
import { assembleSvg, renderPagesSync, renderSync } from '../../../src/index.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import { leafId } from '../../helpers/class-view.js';

const options = { measurer: new DeterministicMeasurer() };

function layoutOf(...lines: string[]): ClassGeometry {
  return layoutClass(parseClassLines(...lines), defaultTheme, options.measurer);
}

function svgOf(...lines: string[]): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), options);
}

/** The body of each link group, in draw order. */
function linkBodies(svg: string): string[] {
  return [...svg.matchAll(/<g class="link"[^>]*>(.*?)<\/g>/gs)].map((m) => m[1]!);
}

/** The shapes of one link group, by element name. */
function shapes(body: string): string[] {
  return [...body.matchAll(/<(path|polygon|rect|ellipse|line|text)\b/g)].map((m) => m[1]!);
}

describe('the decor of a class line', () => {
  it.each([
    ['A -- B', ['path']],
    ['A --> B', ['path', 'polygon']],
    ['A --|> B', ['path', 'polygon']],
    ['A *-- B', ['path', 'polygon']],
    ['A o-- B', ['path', 'polygon']],
    ['A #-- B', ['path', 'rect']],
    ['A --+ B', ['path', 'ellipse', 'line', 'line']],
    ['A --( B', ['path', 'path']],
    ['A }-- B', ['path', 'line', 'line', 'line']],
    ['A x--x B', ['path', 'path', 'path']],
    ['A -(0- B', ['path', 'path', 'ellipse']],
  ])('%s', (link, expected) => {
    const [body] = linkBodies(svgOf('class A', 'class B', link));
    expect(shapes(body!)).toEqual(expected);
  });

  it('never refers to a marker, and dashes a dotted link 7,7', () => {
    const svg = svgOf('class A', 'class B', 'A ..> B');
    expect(svg).not.toContain('marker-');
    expect(linkBodies(svg)[0]).toContain('stroke-width:1;stroke-dasharray:7,7;');
  });

  it('writes the arrow font colour on the label and on its arrow', () => {
    const [body] = linkBodies(svgOf('skinparam arrowFontColor blue', 'class A', 'class B', 'A "1" --> B : go >'));
    expect([...body!.matchAll(/<text [^>]*fill="([^"]*)"[^>]*>([^<]*)</g)].map((m) => [m[2], m[1]])).toEqual([
      ['go', '#00F'],
      ['1', '#00F'],
    ]);
    expect(body!.match(/<polygon [^>]*fill="#00F"/g)).toHaveLength(1);
  });
});

describe('the text and the stroke of a class line', () => {
  /** `x` and right edge of each label line. */
  const label = (text: string): readonly (readonly [text: string, x: number, right: number, y: number])[] => {
    const [body] = linkBodies(svgOf('class A', 'class B', `A -- B : ${text}`));
    return [...body!.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*textLength="([\d.]+)"[^>]*>([^<]*)</g)].map((m) => [
      m[4]!,
      Number(m[1]),
      Number(m[1]) + Number(m[3]),
      Number(m[2]),
    ]);
  };

  it('stacks the lines of a label 13 apart, centred for \\n (sicile-99-pefa679)', () => {
    const lines = label('this is\\non several\\nlines');
    expect(lines.map(([text]) => text)).toEqual(['this is', 'on several', 'lines']);
    expect(lines.map(([, , , y]) => Number((y - lines[0]![3]).toFixed(2)))).toEqual([0, 13, 26]);
    for (const [, x, right] of lines) expect(x + right).toBeCloseTo(lines[0]![1] + lines[0]![2], 1);
  });

  it('aligns them left for \\l and right for \\r', () => {
    const left = label('this is\\lon several\\llines');
    const right = label('this is\\ron several\\rlines');
    for (const [, x] of left) expect(x).toBeCloseTo(left[0]![1], 2);
    for (const [, , end] of right) expect(end).toBeCloseTo(right[0]![2], 2);
    expect(left).toHaveLength(3);
  });

  it.each([
    ['1 by default (SvekEdge.java:895-901)', [], 'A --> B', '1'],
    ['skinparam arrowThickness', ['skinparam arrowThickness 0.4'], 'A --> B', '0.4'],
    ['its own bracket over the skinparam', ['skinparam arrowThickness 0.4'], 'A -[thickness=5]-> B', '5'],
  ])('is %s wide', (_title, skin, link, width) => {
    const [body] = linkBodies(svgOf(...skin, 'class A', 'class B', link));
    expect(/<path [^>]*stroke-width:([\d.]+);/.exec(body!)![1]).toBe(width);
  });
});

describe('the group of a class line', () => {
  it('wraps the whole link in one <a> when it has a url', () => {
    const [body] = linkBodies(svgOf('class A', 'class B', 'A --> B [[http://x.org]] : foo'));
    expect(body).toMatch(/^<a [^>]*href="http:\/\/x\.org"[^>]*><path .*<\/text><\/a>$/s);
  });

  it('a link to a hidden class writes its comment and nothing else', () => {
    const svg = svgOf('class A', 'class B', 'class C', 'A --> B', 'A --> C', 'hide B');
    expect(svg).toContain('<!--link A to B--><!--link A to C--><g class="link"');
    expect(linkBodies(svg)).toHaveLength(1);
  });

  it('a note link that is not opale is a dashed link of its own, after the leaves', () => {
    const svg = svgOf('skinparam style strictuml', 'class dummy', 'note top of dummy : bar');
    const [body] = linkBodies(svg);
    expect(shapes(body!)).toEqual(['path']);
    expect(body).toContain('stroke-dasharray:7,7;');
    expect(svg).toContain('<!--link GMN2 to dummy--><g class="link" data-entity-1="ent0003" data-entity-2="ent0001"');
    expect(svg.indexOf('class="link"')).toBeGreaterThan(svg.lastIndexOf('class="entity"'));
  });

  it('an opale note link writes no group', () => {
    const svg = svgOf('class dummy', 'note top of dummy : bar');
    expect(linkBodies(svg)).toEqual([]);
  });
});

describe('one pass, drawn again', () => {
  /** Wider than the room graphviz leaves between two line ends of one class, so the boxes overlap and are moved. */
  const WIDE = 'a qualifier key of many characters';
  const KALS = ['class A', `A [${WIDE}] --> B`, `A [${WIDE}] --> C`, `A [${WIDE}] --> D`];
  const CONSTRAINT = ['class A', 'class B', 'class C', 'A --> B', 'A --> C', 'constraint on links : {xor}'];
  /** A class with a neighbourhood (`Neighborhood`), whose stubs end where its moved lines start. */
  const PROTECTED = [
    'skinparam groupInheritance 2',
    'class A',
    'A <|-- B',
    'A <|-- C',
    ...[0, 1, 2, 3, 4].map((i) => `A [qualifierqualifierqualifier${i}] -- D`),
  ];

  // Without `pass.restore()` the constraint fails here. The walk of the first render leaves the boxes apart, so theirs
  // shows only in a pass drawn before it (`svek-draw-state.test.ts`).
  it.each([
    ['overlapping qualifier boxes', KALS, `>${WIDE}<`],
    ['a constraint on two links', CONSTRAINT, '>{xor}<'],
    ['overlapping qualifier boxes on a class with grouped inheritance', PROTECTED, '>qualifierqualifierqualifier4<'],
  ])('a geometry with %s renders the same twice', (_title, lines, drawn) => {
    const geo = layoutOf(...lines);
    const first = assembleSvg(renderClass(geo, defaultTheme));
    expect(first).toContain(drawn);
    expect(assembleSvg(renderClass(geo, defaultTheme))).toBe(first);
  });

  it('a source renders the same twice', () => {
    expect(svgOf(...KALS)).toBe(svgOf(...KALS));
  });
});

describe('the lines of a second page', () => {
  const PAGE_1 = ['class A', 'class B', 'class LongerThanTheOthers', 'A --> B : first'];
  const PAGE_2 = ['class C', 'class D', 'C "1" *-- D : second', 'note right of C : beside'];
  /** The source lines differ between a page and the page alone. */
  const unlined = (svg: string): string => svg.replace(/ (data-source-line|codeLine)="\d*"/g, '');

  it('are drawn as on the page alone', () => {
    const pages = renderPagesSync(['@startuml', ...PAGE_1, 'newpage', ...PAGE_2, '@enduml'].join('\n'), options);
    expect(pages).toHaveLength(2);
    expect(unlined(pages[1]!)).toBe(unlined(svgOf(...PAGE_2)));
  });

  it('lie below the first page in the stacked geometry, as its leaves do', () => {
    const stacked = layoutOf(...PAGE_1, 'newpage', ...PAGE_2);
    const alone = layoutOf(...PAGE_2);
    const y = stacked.pageBoundaries![1]!.y;
    expect(y).toBeGreaterThan(0);
    expect(stacked.passes!.map((pass) => pass!.pageY)).toEqual([0, y]);
    const second = stacked.leaves.filter((leaf) => leaf.page === 1);
    expect(second.map((leaf) => [leafId(leaf), leaf.x, leaf.y])).toEqual(
      alone.leaves.map((leaf) => [leafId(leaf), leaf.x, leaf.y + y]),
    );
  });
});

describe('a class that embeds a class diagram', () => {
  it('draws both lines, each from its own pass', () => {
    const inner = ['{{', 'class Inner1', 'class Inner2', 'Inner1 --> Inner2 : in', '}}'];
    const svg = svgOf('class A {', ...inner, '}', 'class B', 'A --> B : out');
    const embedded = /xlink:href="data:image\/svg\+xml;base64,([^"]*)"/.exec(svg)![1]!;
    expect(linkBodies(svg).map((body) => />([^<]+)<\/text>/.exec(body)![1])).toEqual(['out']);
    const nested = Buffer.from(embedded, 'base64').toString('utf8');
    expect(linkBodies(nested).map((body) => />([^<]+)<\/text>/.exec(body)![1])).toEqual(['in']);
  });
});
