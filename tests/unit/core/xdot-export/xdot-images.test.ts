/**
 * Sprites and images (#425; ADR-004, decision 4): an `I` step names an image, and the graph holds its data
 * once as `_image_<n>_`. Read back from the text that `renderXdotSync` writes, beside the SVG of the same source.
 */
import { describe, expect, it } from 'vitest';
import { renderSync, renderXdotSync } from '../../../../src/index.js';
import { decodePng } from '../../../helpers/png-decode.js';
import { PNG_DATA_URI, SVG_DATA_URI } from '../../../helpers/sample-images.js';
import { writtenOps, type WrittenOp } from '../../../helpers/xdot-export.js';
import { readBack, type ReadBack } from '../../../helpers/xdot-graph.js';

const MONO = [
  'sprite $mono [8x8/16] {',
  ...Array.from({ length: 8 }, (_, row) => (row % 2 ? 'F0F0F0F0' : '0F0F0F0F')),
  '}',
];

function source(...body: string[]): string {
  return ['@startuml', ...body, '@enduml'].join('\n');
}

function xdotOf(text: string): string {
  const result = renderXdotSync(text);
  if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
  return result.xdot;
}

/** The images of a graph: its `_image_<n>_` attributes, by name. */
function imagesOf(graph: ReadBack): Record<string, string> {
  return Object.fromEntries(Object.entries(graph.graph).filter(([name]) => /^_image_\d+_$/.test(name)));
}

/** Every drawing of the text, with the element it belongs to. */
function drawingsOf(graph: ReadBack): [string, string][] {
  const holders: [string, Record<string, string>][] = [
    ['(page)', graph.graph],
    ...graph.subgraphs.map(({ name, attributes }): [string, Record<string, string>] => [name, attributes]),
    ...graph.nodes.map(({ name, attributes }): [string, Record<string, string>] => [name, attributes]),
    ...graph.edges.map(({ tail, head, attributes }): [string, Record<string, string>] => [
      `${tail} -> ${head}`,
      attributes,
    ]),
  ];
  return holders.flatMap(([owner, attributes]) =>
    Object.entries(attributes)
      .filter(([name]) => /^_\w*draw_$/.test(name))
      .map(([, value]): [string, string] => [owner, value]),
  );
}

/** Every `I` step of the text, with the element it is drawn in. */
function imageStepsOf(graph: ReadBack): { owner: string; op: WrittenOp }[] {
  return drawingsOf(graph).flatMap(([owner, drawing]) =>
    writtenOps(drawing)
      .filter((op) => op.op === 'I')
      .map((op) => ({ owner, op })),
  );
}

interface SvgImage {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly data: string;
}

/** The `<image>` elements of the SVG of a source, in document order. */
function svgImagesOf(text: string): SvgImage[] {
  const pattern = /<image width="([\d.]+)" height="([\d.]+)" x="([\d.]+)" y="([\d.]+)" xlink:href="([^"]+)"/g;
  return [...renderSync(text).matchAll(pattern)].map((m) => ({
    width: Number(m[1]),
    height: Number(m[2]),
    x: Number(m[3]),
    y: Number(m[4]),
    data: m[5]!,
  }));
}

/** What an `I` step says, in the frame of the SVG: the top left corner, the size and the data it names. */
function placed(graph: ReadBack): SvgImage[] {
  const pageHeight = Number(graph.graph['bb']!.split(',')[3]);
  const images = imagesOf(graph);
  return imageStepsOf(graph).map(({ op }) => {
    const [x, bottom, width, height] = op.numbers;
    return { x: x!, y: pageHeight - bottom! - height!, width: width!, height: height!, data: images[op.text!]! };
  });
}

/** `actual` as `expected`, with each number as the SVG prints it: to three decimals. */
function expectSameImages(actual: SvgImage[], expected: SvgImage[]): void {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((image, index) => {
    const svg = expected[index]!;
    expect(image.data).toBe(svg.data);
    for (const key of ['x', 'y', 'width', 'height'] as const) expect(image[key]).toBeCloseTo(svg[key], 2);
  });
}

