/**
 * `BlockUmlBuilder` -- the document -> blocks stage, and the reason it runs
 * BEFORE the preprocessor.
 *
 * Upstream's reader chain (`BlockUmlBuilder.java:91-100`) is
 *
 *     ReadLineReader -> UncommentReadLine -> preproc2.Preprocessor -> the loop
 *
 * and `preproc2.Preprocessor` is NOT the TIM preprocessor: it applies only
 * `ReadFilterAddConfig` (the CLI's `--theme` and `-config` lines, here those of
 * `RenderOptions.theme` -- `tim/ReadFilterAddConfig.ts`) and
 * `ReadFilterMergeLines` (backslash continuation -- `tim/ReadFilterMergeLines.ts`),
 * in that order and BEFORE the split, at `Preprocessor.java:50-54`'s chain
 * position. So `@start` / `@end` are detected on NEAR-RAW (merged) lines, where
 * a conditional structurally CANNOT swallow them. TIM (`TContext`, `!ifdef`,
 * ...) runs afterwards, per block, over that block's own lines -- `BlockUml`'s
 * constructor, which hands them to `TimLoader#load`.
 *
 * plantuml-engine had this inverted (TIM over the whole document, then split), and
 * the inversion is load-bearing, not cosmetic: an unclosed `!ifdef` ate the
 * `@enduml`, no block survived, and a document the jar renders (forum.plantuml.
 * net/6808 -- pdiff `buveco-86-tibo673`) came out as the Welcome screen. This
 * module restores upstream's order.
 *
 * Consequences worth naming, all of them upstream's behavior:
 *  - the split sees COMMENTS (TIM strips them later, per block), so a line that
 *    reads `@enduml` inside a `/' ... '/` block comment closes the block, as it
 *    does in the jar;
 *  - each block gets its OWN `TContext`, so an unclosed conditional in one block
 *    cannot leak into the next;
 *  - lines OUTSIDE any block are not preprocessed at all -- upstream's loop
 *    collects nothing until a `@start` directive.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUmlBuilder.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUml.java
 */

import { finalizeBlock } from './block-extractor.js';
import type { UmlSource } from './block-extractor.js';
import { preprocessLinesOrError } from './preprocessor.js';
import type { PreprocessOptions, PreprocessorFailure, PreprocessorResult } from './preprocessor.js';
import {
  isEndDirective,
  isExit,
  isPauseDirective,
  isStartDirective,
  isUnpauseDirective,
  possibleAppend,
} from './tim/StartUtils.js';
import { readLines } from './tim/ReadLineReader.js';
import { addConfigLines } from './tim/ReadFilterAddConfig.js';
import { mergeEndingBackslashLines } from './tim/ReadFilterMergeLines.js';
import { javaTrim } from './java-number-format.js';
import { StringLocated } from './tim/StringLocated.js';
import { callerPositionOf, topLinePositionOf } from './tim/TopLineLocation.js';

/** The `@start<suffix>` word, lowercased -- `uml`, `json`, `mindmap`, ... */
function startSuffix(line: string): string {
  return RE_START_SUFFIX.exec(line)?.[1]?.toLowerCase() ?? '';
}

/**
 * Which word follows `@start`. Upstream reads it character by character
 * (`DiagramType#getTypes`), so `@startuml(id=X)` and `@startjcckit(800,600)` are
 * a `uml` and a `jcckit` block -- the trailing junk is the block's argument, not
 * part of the keyword.
 * @see ~/git/plantuml/.../core/DiagramType.java#getTypes
 */
const RE_START_SUFFIX = /^\s*[@\\]start(\w+)/i;

/**
 * The diagram type of a start line: `uml` for `@startuml`, `chart` for
 * `\startchart foo.png`. Case-sensitive and NOT lowercased, unlike
 * {@link RE_START_SUFFIX}: the jar prints `@startUML without @endUML`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUmlBuilder.java:68-69
 */
const START_TYPE = /^[@\\]start(\w+)/;

