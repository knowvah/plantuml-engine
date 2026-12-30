/**
 * One xdot graph per page and per block (#432): `renderXdotPagesSync`, `renderXdotPages` and `renderXdotAll`
 * beside `renderPagesSync`, `renderPages` and `renderAll`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { PageContext } from '../../../../src/core/block-output.js';
import type { DiagramPlugin } from '../../../../src/core/dispatcher-types.js';
import { ColorMapper } from '../../../../src/core/klimt/color/ColorMapper.js';
import { jarMeasurer } from '../../../../src/core/measurer-jar.js';
import { defaultTheme } from '../../../../src/core/theme.js';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { XDOT_PAGES } from '../../../../src/core/xdot-export/xdot-output.js';
import type { XdotPicture } from '../../../../src/core/xdot-export/xdot-picture.js';
import {
  renderAll,
  renderPages,
  renderPagesSync,
  renderXdot,
  renderXdotAll,
  renderXdotPages,
  renderXdotPagesSync,
  renderXdotSync,
  type RenderOptions,
  type XdotResult,
} from '../../../../src/index.js';
import { readBack } from '../../../helpers/xdot-graph.js';

const FIXTURES = join(process.cwd(), 'tests', 'fixtures');

const ONE_PAGE = '@startuml\ncomponent A\ncomponent B\nA --> B\n@enduml';
/** A description diagram with `newpage`: the lines after it are a diagram of their own. */
const DESCRIPTION_PAGES = '@startuml\ntitle One\ncomponent A\nnewpage\ncomponent B\ncomponent C\nB --> C\n@enduml';
const SEQUENCE_PAGES = '@startuml\nAlice -> Bob\nnewpage\nBob -> Alice\n@enduml';
/** A theme by a name that is not bundled is one to fetch: an untyped caller may pass any string. */
const named = (theme: string): RenderOptions => ({ theme }) as RenderOptions;
const MINDMAP = '@startmindmap\n* root\n@endmindmap';
const UNSUPPORTED_MINDMAP: XdotResult = { kind: 'unsupported', diagramType: 'mindmap' };

/** The names of the nodes of a graph result. */
function nodeNames(result: XdotResult): string[] {
  if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
  return readBack(result.xdot).nodes.map((node) => node.name);
}

describe('renderXdotPagesSync', () => {
  it('gives one graph for a diagram of one page: the result of renderXdotSync', () => {
    expect(renderXdotPagesSync(ONE_PAGE)).toEqual([renderXdotSync(ONE_PAGE)]);
    expect(renderXdotPagesSync(ONE_PAGE)[0]).toMatchObject({ kind: 'graph', nodes: 2, edges: 1 });
  });

  // `NewpagedDiagram` does not override `getNbImages()`, which is 1 (`AbstractDiagram.java:129-131`), and the
  // export loops over it (`PSystemUtils.java:96-99`): the jar writes one image, and so do the SVG functions.
  it('gives the first page of a description diagram with `newpage`, as the SVG functions do', () => {
    const pages = renderXdotPagesSync(DESCRIPTION_PAGES);
    expect(renderPagesSync(DESCRIPTION_PAGES)).toHaveLength(1);
    expect(pages).toHaveLength(1);
    expect(nodeNames(pages[0]!)).toEqual(['A']);
    expect(pages).toEqual([renderXdotSync(DESCRIPTION_PAGES)]);
  });

  it('gives a graph for each page of a sequence diagram, which `newpage` cuts into pages of one diagram', () => {
    const pages = renderXdotPagesSync(SEQUENCE_PAGES);
    expect(renderPagesSync(SEQUENCE_PAGES)).toHaveLength(2);
    expect(pages.map((page) => page.kind)).toEqual(['graph', 'graph']);
    // Each page shows every participant, and the messages of its part.
    expect(pages.map(nodeNames)).toEqual([
      ['Alice', 'Bob'],
      ['Alice', 'Bob'],
    ]);
    expect(pages[0]).toEqual(renderXdotSync(SEQUENCE_PAGES));
    expect(pages[1]).not.toEqual(pages[0]);
  });

  it('gives one result for a block that has no graph', () => {
    expect(renderXdotPagesSync(MINDMAP)).toEqual([UNSUPPORTED_MINDMAP]);
    expect(renderXdotPagesSync('@startuml\ncomponent A\nthis is wrong\n@enduml')).toEqual([
      { kind: 'error', reason: 'source', message: 'Syntax Error?', line: 3 },
    ]);
    expect(renderXdotPagesSync('nothing to draw')).toEqual([renderXdotSync('nothing to draw')]);
    expect(renderXdotPagesSync('@startuml\n!foo = %nosuch()\n@enduml')).toMatchObject([{ kind: 'error', line: 2 }]);
    expect(renderXdotPagesSync('@startuml\n!include other.puml\n@enduml')).toMatchObject([
      { kind: 'error', reason: 'include', line: 2 },
    ]);
    expect(renderXdotPagesSync(null as never)).toMatchObject([{ kind: 'error', reason: 'internal' }]);
  });

  it('gives one empty graph for a block that holds no line', () => {
    expect(renderXdotPagesSync('@startuml\n@enduml')).toEqual([renderXdotSync('@startuml\n@enduml')]);
    expect(renderXdotPagesSync('@startuml\n@enduml')).toMatchObject([{ kind: 'graph', nodes: 0, edges: 0 }]);
  });

  it('reads the options of the caller, as renderXdotSync does', () => {
    const includeStore = new MapIncludeStore(new Map([['parts.puml', 'component Included']]));
    const source = '@startuml\n!include parts.puml\ncomponent Own\n@enduml';
    const pages = renderXdotPagesSync(source, { includeStore });
    expect(pages.map(nodeNames)).toEqual([['Included', 'Own']]);
    expect(pages).toEqual([renderXdotSync(source, { includeStore })]);
  });
});