describe('a monochrome sprite', () => {
  const text = source(
    ...MONO,
    'rectangle "plain <$mono>" as a',
    'rectangle "red <$mono,color=red>" as b',
    'rectangle "plain again <$mono>" as c',
  );
  const graph = readBack(xdotOf(text));

  it('is stored once for each tint, in the order of first use', () => {
    const images = imagesOf(graph);
    expect(Object.keys(images)).toEqual(['_image_0_', '_image_1_']);
    expect(images['_image_0_']).not.toBe(images['_image_1_']);
    expect(imageStepsOf(graph).map(({ owner, op }) => [owner, op.text])).toEqual([
      ['a', '_image_0_'],
      ['b', '_image_1_'],
      ['c', '_image_0_'],
    ]);
  });

  it('is the image the SVG has, where the SVG has it', () => {
    const inSvg = svgImagesOf(text);
    expect(inSvg).toHaveLength(3);
    expectSameImages(placed(graph), inSvg);
  });

  it('is tinted in its data: the red one has red pixels and the plain one none', () => {
    const pixels = (name: string): Uint8Array =>
      decodePng(Buffer.from(imagesOf(graph)[name]!.replace('data:image/png;base64,', ''), 'base64')).pixels;
    const reddish = (data: Uint8Array): number => {
      let count = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i]! > 200 && data[i + 1]! < 60 && data[i + 2]! < 60) count++;
      return count;
    };
    expect(reddish(pixels('_image_0_'))).toBe(0);
    expect(reddish(pixels('_image_1_'))).toBeGreaterThan(0);
  });
});