/**
 * One `@start...@end` block, still RAW -- upstream's `BlockUml#rawSource`.
 * Exported so a caller that needs to prefetch each block's `!include`s
 * SEPARATELY (`renderAll`'s per-block include isolation, `src/index.ts`) can
 * split the document without also running the (store-dependent) preprocessor.
 */
export interface RawBlock {
  readonly suffix: string;
  /** `@start` line, interior, `@end` line -- the block's own lines, unprocessed. */
  readonly lines: readonly StringLocated[];
  /** The lines of the YAML header, separators excluded (`getYamlHeader`): what Python reads as `puml.metadata`. */
  readonly yamlHeader: readonly StringLocated[];
}

interface BlockUmlBase {
  readonly suffix: string;
  /** The block's raw lines, `@start` and `@end` included (`BlockUml#rawSource`). */
  readonly rawSource: readonly StringLocated[];
}

/** A block the interpreter ran over cleanly. */
export interface BlockUmlOk extends BlockUmlBase {
  readonly ok: true;
  /** The preprocessed interior, typed -- upstream's `BlockUml#data`. */
  readonly source: UmlSource;
  /** The interpreter's other output for THIS block: theme, styles, skinparam. */
  readonly preprocessed: PreprocessorResult;
  /**
   * Upstream's `UmlSource#source` -- `BlockUml#data` as
   * `PSystemBuilder#createPSystem` loads it: the `@start` line first, the `@end`
   * line last unless a conditional swallowed it. See
   * `uml-source-lines.ts#umlSourceLines`.
   */
  readonly sourceLines: readonly StringLocated[];
  /** {@link sourceLines}' text, which `UmlSource#seed()` hashes (`UmlSource.java:222-234`). */
  readonly seedSource: readonly string[];
}

/** A block whose interpretation failed -- upstream's `preprocessorError` flag. */
export interface BlockUmlErr extends BlockUmlBase {
  readonly ok: false;
  readonly failure: PreprocessorFailure;
}

export type BlockUml = BlockUmlOk | BlockUmlErr;

/**
 * `@append <text>` while paused: the remainder joins the block, the directive
 * does not. Upstream reaches `current.add(append)` with `current` possibly
 * null — a `@pause` before any `@start` NPEs there. This port cannot throw out
 * of block extraction, so the caller guards on `current` instead; the guarded
 * case is upstream's crash, not upstream's behaviour.
 * @see ~/git/plantuml/.../BlockUmlBuilder.java:115-120
 */
function appendWhilePaused(current: StringLocated[], s: StringLocated): void {
  const text = possibleAppend(s.getString());
  if (text === undefined) return;
  current.push(new StringLocated(text, s.getLocation(), s.getType(), s.getPreprocessorError()));
}

/** What upstream's `BlockUmlBuilder` constructor leaves behind: its blocks and
 *  the type of the block it found open at EOF. `blocks` is read-only, as
 *  `getBlockUmls()` returns `MyCollections.unmodifiableList(blocks)`
 *  (BlockUmlBuilder.java:153-155). */
export interface BlockUmlBuilderResult {
  readonly blocks: readonly BlockUml[];
  /** `null` upstream -> `undefined`: no block was left open at EOF. Case kept (`UML` in `@startUML`). */
  readonly unclosedDiagramType: string | undefined;
  /** Port-only (#427): the position, from 0, of the `@start` line of that block. */
  readonly unclosedPosition: number | undefined;
}

/**
 * Read a document, split it into `@start...@end` blocks, and run the
 * preprocessor over each block on its own; also report the type of a block
 * left open at EOF, which `SourceStringReader#getNoValidStartMessage` names.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUmlBuilder.java#getBlockUmls
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUmlBuilder.java#getUnclosedDiagramType
 */
export function readBlockUmls(source: string, options?: PreprocessOptions): BlockUmlBuilderResult {
  const split = splitSource(source, options);
  return {
    blocks: split.blocks.map((raw) => buildBlockUml(raw, options)),
    unclosedDiagramType: split.unclosedDiagramType,
    unclosedPosition: split.unclosedPosition,
  };
}

