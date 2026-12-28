import { describe, expect, it } from 'vitest';
import { pagesOf, withPages, type BlockOutput, type PageContext } from '../../../src/core/block-output.js';
import type { BlockUmlOk } from '../../../src/core/BlockUmlBuilder.js';
import type { DiagramPlugin } from '../../../src/core/dispatcher-types.js';
import { jarMeasurer } from '../../../src/core/measurer-jar.js';
import type { PreprocessorFailure } from '../../../src/core/preprocessor.js';
import { defaultTheme } from '../../../src/core/theme.js';

const preprocessed = {} as PageContext['preprocessed'];
const LATER = {
  theme: { ...defaultTheme, handwritten: true },
  styleMap: new Map([['later', new Map()]]),
  preprocessed,
};

function contextOf(plugin: Partial<DiagramPlugin>): PageContext {
  return {
    plugin: plugin as DiagramPlugin,
    theme: defaultTheme,
    styleMap: new Map(),
    preprocessed,
    measurer: jarMeasurer,
    seed: 7n,
    laterPages: [LATER],
  };
}

const PAGED = {
  getNbPages: (geo: unknown) => (geo as { pages: number }).pages,
  renderPage: () => ({ body: '', width: 0, height: 0 }),
  pageAst: (ast: unknown, index: number) => `${String(ast)} page ${index}`,
};

describe('pagesOf', () => {
  it('is one page with the block`s own context and AST for an engine that draws no pages', () => {
    const ctx = contextOf({});
    expect(pagesOf(ctx, {}, 'ast')).toEqual([{ ctx, ast: 'ast', index: undefined }]);
  });

  it('is one page without a number when the engine counts one, or cannot draw a page', () => {
    const one = contextOf(PAGED);
    expect(pagesOf(one, { pages: 1 }, 'ast')).toEqual([{ ctx: one, ast: 'ast', index: undefined }]);
    const { renderPage: _none, ...countsOnly } = PAGED;
    const counting = contextOf(countsOnly);
    expect(pagesOf(counting, { pages: 3 }, 'ast')).toEqual([{ ctx: counting, ast: 'ast', index: undefined }]);
  });

  it('is every page in order, each with its own AST, and its own theme where it has one', () => {
    const ctx = contextOf(PAGED);
    const pages = pagesOf(ctx, { pages: 3 }, 'ast');
    expect(pages.map((page) => [page.index, page.ast])).toEqual([
      [0, 'ast page 0'],
      [1, 'ast page 1'],
      [2, 'ast page 2'],
    ]);
    expect(pages[0]!.ctx).toEqual(ctx);
    expect(pages[1]!.ctx).toEqual({ ...ctx, ...LATER });
    expect(pages[2]!.ctx).toEqual(ctx);
  });

  it('keeps the AST of the block for an engine that has none per page', () => {
    const { pageAst: _none, ...noAst } = PAGED;
    expect(pagesOf(contextOf(noAst), { pages: 2 }, 'ast').map((page) => page.ast)).toEqual(['ast', 'ast']);
  });
});

describe('withPages', () => {
  const single: BlockOutput<string> = {
    noValidStart: (unclosed) => `no start ${unclosed.unclosedDiagramType}`,
    sourceError: (source, err) => `source ${source} ${String(err)}`,
    includeError: (source, failure) => `include ${source} ${failure.line}`,
    preprocessorError: (failure) => `preprocessor ${failure.trace.length}`,
    empty: (block) => `empty ${block.suffix}`,
    refuse: (plugin) => (plugin.type === 'sequence' ? 'refused' : undefined),
    drawn: () => 'one page',
    blockError: (block, err) => `block ${block.suffix} ${String(err)}`,
  };
  const paged = withPages(single, (_ctx, geo) => [`page 1 of ${String(geo)}`, `page 2 of ${String(geo)}`]);
  const block = { suffix: 'uml' } as BlockUmlOk;

  it('gives the pages of a block that is laid out', () => {
    expect(paged.drawn(contextOf({}), 'geo', 'ast', undefined)).toEqual(['page 1 of geo', 'page 2 of geo']);
  });

  it('gives the one value of the output everywhere else', () => {
    expect(paged.noValidStart({ unclosedDiagramType: 'uml', unclosedPosition: 0 }, undefined)).toEqual([
      'no start uml',
    ]);
    expect(paged.sourceError('text', 'failed', undefined)).toEqual(['source text failed']);
    expect(paged.includeError('text', { error: 'e', line: 4 }, undefined)).toEqual(['include text 4']);
    expect(paged.preprocessorError({ trace: [] } as unknown as PreprocessorFailure, undefined)).toEqual([
      'preprocessor 0',
    ]);
    expect(paged.empty(block, undefined)).toEqual(['empty uml']);
    expect(paged.blockError(block, 'failed', undefined)).toEqual(['block uml failed']);
  });

  it('refuses a block when the output does, and not otherwise', () => {
    expect(paged.refuse({ type: 'sequence' } as DiagramPlugin, 'ast')).toEqual(['refused']);
    expect(paged.refuse({ type: 'description' } as DiagramPlugin, 'ast')).toBeUndefined();
  });
});
