/**
 * `CommandNewpage` starts a brand-new diagram (`CommandNewpage.java:68-73`, `NewpagedDiagram.java:60-73`), so a
 * `skinparam` or `<style>` after it belongs to a later page. The collector hoists them all out of the block; the
 * port draws the first page, which reads only those ahead of the first `newpage`.
 */
import { newpageLines } from './newpage-lines.js';
import type { PreprocessorResult, SkinparamAssignment } from './preprocessor.js';

/** Before every line: the position the first page opens at. */
export const DOCUMENT_START = -1;

function isBefore(position: number | undefined, limit: number): boolean {
  return position === undefined || position < limit;
}

/** The first page's `skinparam` values, last assignment winning, as the collector's map is built. */
function skinparamOf(assignments: readonly SkinparamAssignment[]): ReadonlyMap<string, string> {
  return new Map(assignments.map((a) => [a.key, a.value]));
}

/** The document position of the first `newpage` after `start`, `undefined` without one. */
function newpagePositionAfter(
  start: number,
  lines: readonly string[],
  linePositions: readonly (number | undefined)[] | undefined,
): number | undefined {
  const line = newpageLines(lines).find((i) => (linePositions?.[i] ?? start + 1) > start);
  return line === undefined ? undefined : linePositions?.[line];
}

/** The `skinparam` assignments of the first page. */
export function firstPageAssignments(
  assignments: readonly SkinparamAssignment[],
  lines: readonly string[],
  linePositions: readonly (number | undefined)[] | undefined,
): readonly SkinparamAssignment[] {
  const limit = newpagePositionAfter(DOCUMENT_START, lines, linePositions);
  return limit === undefined ? assignments : assignments.filter((a) => isBefore(a.position, limit));
}

/** The members {@link firstPageOf} reads: a whole `PreprocessorResult`, or a parse's `UmlSource` style view. */
export type FirstPageInput = Pick<
  PreprocessorResult,
  | 'lines'
  | 'linePositions'
  | 'skin'
  | 'skinDirectives'
  | 'skinparam'
  | 'skinparamAssignments'
  | 'stylePositions'
  | 'styles'
  | 'declarationOrder'
>;

/**
 * The page's `skin`: its own last directive, as each `CommandSkin` replaces the diagram's default skin
 * (`TitledDiagram.java:180`). Without located directives (a hand-built source) the one name is the first page's.
 * `undefined` when the page keeps what `preprocessed` holds.
 */
function skinsOf(
  { skin, skinDirectives }: FirstPageInput,
  onPage: (position: number | undefined) => boolean,
  start: number,
): Pick<FirstPageInput, 'skin' | 'skinDirectives'> | undefined {
  if (skinDirectives === undefined)
    return start === DOCUMENT_START || skin === undefined ? undefined : { skin: undefined };
  const kept = skinDirectives.filter((d) => onPage(d.position));
  return kept.length === skinDirectives.length ? undefined : { skin: kept.at(-1)?.name, skinDirectives: kept };
}

/** `preprocessed` with the declarations after the first `newpage` removed; the same object when nothing moves. */
export function firstPageOf<T extends FirstPageInput>(preprocessed: T): T {
  return pageAfter(preprocessed, DOCUMENT_START);
}

/**
 * `preprocessed` with the declarations of the page that opens at `start` alone: the document's start, or the position
 * of the `newpage` line that opens it. A declaration with no position belongs to the first page. The same object when
 * nothing moves.
 */
// Code review: every page filters every declaration, O(pages x declarations) from untrusted source; the `newpage` scan
// itself runs once per block (`newpage-lines.ts`). Revisit if documents with hundreds of pages are a real workload.
export function pageAfter<T extends FirstPageInput>(preprocessed: T, start: number): T {
  const { lines, linePositions, skinparamAssignments, stylePositions, styles, declarationOrder } = preprocessed;
  const limit = newpagePositionAfter(start, lines, linePositions);
  if ((limit === undefined && start === DOCUMENT_START) || skinparamAssignments === undefined) return preprocessed;
  const onPage = (position: number | undefined): boolean =>
    (position ?? DOCUMENT_START) >= start && (limit === undefined || isBefore(position, limit));
  const assignments = skinparamAssignments.filter((a) => onPage(a.position));
  // Code review: pageAfter assumes stylePositions is index-parallel to styles; a shorter array silently drops the
  // trailing styles. Revisit if a producer other than the preprocessor collector builds a FirstPageInput.
  // Code review: `styleLinePositions` and `styleTraces` are parallel to styles too and stay unfiltered, so they are valid
  // on the preprocessor's own result only. Revisit if anything reads them from a page.
  const keptStyles = stylePositions.map(onPage);
  const skins = skinsOf(preprocessed, onPage, start);
  const unchanged = assignments.length === skinparamAssignments.length && keptStyles.every(Boolean);
  if (unchanged && skins === undefined) return preprocessed;
  return {
    ...preprocessed,
    ...skins,
    skinparam: skinparamOf(assignments),
    skinparamAssignments: assignments,
    styles: styles.filter((_, i) => keptStyles[i]),
    stylePositions: stylePositions.filter((_, i) => keptStyles[i]),
    ...(declarationOrder === undefined
      ? {}
      : {
          declarationOrder: {
            // A key's place is its last assignment's on this page, not a later page's (`activity-box-builder-at.ts:33-37`).
            skinparam: new Map(assignments.map((a) => [a.key, a.order])),
            styles: declarationOrder.styles.filter((_, i) => keptStyles[i]),
          },
        }),
  };
}