/**
 * Read a document, split it into `@start...@end` blocks, and run the
 * preprocessor over each block on its own.
 *
 * A block left unclosed at EOF is DISCARDED, as upstream's loop discards it (it
 * only ever appends a block on an `@end` directive); only its TYPE is kept,
 * which {@link readBlockUmls} reports. The jar's apparent tolerance of an
 * unclosed block lives in its CLI (`Pipe#readSingleDiagram` synthesizes the
 * missing `@end`), not in the library.
 */
export function buildBlockUmls(source: string, options?: PreprocessOptions): BlockUml[] {
  return [...readBlockUmls(source, options).blocks];
}

/**
 * Split `source` into its `@start...@end` blocks WITHOUT running the
 * preprocessor -- the split half of {@link buildBlockUmls}, on its own so a
 * caller can prefetch each block's own `!include`s before preprocessing it
 * (`renderAll`'s per-block include isolation; without this, preprocessing a
 * block whose includes are not yet in the store fails with an unresolved-path
 * error rather than the one the fetch itself produced). The blocks hold
 * `options.config`'s lines already, so {@link buildBlockUml} adds none.
 */
export function rawBlocksOf(source: string, options?: SplitOptions): RawBlock[] {
  return [...splitSource(source, options).blocks];
}

/** One block as its author wrote it, and with the config lines in it. */
export interface ConfiguredBlock {
  readonly written: RawBlock;
  readonly configured: () => RawBlock;
}

/**
 * Every block of `source`, with and without the lines of `configOf`, which add no block. `configOf` runs on the first
 * `configured()`, once unless it throws: what it throws is then the failure of the block that asked.
 */
// Code review: written and configured blocks are paired by index, but config lines go in before backslash merging, so a
// `@start...\` line can split them differently. Revisit if a themed renderAll drops or mispairs a block.
export function configuredBlocksOf(source: string, configOf: () => readonly string[]): ConfiguredBlock[] {
  const blocks = rawBlocksOf(source);
  const configure = (): readonly RawBlock[] => {
    const config = configOf();
    return config.length === 0 ? blocks : rawBlocksOf(source, { config });
  };
  let configured: readonly RawBlock[] | undefined;
  return blocks.map((written, index) => ({ written, configured: () => (configured ??= configure())[index]! }));
}

/** What the split reads: the label of every line (omitted -> `"string"`), and the config lines. */
type SplitOptions = Pick<PreprocessOptions, 'sourceDescription' | 'config'>;

/** `ReadLineReader -> ReadFilterAddConfig -> ReadFilterMergeLines -> the loop` (see the file header). */
function splitSource(source: string, options: SplitOptions | undefined): RawSplit {
  const lines = readLines(source, options?.sourceDescription);
  return splitRawBlocks(mergeEndingBackslashLines(addConfigLines(lines, options?.config ?? [])));
}

/**
 * The type of the block the input ended inside, or `undefined`: "The input
 * ended inside a block: remember its type to name the missing end line".
 * `current.get(0)` is the `@start` line (the loop adds it before any pause).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUmlBuilder.java:142-147
 */
function unclosedDiagramTypeOf(current: readonly StringLocated[] | undefined): string | undefined {
  if (current === undefined || current.length === 0) return undefined;
  return START_TYPE.exec(javaTrim(current[0]!.getString()))?.[1];
}

/** {@link splitRawBlocks}' output: the closed blocks, and the type of the one left open. */
interface RawSplit {
  readonly blocks: readonly RawBlock[];
  readonly unclosedDiagramType: string | undefined;
  readonly unclosedPosition: number | undefined;
}

