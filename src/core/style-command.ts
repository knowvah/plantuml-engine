/**
 * The `<style>` commands' failure path — smc T1b (D3).
 *
 * Upstream's `<style>` block is a command every `PSystemCommandFactory`
 * dispatches (`CommonCommands.java:91-93`): `CommandStyleMultilinesCSS`,
 * `CommandStyleSingleLineCSS` and `CommandStyleImport` each parse their sheet
 * where they stand, and a `StyleParsingException` is the command error
 * `Error in style definition: <message>` (`CommandStyleMultilinesCSS.java:84-98`,
 * `CommandStyleSingleLineCSS.java:80-95`, `CommandStyleImport.java:120-130`).
 * The factory stops at that line and the jar draws its `PSystemError` page.
 *
 * This port hoists every `<style>` sheet out of the body in the preprocessor
 * collector (`preprocessed.styles`, opened at `preprocessed.stylePositions`),
 * so {@link styleCutOf} restores the command's place in the dispatch the way
 * `skinCutOf` does for `skin` (unwind2-S8). Only a `PSystemCommandFactory`
 * dispatches these commands: the `StyleExtractor` factories catch and log the
 * same exception and draw (`JsonDiagramFactory.java:99-103`,
 * `FilesDiagram.java:66-70`), so the cut is marked
 * {@link SkinCut.commandFactoryOnly}.
 */
import type { UmlSource } from './block-extractor.js';
import type { PreprocessorResult } from './preprocessor.js';
import { traceUpTo } from './preprocessor-collector.js';
import { refuse, type RefusedLine } from './parse-refusal.js';
import { linesBefore, skinCutOf, type SkinCut } from './skin-command.js';
import { styleBlockBody } from './style/mindmap-style-builder.js';
import { AutomaticCounterBasic } from './style/AutomaticCounterBasic.js';
import { StyleParsingException } from './style/parser/StyleParsingException.js';
import { parseStyleText } from './style/StyleLoader.js';

/** `"Error in style definition: " + e.getMessage()`. @see CommandStyleMultilinesCSS.java:93 */
const STYLE_ERROR_PREFIX = 'Error in style definition: ';

/** A `<style>` sheet's command error, and the sheet line it belongs to (`-1`: the command as a whole). */
export interface StyleCommandFailure {
  readonly message: string;
  readonly sheetLine: number;
}

/**
 * The command error a `<style>` sheet's parse raises, or `undefined` when it parses. The sheet is the block's inner
 * lines after `MultilinesStrategy.REMOVE_STARTING_QUOTE` (`CommandStyleMultilinesCSS.java:64`). Since 96380842043 the
 * `StyleParsingException` carries the 0-based body line of the faulty statement; when `0 <= line < body.size()` the
 * error belongs to `body.getAt(line)` (`errorAt`, :93-97), resolved here to its index among the sheet's own lines;
 * otherwise it belongs to the command (`error`, :100-101). Failure depends on the sheet alone: the builder only feeds
 * the priority counter (StyleLoader.java:112-121).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandStyleMultilinesCSS.java:84-107
 */
export function styleCommandFailure(sheet: string): StyleCommandFailure | undefined {
  const body = styleBlockBody(sheet);
  try {
    parseStyleText(body.lines, new AutomaticCounterBasic());
  } catch (e) {
    if (!(e instanceof StyleParsingException)) throw e;
    const line = e.getLine();
    const sheetLine = line >= 0 && line < body.sourceIndexes.length ? (body.sourceIndexes[line] as number) : -1;
    return { message: STYLE_ERROR_PREFIX + e.message, sheetLine };
  }
  return undefined;
}

/** {@link styleCommandFailure}'s message alone. */
export function styleCommandError(sheet: string): string | undefined {
  return styleCommandFailure(sheet)?.message;
}

/** What the collector records of each `<style>` sheet. */
type StyleSheets = Pick<PreprocessorResult, 'styles' | 'stylePositions' | 'styleLinePositions' | 'styleTraces'>;