describe('renderXdotPages', () => {
  it('gives the pages of renderXdotPagesSync', async () => {
    for (const source of [ONE_PAGE, DESCRIPTION_PAGES, SEQUENCE_PAGES, MINDMAP, 'nothing to draw']) {
      expect(await renderXdotPages(source)).toEqual(renderXdotPagesSync(source));
    }
  });

  it('fetches an include, as renderPages does', async () => {
    const fetcher = vi.fn(() => Promise.resolve('component Fetched'));
    const source = '@startuml\n!include https://example.test/parts.puml\ncomponent Own\n@enduml';
    const pages = await renderXdotPages(source, { fetcher, urlAllowlist: ['https://example.test/'] });
    expect(pages.map(nodeNames)).toEqual([['Fetched', 'Own']]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(await renderXdotPages('@startuml\n!include <nosuch/lib>\ncomponent A\n@enduml')).toMatchObject([
      { kind: 'error', reason: 'include', line: 2 },
    ]);
  });
});

describe('the pages of an engine that draws several', () => {
  const laterTheme = { ...defaultTheme, handwritten: true };
  const geo = { name: 'the layout' };

  /** A picture as wide as its page number says, so that the pages are told apart. */
  function pictureOf(pageIndex: number): XdotPicture {
    return {
      width: 100 * (pageIndex + 1),
      height: 50,
      option: { backcolor: undefined, colorMapper: ColorMapper.IDENTITY },
      draw: () => {},
      elements: [],
      links: [],
    };
  }

  function paginated(count: number): { ctx: PageContext; xdotPicture: ReturnType<typeof vi.fn> } {
    const xdotPicture = vi.fn((_geo: unknown, _theme: unknown, _measurer: unknown, pageIndex?: number) =>
      pictureOf(pageIndex ?? 9),
    );
    const plugin = {
      type: 'class',
      getNbPages: () => count,
      renderPage: () => {
        throw new Error('the xdot export builds no SVG');
      },
      render: () => {
        throw new Error('the xdot export builds no SVG');
      },
      pageAst: (ast: unknown) => ast,
      xdotPicture,
    } as unknown as DiagramPlugin;
    const styleMap: PageContext['styleMap'] = new Map();
    const preprocessed = {} as PageContext['preprocessed'];
    const laterPages = [{ theme: laterTheme, styleMap, preprocessed }];
    return {
      ctx: { plugin, theme: defaultTheme, styleMap, preprocessed, measurer: jarMeasurer, seed: 0n, laterPages },
      xdotPicture,
    };
  }

  const widths = (pages: XdotResult[]): (string | undefined)[] =>
    pages.map((page) => (page.kind === 'graph' ? readBack(page.xdot).graph['bb'] : page.kind));

  it('gives one graph per page, in order, each drawn with the theme of its page', () => {
    const { ctx, xdotPicture } = paginated(3);
    const pages = XDOT_PAGES.drawn(ctx, geo, {}, undefined);
    expect(widths(pages)).toEqual(['0,0,100,50', '0,0,200,50', '0,0,300,50']);
    expect(xdotPicture.mock.calls).toEqual([
      [geo, defaultTheme, jarMeasurer, 0],
      // The second page has a theme of its own; the third has none and takes the block's.
      [geo, laterTheme, jarMeasurer, 1],
      [geo, defaultTheme, jarMeasurer, 2],
    ]);
  });

  it('gives one graph, and no page number, for an engine with a single page', () => {
    const { ctx, xdotPicture } = paginated(1);
    expect(widths(XDOT_PAGES.drawn(ctx, geo, {}, undefined))).toEqual(['0,0,1000,50']);
    expect(xdotPicture.mock.calls).toEqual([[geo, defaultTheme, jarMeasurer, undefined]]);
  });
});

describe('renderXdotAll', () => {
  const BLOCKS = [
    'text before the first block',
    '@startuml',
    'component A',
    'component B',
    'A --> B',
    '@enduml',
    'text between two blocks',
    '@startuml',
    'component C',
    'this is wrong',
    '@enduml',
    '@startuml',
    '!include <nosuch/lib>',
    'component D',
    '@enduml',
    '@startmindmap',
    '* root',
    '@endmindmap',
    '@startuml',
    '!foo = %nosuch()',
    'component E',
    '@enduml',
    '@startuml',
    '@enduml',
    '@startuml',
    'component F',
    'component G',
    '@enduml',
  ].join('\n');

  it('gives one result per block, in order: an error in one does not lose the others', async () => {
    const results = await renderXdotAll(BLOCKS);
    expect(results.map((result) => result.kind)).toEqual([
      'graph',
      'error',
      'error',
      'unsupported',
      'error',
      'graph',
      'graph',
    ]);
    expect(nodeNames(results[0]!)).toEqual(['A', 'B']);
    expect(results[1]).toEqual({ kind: 'error', reason: 'source', message: 'Syntax Error?', line: 10 });
    expect(results[2]).toMatchObject({ kind: 'error', reason: 'include', line: 13 });
    expect(results[3]).toEqual(UNSUPPORTED_MINDMAP);
    expect(results[4]).toMatchObject({ kind: 'error', reason: 'source', line: 20 });
    expect(results[5]).toMatchObject({ kind: 'graph', nodes: 0, edges: 0 });
    expect(nodeNames(results[6]!)).toEqual(['F', 'G']);
  });

  it('counts every line in the whole source, also in a block that is not the first', async () => {
    const [, , , , , , last] = await renderXdotAll(BLOCKS);
    const lines = readBack((last as Extract<XdotResult, { kind: 'graph' }>).xdot).nodes.map(
      (node) => node.attributes['line'],
    );
    expect(lines).toEqual(['26', '27']);
  });

  it('gives the blocks of renderAll', async () => {
    expect(await renderAll(BLOCKS)).toHaveLength(7);
    expect(await renderXdotAll(ONE_PAGE)).toEqual([await renderXdot(ONE_PAGE)]);
  });

  it('gives the first page of each block', async () => {
    const results = await renderXdotAll(`${DESCRIPTION_PAGES}\n${ONE_PAGE}`);
    expect(results.map(nodeNames)).toEqual([['A'], ['A', 'B']]);
  });

  it('keeps the declarations of a block to that block', async () => {
    const styled = '@startuml\nskinparam componentBackgroundColor red\ncomponent A\n@enduml';
    const [first, second] = await renderXdotAll(`${styled}\n@startuml\ncomponent A\n@enduml`);
    expect((first as { xdot: string }).xdot).toContain('C 7 -#ff0000 ');
    expect((second as { xdot: string }).xdot).not.toContain('#ff0000');
  });

  it('fetches the includes of each block on its own', async () => {
    const fetcher = vi.fn((url: string) =>
      url.endsWith('missing.puml') ? Promise.reject(new Error('not there')) : Promise.resolve('component Fetched'),
    );
    const block = (file: string): string => `@startuml\n!include https://example.test/${file}\n@enduml`;
    const results = await renderXdotAll(`${block('missing.puml')}\n${block('parts.puml')}\n${block('missing.puml')}`, {
      fetcher,
      urlAllowlist: ['https://example.test/'],
    });
    expect(results[0]).toMatchObject({ kind: 'error', reason: 'include', line: 2 });
    expect(nodeNames(results[1]!)).toEqual(['Fetched']);
    expect(results[2]).toMatchObject({ kind: 'error', reason: 'include', line: 8 });
  });

  it('fails each block when the theme of the caller cannot be loaded, after one request', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('no such file'));
    const options = { ...named('mine'), fetcher };
    const results = await renderXdotAll(`${ONE_PAGE}\n${ONE_PAGE}`, options);
    // The line is the `@start` that the theme's line is read after.
    expect(results).toEqual([
      { kind: 'error', reason: 'source', message: 'Cannot load theme mine', line: 1 },
      { kind: 'error', reason: 'source', message: 'Cannot load theme mine', line: 6 },
    ]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(results[0]).toEqual(await renderXdot(ONE_PAGE, options));
  });

  it('draws each block with the theme of the caller', async () => {
    const results = await renderXdotAll(`${ONE_PAGE}\n${ONE_PAGE}`, { theme: 'dark' });
    // The second block is five lines down, and its `line` attributes say so.
    const second = await renderXdot(`\n\n\n\n\n${ONE_PAGE}`, { theme: 'dark' });
    expect(results).toEqual([await renderXdot(ONE_PAGE, { theme: 'dark' }), second]);
    expect(results[0]).not.toEqual(await renderXdot(ONE_PAGE));
  });

  it('gives no result for a source with no closed block, and one error for what is no source', async () => {
    expect(await renderXdotAll('nothing to draw')).toEqual([]);
    expect(await renderXdotAll('@startuml\ncomponent A')).toEqual([]);
    expect(await renderXdotAll(null as never)).toMatchObject([{ kind: 'error', reason: 'internal' }]);
  });
});