/**
 * Upstream's reader loop, verbatim in shape AND in statement order: open a
 * block on a `@start` directive, accumulate every line into it, close it on an
 * `@end` directive — with the pause family layered in exactly where upstream
 * layers it (`BlockUmlBuilder.java:100-134`).
 *
 * The order of the four tests is load-bearing and is why they are written as
 * four separate `if`s rather than a chain:
 *
 *   - `@pause` sets `paused` BEFORE the accumulate test, so the `@pause` line
 *     itself is not part of the block;
 *   - `@unpause` clears it AFTER, so the `@unpause` line is not either;
 *   - `@end` while paused IS added, by its own explicit `if (paused)`;
 *   - `!exit` pauses exactly as `@pause` does — upstream gives them the same
 *     two-line body.
 *
 * While paused, only an `@append <text>` line contributes, and it contributes
 * the remainder rather than itself.
 *
 * ONE DELIBERATE DIVERGENCE: upstream also calls `reader.setPaused(...)`,
 * which suppresses `!include` processing in the includer while paused. This
 * port's include resolution is a separate seam that never sees this loop, so
 * a paused `!include` is still resolved here and is not in the jar. No corpus
 * fixture pairs `@pause` with `!include`; recorded rather than guessed at.
 *
 * @see ~/git/plantuml/.../BlockUmlBuilder.java#include
 */
function splitRawBlocks(lines: readonly StringLocated[]): RawSplit {
  const blocks: RawBlock[] = [];
  let current: StringLocated[] | undefined;
  let suffix = '';
  let paused = false;

  for (const s of lines) {
    const line = s.getString();
    if (isStartDirective(line)) {
      current = [];
      suffix = startSuffix(line);
      paused = false;
    }
    if (isPauseDirective(line) || isExit(line)) paused = true;

    if (current !== undefined && !paused) current.push(s);
    else if (paused && current !== undefined) appendWhilePaused(current, s);

    if (isUnpauseDirective(line)) paused = false;

    if (isEndDirective(line) && current !== undefined) {
      if (paused) current.push(s);
      blocks.push({ suffix, lines: removeYamlHeader(current), yamlHeader: getYamlHeader(current) });
      current = undefined;
      paused = false;
    }
  }
  // #lizard forgives(cyclomatic_complexity) -- pre-existing CCN 13: upstream's one reader loop, not split
  // (CLAUDE.md "Do not refactor while porting"). Kept at the function's end, where a later nested closure
  // cannot reset it (.agent-notes/N16-lizard-forgive-nested-closures.md).
  const unclosedDiagramType = unclosedDiagramTypeOf(current);
  const unclosedPosition = unclosedDiagramType === undefined ? undefined : current?.[0]?.getLocation()?.getPosition();
  return { blocks, unclosedDiagramType, unclosedPosition };
}

/** `---`, exactly (no trim). @see ReadLineWithYamlHeader.java:90-92 */
const YAML_SEPARATOR = '---';

/**
 * The index of the closing `---` of the header that follows the first line, or -1.
 * @see ~/git/plantuml/.../preproc/ReadLineWithYamlHeader.java:119-126
 */
function yamlHeaderEnd(input: readonly StringLocated[]): number {
  if (input.length > 1 && input[1]!.getString() === YAML_SEPARATOR)
    for (let i = 2; i < input.length; i++) if (input[i]!.getString() === YAML_SEPARATOR) return i;
  return -1;
}

/**
 * The lines of the YAML header of a diagram (between the two `---` lines that
 * follow the `@start` line, separators excluded), or an empty list.
 *
 * Upstream's `BlockUml` constructor hands it to `TimLoader#setYamlHeader`
 * (`BlockUml.java:145-155`), whose one reader is the Python preprocessor
 * (`TContext#parseYamlHeader`, TContext.java:431-453): `buildBlockUml` does the same.
 * @see ~/git/plantuml/.../preproc/ReadLineWithYamlHeader.java:98-107
 */
export function getYamlHeader(input: readonly StringLocated[]): StringLocated[] {
  const end = yamlHeaderEnd(input);
  if (end === -1) return [];
  return input.slice(2, end);
}

/**
 * A `---` ... `---` header on the lines right after `@start` is dropped; the
 * first line is kept. No closing separator (or no `---` at index 1) leaves the
 * block untouched. `BlockUml`'s constructor applies this to its `rawSource`
 * (`BlockUml.java:144`), i.e. before TIM sees the block.
 * @see ~/git/plantuml/.../preproc/ReadLineWithYamlHeader.java:109-117
 */
