/**
 * The pages after the first of a block whose `newpage` is `CommandNewpage`: each is a fresh diagram, with its own
 * `skinparam`, `skin` and `<style>` declarations and none of the earlier pages' (`NewpagedDiagram.java:60-73`).
 *
 * Only `dpi` is handed on (`CommandNewpage.java:84-88`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandNewpage.java:83-95
 */
import { DOCUMENT_START, pageAfter } from './preprocessor-first-page.js';
import type { PreprocessorResult, SkinparamAssignment } from './preprocessor.js';

/** What an AST with pages of its own answers; read structurally, as `annotations/of-ast.ts#annotationsOf` reads the chrome. */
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

const DPI_KEY = 'dpi';

/**
 * The last `dpi` set before `start`: the page before holds it, its own or handed on in turn, and `newpage` sets it on the
 * new page (`CommandNewpage.java:84-88`). A `!theme` of the first page sets one too.
 */
function dpiHandedOn(preprocessed: PreprocessorResult, start: number): SkinparamAssignment | undefined {
  return preprocessed.skinparamAssignments
    ?.filter((a) => a.key.toLowerCase() === DPI_KEY && (a.position ?? DOCUMENT_START) < start)
    .at(-1);
}

/**
 * The declarations of the page that opens at `start`, after the `dpi` it is handed, which its own replaces. `!theme`
 * stands on the first page (its lines run there).
 */
export function laterPage(preprocessed: PreprocessorResult, start: number): PreprocessorResult {
  if (start === DOCUMENT_START) return preprocessed;
  const page = { ...pageAfter(preprocessed, start), theme: null };
  const dpi = dpiHandedOn(preprocessed, start);
  if (dpi === undefined) return page;
  return {
    ...page,
    skinparam: new Map([[dpi.key, dpi.value], ...page.skinparam]),
    skinparamAssignments: [dpi, ...(page.skinparamAssignments ?? [])],
  };
}
