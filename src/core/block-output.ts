/**
 * What one diagram block becomes. The entry point (`src/index.ts`) reads, prepares and lays out a block in one
 * way, whatever is asked for; a `BlockOutput` is the part that differs: the SVG pages, or the xdot result
 * (ADR-004, decision 1). So both resolve includes, themes and sprites alike, and neither builds the other.
 *
 * Port-only seam: upstream picks the output inside `Diagram#exportDiagram`, by `FileFormat`.
 */
import type { BlockUmlBuilderResult, BlockUmlOk } from './BlockUmlBuilder.js';
import type { DiagramPlugin } from './dispatcher-types.js';
import type { IncludeFailure } from './include-resolver.js';
import type { StringMeasurer } from './measurer.js';
import type { PreprocessorFailure, PreprocessorResult } from './preprocessor.js';
import type { RenderOptions } from './render-options.js';
import type { StyleMap } from './skinparam.js';
import type { Theme } from './theme.js';

/**
 * Everything one diagram block's pages need in order to be chromed and
 * assembled. Grouped so `assemblePages` stays inside this repo's
 * parameter budget -- `applyAnnotationChrome` already spends seven.
 */
export interface PageContext {
  readonly plugin: DiagramPlugin;
  readonly theme: Theme;
  readonly styleMap: StyleMap;
  readonly preprocessed: PreprocessorResult;
  readonly measurer: StringMeasurer;
  /** The diagram's `UmlSource#seed()` -- every `<linearGradient>`/`<filter>`
   *  id in the assembled document is minted from it (`svg-defs.ts
   *  #applySeededDefIds`, `SvgGraphics.java:160-162`). */
  readonly seed: bigint;
  /** The pages after the first, each with its own theme (`later-pages.ts`); empty where they share this one's. */
  readonly laterPages: readonly Pick<PageContext, 'theme' | 'styleMap' | 'preprocessed'>[];
}

/** One page of a laid-out block. */
export interface BlockPage {
  /** The block's context, with the page's own theme where it has one. */
  readonly ctx: PageContext;
  /** The AST the page's title, legend and other parts are read from. */
  readonly ast: unknown;
  /** The page's number from 0 for an engine that draws pages, and none for one that draws a single image. */
  readonly index: number | undefined;
}

/**
 * The pages of a laid-out block, in order: one per image of the engine.
 *
 * Upstream's exporter loops `for (int num = 0; num < getNbPages(); num++)` and calls `getTextBlock(num, …)`;
 * `TitledDiagram#addChrome(index, …)` then substitutes the page's own title for `index > 0`
 * (`TitledDiagram.java:469-476`). An engine that declares no `getNbPages` is a single page with the diagram's
 * own AST. The SVG and the xdot functions both draw these pages, so they give the same ones.
 */
export function pagesOf(ctx: PageContext, geo: unknown, ast: unknown): BlockPage[] {
  const { plugin } = ctx;
  const count = plugin.getNbPages?.(geo) ?? 1;
  if (count <= 1 || plugin.renderPage === undefined) return [{ ctx, ast, index: undefined }];
  return Array.from({ length: count }, (_, index) => ({
    ctx: { ...ctx, ...ctx.laterPages[index - 1] },
    ast: plugin.pageAst?.(ast, index) ?? ast,
    index,
  }));
}

/** The block that the source ended in, if it ended in one. */
export type UnclosedBlock = Pick<BlockUmlBuilderResult, 'unclosedDiagramType' | 'unclosedPosition'>;

/** The steps of the block pipeline that depend on the output. `T` is what a caller gets for one block. */
export interface BlockOutput<T> {
  /** The source has no closed `@start…@end` block. */
  noValidStart(unclosed: UnclosedBlock, options: RenderOptions | undefined): T;
  /** A failure before any block exists to attribute it to, such as a source that is not a string. */
  sourceError(source: string, err: unknown, options: RenderOptions | undefined): T;
  /** An include could not be read before any block was: not fetched, or `renderSync` was given no store. */
  includeError(source: string, failure: IncludeFailure, options: RenderOptions | undefined): T;
  /** The preprocessor failed on the block. */
  preprocessorError(failure: PreprocessorFailure, options: RenderOptions | undefined): T;
  /** The block holds no line. */
  empty(block: BlockUmlOk, options: RenderOptions | undefined): T;
  /** Asked once the block's plugin is known, before layout: a value ends the block there. */
  refuse(plugin: DiagramPlugin, ast: unknown): T | undefined;
  /** The block is laid out. */
  drawn(ctx: PageContext, geo: unknown, ast: unknown, options: RenderOptions | undefined): T;
  /** A failure after preprocessing: parse, layout or drawing. */
  blockError(block: BlockUmlOk, err: unknown, options: RenderOptions | undefined): T;
}

/**
 * `out` for a caller that takes a list for each block: the pages of `drawn` where the block is laid out, and
 * the one value of `out` everywhere else.
 */
export function withPages<T>(out: BlockOutput<T>, drawn: BlockOutput<T[]>['drawn']): BlockOutput<T[]> {
  return {
    noValidStart: (unclosed, options) => [out.noValidStart(unclosed, options)],
    sourceError: (source, err, options) => [out.sourceError(source, err, options)],
    includeError: (source, failure, options) => [out.includeError(source, failure, options)],
    preprocessorError: (failure, options) => [out.preprocessorError(failure, options)],
    empty: (block, options) => [out.empty(block, options)],
    refuse: (plugin, ast) => {
      const refused = out.refuse(plugin, ast);
      return refused === undefined ? undefined : [refused];
    },
    drawn,
    blockError: (block, err, options) => [out.blockError(block, err, options)],
  };
}