function removeYamlHeader(input: StringLocated[]): StringLocated[] {
  const end = yamlHeaderEnd(input);
  if (end === -1) return input;
  return [input[0]!, ...input.slice(end + 1)];
}

/**
 * @see ~/git/plantuml/.../BlockUml.java#BlockUml -- the `TimLoader` branch.
 * Exported alongside {@link rawBlocksOf} for `renderAll`'s per-block include
 * isolation: build ONE already-split {@link RawBlock} once its own
 * `IncludeStore` is ready, rather than re-splitting the whole document.
 */
export function buildBlockUml(raw: RawBlock, options?: PreprocessOptions): BlockUml {
  // upstream: `timLoader.setYamlHeader(yamlHeader)` before `timLoader.load(rawSource)` (BlockUml.java:152-155)
  const outcome = preprocessLinesOrError(raw.lines, undefined, { ...options, yamlHeader: raw.yamlHeader });
  if (!outcome.ok) return { ok: false, suffix: raw.suffix, rawSource: raw.lines, failure: outcome.failure };

  const { sourceLines, lines, linePositions, traceIndexes } = outcome.result;
  const interior = interiorBounds(lines);
  const source = finalizeBlock(
    raw.suffix,
    lines.slice(...interior),
    linePositions.slice(...interior),
    traceIndexes.slice(...interior),
  );
  const topLinePositions = (source.traceIndexes ?? []).map((index) => topLinePositionOf(sourceLines[index]));
  const callerPositions = (source.traceIndexes ?? []).map((index) => callerPositionOf(sourceLines[index]));
  return {
    ok: true,
    suffix: raw.suffix,
    rawSource: raw.lines,
    source: { ...source, topLinePositions, callerPositions },
    preprocessed: outcome.result,
    sourceLines,
    seedSource: sourceLines.map((s) => s.getString()),
  };
}

/**
 * The interpreter runs over the WHOLE block, `@start` / `@end` lines included
 * (upstream: `timLoader.load(this.rawSource)`, and they survive into
 * `BlockUml#data` -- `PSystemBuilder` reads `data.get(0)` to type the diagram,
 * and the command iterator stops at the `@end`). This port's `UmlSource` carries
 * the interior alone, so the two directives are dropped here, by these `slice` bounds.
 *
 * The `@end` may legitimately be MISSING from the result: an unclosed `!ifdef`
 * inside the block swallows it (`buveco-86-tibo673`). Upstream's iterator simply
 * runs out of lines in that case; so does this slice.
 */
function interiorBounds(lines: readonly string[]): readonly [number, number] {
  let from = 0;
  let to = lines.length;
  if (from < to && isStartDirective(lines[from]!)) from++;
  if (to > from && isEndDirective(lines[to - 1]!)) to--;
  return [from, to];
}

/**
 * "The diagram says nothing" -- upstream's `UmlSource#isEmpty`, the test
 * `PSystemCommandFactory#createSystem` makes before it builds anything
 * (`buildEmptyError`: *Empty description*).
 *
 * Upstream tests the block's post-TIM lines for a single non-blank,
 * non-comment line. This port's preprocessor has already dropped blanks and
 * comments, and has additionally CONSUMED `skinparam` lines and `<style>`
 * blocks into `PreprocessorResult` (upstream leaves those in the line stream
 * and its command layer eats them) -- so those two are checked here as well.
 * `@startuml` + `skinparam handwritten true` + `@enduml` is NOT empty upstream,
 * and must not be empty here.
 *
 * @see ~/git/plantuml/.../core/UmlSource.java#isEmpty
 * @see ~/git/plantuml/.../command/PSystemCommandFactory.java#createSystem
 */
export function isBlockEmpty(block: BlockUmlOk): boolean {
  return (
    block.source.lines.length === 0 && block.preprocessed.styles.length === 0 && block.preprocessed.skinparam.size === 0
  );
}