/** Where sheet `i` is refused for an error at its line `sheetLine`, or at no line (-1): see {@link styleCutOf}. */
function styleRefusedAt(sheets: StyleSheets, i: number, sheetLine: number, opening: number): RefusedLine {
  const trace = sheets.styleTraces?.[i];
  if (sheetLine < 0) return { line: opening, traceIndex: trace?.end };
  return {
    line: sheets.styleLinePositions?.[i]?.[sheetLine] ?? opening,
    traceIndex: trace === undefined ? undefined : traceUpTo(trace, sheetLine),
  };
}

/**
 * The cut for the first `<style>` sheet upstream would refuse, if any: an execution error at the faulty line when the
 * error belongs to one (`result.getErrorLocation()`, and the trace cut after it by `traceUpTo`,
 * PSystemCommandFactory.java:219-226,239-247), else at the block's opening line (`step.blocLines.getFirst()`) with the
 * whole block in the trace, having consumed the body lines before the block. A single-line or imported sheet has no
 * line positions and reports at its own line (96380842043: only the multi-line command gives a line).
 */
export function styleCutOf(preprocessed: StyleSheets, source: UmlSource): SkinCut | undefined {
  for (const [i, sheet] of preprocessed.styles.entries()) {
    const failure = styleCommandFailure(sheet);
    if (failure === undefined) continue;
    const opening = preprocessed.stylePositions[i] ?? 0;
    const index = linesBefore(source, opening, preprocessed.styleTraces?.[i]?.opening);
    const at = styleRefusedAt(preprocessed, i, failure.sheetLine, opening);
    return { index, refusal: refuse('execution', at, index, failure.message), commandFactoryOnly: true };
  }
  return undefined;
}

/** The place a cut holds in the block's list, else in the document. */
// Code review: a place of one kind does not compare with one of the other. Revisit if one cut can lack a trace index
// while another has one; the preprocessor gives every cut its index.
function placeOf({ refusal }: SkinCut): number {
  return refusal.traceIndex ?? refusal.line;
}

/**
 * Every hoisted command that fails, earliest line first: upstream's per-line
 * loop stops at whichever it reaches first.
 */
export function commandCutsOf(
  preprocessed: StyleSheets & Pick<PreprocessorResult, 'skinDirectives'>,
  source: UmlSource,
): SkinCut[] {
  const cuts = [skinCutOf(preprocessed, source), styleCutOf(preprocessed, source)].filter(
    (cut): cut is SkinCut => cut !== undefined,
  );
  return cuts.sort((a, b) => placeOf(a) - placeOf(b));
}

/**
 * `source` without the sheets whose command fails. A cut stands at or before the first of them, so a candidate stopped
 * at the cut never executes one; an engine that replays its sheets would report it with no place in the block.
 */
// Code review: `styleSource` can hold the whole `PreprocessorResult`, whose `styleLinePositions` and `styleTraces` are
// parallel to `styles` too and stay unfiltered here, so they are valid on the preprocessor's own result only. Revisit if
// anything reads them from this one.
export function withoutFailingSheets(source: UmlSource): UmlSource {
  const { styleSource, stylePositions, rawStyles } = source;
  if (styleSource === undefined) return source;
  const ok = styleSource.styles.map((sheet) => styleCommandFailure(sheet) === undefined);
  if (ok.every(Boolean)) return source;
  const kept = <T>(parallel: readonly T[]): T[] => parallel.filter((_, i) => ok[i]);
  const { declarationOrder: order } = styleSource;
  return {
    ...source,
    ...(rawStyles === undefined ? {} : { rawStyles: kept(rawStyles) }),
    ...(stylePositions === undefined ? {} : { stylePositions: kept(stylePositions) }),
    styleSource: {
      ...styleSource,
      styles: kept(styleSource.styles),
      ...(order === undefined ? {} : { declarationOrder: { ...order, styles: kept(order.styles) } }),
    },
  };
}
