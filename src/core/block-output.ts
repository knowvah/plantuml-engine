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
