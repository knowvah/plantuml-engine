/**
 * The pages after the first of a block whose `newpage` is `CommandNewpage`: each is a fresh diagram, with its own
 * `skinparam`, `skin` and `<style>` declarations and none of the earlier pages' (`NewpagedDiagram.java:60-73`).
 *
 * Only `dpi` is handed on (`CommandNewpage.java:84-88`); the class engine scales the stacked pages by the first page's.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandNewpage.java:83-95
 */
import { DOCUMENT_START, pageAfter } from './preprocessor-first-page.js';
import type { PreprocessorResult } from './preprocessor.js';

/** What an AST with pages of its own answers; read structurally, as `index.ts#annotationsOf` reads the chrome. */
interface PagedAst {
  readonly pages?: readonly { readonly pageStart?: number }[];
}

/**
 * The document line each page after the first opens at. Empty for one page, and for an engine whose pages carry no
 * line: those pages keep the first page's theme.
 */
export function laterPageStarts(ast: unknown): readonly number[] {
  if (typeof ast !== 'object' || ast === null) return [];
  const later = ((ast as PagedAst).pages ?? []).slice(1).map((page) => page.pageStart);
  return later.every((start) => start !== undefined) ? later : [];
}

/** The declarations of the page that opens at `start`. `!theme` stands on the first page (its lines run there). */
export function laterPage(preprocessed: PreprocessorResult, start: number): PreprocessorResult {
  return start === DOCUMENT_START ? preprocessed : { ...pageAfter(preprocessed, start), theme: null };
}