describe('a colour PNG', () => {
  it('as a sprite is the image the SVG has', () => {
    const text = source(`sprite $png ${PNG_DATA_URI}`, 'rectangle "png <$png>" as c');
    const graph = readBack(xdotOf(text));
    const inSvg = svgImagesOf(text);
    expect(inSvg).toHaveLength(1);
    expectSameImages(placed(graph), inSvg);
    expect(Object.keys(imagesOf(graph))).toEqual(['_image_0_']);
    expect(imagesOf(graph)['_image_0_']!.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('as <img> is the data of the source itself, in the size of the image', () => {
    const text = source(`rectangle "img <img:${PNG_DATA_URI}>" as e`);
    const graph = readBack(xdotOf(text));
    expect(imagesOf(graph)).toEqual({ _image_0_: PNG_DATA_URI });
    expect(placed(graph).map(({ width, height }) => [width, height])).toEqual([[16, 16]]);
    expectSameImages(placed(graph), svgImagesOf(text));
  });

  it('is drawn at the size the source asks for, not at the size of its raster', () => {
    const text = source(`rectangle "img <img:${PNG_DATA_URI}{scale=2}>" as e`);
    const graph = readBack(xdotOf(text));
    const [step] = placed(graph);
    expect([step!.width, step!.height]).toEqual([32, 32]);
    const raster = decodePng(Buffer.from(step!.data.replace('data:image/png;base64,', ''), 'base64'));
    expect([raster.width, raster.height]).toEqual([16, 16]);
    expectSameImages(placed(graph), svgImagesOf(text));
  });
});

describe('an SVG', () => {
  it('as <img> is an image whose data is an SVG document', () => {
    const text = source(`rectangle "svg <img:${SVG_DATA_URI}>" as h`);
    const graph = readBack(xdotOf(text));
    const [step] = placed(graph);
    expect([step!.width, step!.height]).toEqual([10, 10]);
    expect(step!.data.startsWith('data:image/svg+xml;base64,')).toBe(true);
    const document = Buffer.from(step!.data.replace('data:image/svg+xml;base64,', ''), 'base64').toString('utf8');
    expect(document).toContain('<rect width="10" height="10" fill="blue"/>');
    expectSameImages(placed(graph), svgImagesOf(text));
  });

  it('as a sprite is drawn as its shapes, as in the SVG: there is no image', () => {
    const sprite =
      'sprite vec <svg width="10" height="10" viewBox="0 0 10 10"><circle cx="5" cy="5" r="3" fill="blue"/></svg>';
    const text = source(sprite, 'rectangle "vec <$vec>" as d');
    const graph = readBack(xdotOf(text));
    expect(svgImagesOf(text)).toEqual([]);
    expect(renderSync(text)).toMatch(/<ellipse [^>]*fill="#00F"/);
    expect(imagesOf(graph)).toEqual({});
    expect(imageStepsOf(graph)).toEqual([]);
    const circles = writtenOps(graph.nodes[0]!.attributes['_ldraw_']!).filter((op) => op.op === 'E');
    expect(circles).toHaveLength(1);
    expect(graph.nodes[0]!.attributes['_ldraw_']).toContain('C 7 -#0000ff E ');
  });
});

describe('where an image is drawn', () => {
  it('is in the drawing of the title of a package and of the label of a link, with its data on the graph', () => {
    const text = source(
      ...MONO,
      'package "<$mono> P" as P {',
      '  rectangle a',
      '}',
      'rectangle b',
      'a --> b : <$mono,color=blue> uses',
    );
    const graph = readBack(xdotOf(text));
    expect(
      imageStepsOf(graph)
        .map(({ owner, op }) => [owner, op.text])
        .sort(),
    ).toEqual([
      ['P.a -> b', '_image_1_'],
      ['cluster_P', '_image_0_'],
    ]);
    // The data is on the graph only: a subgraph holds none of it.
    expect(Object.keys(imagesOf(graph))).toEqual(['_image_0_', '_image_1_']);
    for (const { attributes } of graph.subgraphs) {
      expect(Object.keys(attributes).filter((name) => name.startsWith('_image_'))).toEqual([]);
    }
    expectSameImages(
      placed(graph).sort((a, b) => a.y - b.y),
      svgImagesOf(text).sort((a, b) => a.y - b.y),
    );
  });
});

describe('one sprite used 200 times', () => {
  const USES = 200;
  const NODES = 20;
  const label = '<$mono>'.repeat(USES / NODES);
  const nodes = Array.from({ length: NODES }, (_, index) => `rectangle "${label}" as n${index}`);
  const xdot = xdotOf(source(...MONO, ...nodes));
  const graph = readBack(xdot);

  it('is stored once, and named by each of the 200 steps', () => {
    const images = imagesOf(graph);
    expect(Object.keys(images)).toEqual(['_image_0_']);
    const steps = imageStepsOf(graph);
    expect(steps).toHaveLength(USES);
    expect(new Set(steps.map(({ op }) => op.text))).toEqual(new Set(['_image_0_']));
    expect(xdot.split(images['_image_0_']!)).toHaveLength(2);
  });

  it('has the size on record: 18,311 bytes, where the data in every step would make it 96,509', () => {
    const data = imagesOf(graph)['_image_0_']!;
    const size = new TextEncoder().encode(xdot).length;
    expect({ size, data: data.length }).toEqual({ size: 18311, data: 402 });
    // What ADR-004 rejected: the data in each step, in place of its 9 character name.
    expect(size + (USES - 1) * data.length - USES * '_image_0_'.length).toBe(96509);
  });
});

/** A drawn text with plain spaces: monospace text is drawn with no-break spaces. */
function spaced(text: string): string {
  return text.replaceAll('\u00A0', ' ');
}

describe('an image that the SVG refuses', () => {
  const REFUSED = [
    ['a URL', 'https://example.org/x.png', '(Cannot decode: https://example.org/x.png)'],
    ['an SVG at a URL', 'https://example.org/x.svg', '(Cannot decode SVG: https://example.org/x.svg)'],
    ['a file', 'photo.png', '(Cannot decode)'],
    ['data that is no image', 'data:image/png;base64,AAAA', '(Cannot decode)'],
  ] as const;

  it.each(REFUSED)('is refused here too: %s is the text the SVG draws in its place', (_what, src, drawn) => {
    const text = source(`rectangle "pic <img:${src}>" as f`);
    expect(svgImagesOf(text)).toEqual([]);
    expect(spaced(renderSync(text))).toContain(`${drawn}</text>`);

    const xdot = xdotOf(text);
    const graph = readBack(xdot);
    expect(imagesOf(graph)).toEqual({});
    expect(imageStepsOf(graph)).toEqual([]);
    const texts = writtenOps(graph.nodes[0]!.attributes['_ldraw_']!).flatMap((op) => (op.op === 'T' ? [op.text!] : []));
    expect(texts.map(spaced)).toContain(drawn);
  });

  it('writes no URL and no path as an image: the only place of one is the text that is drawn', () => {
    const xdot = xdotOf(source('rectangle "pic <img:https://example.org/x.png>" as f'));
    expect(xdot).not.toMatch(/_image_\d+_=/);
    expect(xdot).not.toMatch(/ I [\d. -]+/);
  });
});