/** Folders with sources of several pages or several blocks, among others. */
const FOLDERS = [
  'ddd-T4x',
  'description-style',
  'description-edge-label',
  'error-trace',
  'no-valid-start',
  'class-scale-export/pages',
  'unwind2-S4',
];
const SOURCES = FOLDERS.flatMap((folder) =>
  readdirSync(join(FIXTURES, folder))
    .filter((file) => file.endsWith('.puml'))
    .map((file) => `${folder}/${file}`),
);
const sourceOf = (name: string): string => readFileSync(join(FIXTURES, name), 'utf8');

describe('pages and blocks of the fixtures', () => {
  it('reads sources with `newpage` and sources with several blocks', () => {
    const sources = SOURCES.map(sourceOf);
    expect(sources.filter((source) => /^newpage/m.test(source)).length).toBeGreaterThanOrEqual(10);
    expect(sources.filter((source) => (source.match(/^@start/gm) ?? []).length > 1).length).toBeGreaterThanOrEqual(3);
  });

  it.each(SOURCES)('%s: the pages are those of renderPagesSync', (name) => {
    const source = sourceOf(name);
    const pages = renderXdotPagesSync(source);
    expect(pages[0]).toEqual(renderXdotSync(source));
    if (pages.every((page) => page.kind === 'graph')) expect(pages).toHaveLength(renderPagesSync(source).length);
    else expect(pages).toHaveLength(1);
  });

  it.each(SOURCES)('%s: the blocks are those of renderAll, and the pages those of renderPages', async (name) => {
    const source = sourceOf(name);
    const [blocks, svgBlocks] = [await renderXdotAll(source), await renderAll(source)];
    expect(blocks).toHaveLength(svgBlocks.length);
    const [pages, svgPages] = [await renderXdotPages(source), await renderPages(source)];
    if (pages.every((page) => page.kind === 'graph')) expect(pages).toHaveLength(svgPages.length);
    else expect(pages).toHaveLength(1);
    // The first block of a source is the block that the page functions read.
    if (blocks.length > 0 && blocks[0]!.kind === 'graph') expect(blocks[0]).toEqual(pages[0]);
  });
});
