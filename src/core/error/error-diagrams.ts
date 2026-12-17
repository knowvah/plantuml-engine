/**
 * Error diagrams — upstream's `BlockUml#getDiagram`. Extracted from
 * `src/index.ts` (mission A5 / T4), which sits at the repo's 500-line hook cap.
 *
 * PlantUML never throws at its caller: a malformed document still produces an
 * SVG. What used to sit here (a homegrown 400x80 red box reading "PlantUML
 * error: <toString of whatever was thrown>") is replaced by the faithful
 * render — the Welcome block for a short source, the version banner, `[From
 * string (line N) ]`, the source listing with the offending line waved in red,
 * and the message.
 *
 * {@link noValidStartSvg} is the one image here that is not a `PSystemError`
 * page: the string API's no-valid-start image for a source with no closed
 * `@start…@end` block (`SourceStringReader.java:174-177`, `:272-277`).
 *
 * None of these are exported from `src/index.ts`; they are internal to the
 * render pipeline, so the move changes no public surface.
 */
import type { PreprocessorFailure } from '../preprocessor.js';
import type { BlockUmlOk } from '../BlockUmlBuilder.js';
import { upstreamTypeOf, type DiagramType } from '../block-extractor.js';
import { DiagramType as UpstreamDiagramType, findStartTypes, humanReadableName } from '../diagram-type-set.js';
import type { StringMeasurer } from '../measurer.js';
import { StringLocated } from '../tim/StringLocated.js';
import { loadInternal } from '../uml-source-lines.js';
import { readLines } from '../tim/ReadLineReader.js';
import { getDefaultMeasurer } from '../render-options.js';
import type { RenderOptions } from '../render-options.js';
import { sourceDescriptionOf } from '../internal-render-options.js';
import { ErrorUml } from './ErrorUml.js';
import { PSystemErrorEmpty } from './PSystemErrorEmpty.js';
import { PSystemErrorPreprocessor } from './PSystemErrorPreprocessor.js';
import { PSystemErrorV2 } from './PSystemErrorV2.js';
import { umlSourceOf } from './UmlSource.js';
import { renderPSystemError } from './error-renderer.js';
import { GraphicStrings } from '../klimt/shape/GraphicStrings.js';
import { ClockwiseTopRightBottomLeft } from '../klimt/geom/ClockwiseTopRightBottomLeft.js';
import { ColorMapper } from '../klimt/color/ColorMapper.js';
import { builderBackcolor, exportTo, stringBounderFor } from '../UgDiagram.js';

/** The measurer the error diagram lays its text out with. */
function errorMeasurer(options?: RenderOptions): StringMeasurer {
  return options?.measurer ?? getDefaultMeasurer();
}

/**
 * A preprocessor (TIM) failure: an orphan `!endif`, an unknown function, an
 * unresolvable include. The trace is the lines the interpreter really executed
 * — through includes, loops and macro bodies — with the message already marked
 * on its last line.
 *
 * The `UmlSource` is `BlockUml#data` (the interpreter's OUTPUT plus the error
 * line), not the raw block: `new PSystemErrorPreprocessor(data, …)`
 * (BlockUml.java:195-196) wraps it as `UmlSource.create(input, <starts a
 * sequence diagram>)` (PSystemErrorPreprocessor.java:48-51), and the Welcome
 * block counts those lines (PSystemError.java:261-262).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/BlockUml.java:195-196
 */
export function preprocessorErrorSvg(failure: PreprocessorFailure, options?: RenderOptions): string {
  const system = new PSystemErrorPreprocessor(preprocessorUmlSource(failure.data), failure.trace);
  return renderPSystemError(system, errorMeasurer(options));
}

/**
 * `UmlSource.create(input, checkEndingBackslash)` over `BlockUml#data`, the
 * flag being whether the first line starts a sequence diagram
 * (PSystemErrorPreprocessor.java:50-51). Only the lines' text is read
 * (`getTotalLineCount`, `containsIgnoreCase`), so the joined lines carry no
 * location.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/UmlSource.java:120-156
 */
function preprocessorUmlSource(data: readonly StringLocated[]): readonly StringLocated[] {
  const first = data[0]?.getString();
  const checkEndingBackslash = first !== undefined && findStartTypes(first).has(UpstreamDiagramType.SEQUENCE);
  return loadInternal(
    data.map((s) => s.getString()),
    checkEndingBackslash,
  ).map((s) => new StringLocated(s, undefined));
}

/**
 * A failure AFTER preprocessing (parse, layout or render). This port has no
 * per-line parser trace to hand over — upstream's parsers report the line they
 * choked on — so the listing is the diagram's own source and the message is
 * attributed to its last line.
 */
/**
 * A diagram REFUSED by its own engine, as distinct from a crash.
 *
 * Upstream's engines abort by returning `CommandExecutionResult.error(...)`,
 * and the surrounding machinery builds a `PSystemError` that knows WHICH line
 * was refused and WHICH diagram type was assumed. A bare `Error` reaching
 * {@link errorSvg} loses both: the message lands on the source's last line and
 * carries no type. This carries them, so a refusal renders where the jar
 * renders it.
 *
 * `line` is 0-indexed into the source as {@link errorSvg} reads it — the same
 * indexing `ParseState.currentLine` uses.
 */
export class DiagramRefusal extends Error {
  constructor(
    message: string,
    readonly line: number | undefined,
    readonly assumedDiagramType: string | undefined,
  ) {
    super(message);
    this.name = 'DiagramRefusal';
  }
}

/**
 * Index in `trace` of the entry whose OWN location is the refused line.
 * `refusalLine` is a 0-based document-absolute position, `trace` the
 * `@start..@end` slice, so a front-matter header shifts the two apart:
 * the entry is found by `getLocation().getPosition()`, as upstream prints the
 * offending `StringLocated`'s own location (`lineLocation.getPosition() + 1`).
 * Falls back to the last line when nothing matches.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemError.java:239
 */
function refusedIndex(trace: readonly StringLocated[], refusalLine: number | undefined): number {
  const found = refusalLine === undefined ? -1 : trace.findIndex((s) => s.getLocation()?.getPosition() === refusalLine);
  return found === -1 ? trace.length - 1 : found;
}

export function errorSvg(source: string, err: unknown, options?: RenderOptions): string {
  // The last-resort handler: it runs on input already known to be broken -- up
  // to and including a caller who passed something that is not a string at all
  // (`renderAll(null)`, pinned by tests/integration/index.test.ts). A throw
  // from HERE escapes render(), which is the one thing this path exists to
  // prevent, so it does not trust its own argument.
  const input: readonly StringLocated[] = readLines(
    typeof source === 'string' ? source : '',
    sourceDescriptionOf(options),
  );
  const trace = umlSourceOf(input);
  // A refusal names its own line; anything else lands on the last one. The
  // LISTING is cut at the same point, because upstream prints the executed
  // source "up to and including the offending line" -- attributing to line N
  // while listing past it would show source the diagram never reached.
  const refusal = err instanceof DiagramRefusal ? err : undefined;
  const at = refusedIndex(trace, refusal?.line);
  const listing = trace.slice(0, at + 1);
  const error = new ErrorUml('EXECUTION_ERROR', errorMessage(err), 0, trace[at], refusal?.assumedDiagramType);
  const system =
    trace.length === 0 ? new PSystemErrorEmpty(trace, trace, error) : new PSystemErrorV2(trace, listing, error, err);
  return renderPSystemError(system, errorMeasurer(options));
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/SourceStringReader.java:266-267 */
const NO_VALID_START_MESSAGE = 'No valid @start/@end found, please check the version';

/** The `"@start"` of `"@start" + unclosedDiagramType + " without @end" + unclosedDiagramType`.
 *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/SourceStringReader.java:269 */
const START_PREFIX = '@start';

/** The `" without @end"` of `"@start" + unclosedDiagramType + " without @end" + unclosedDiagramType`.
 *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/SourceStringReader.java:269 */
const WITHOUT_END = ' without @end';

/** `new FileFormatOption(FileFormat.SVG)` passes `useRedForError = false`.
 *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/FileFormatOption.java:74-77 */
const USE_RED_FOR_ERROR = false;

/**
 * Why no diagram was found: the missing end line when the source opened a block
 * (say `@startchart`) and never closed it, else the version hint.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/SourceStringReader.java:265-270
 */
export function getNoValidStartMessage(unclosedDiagramType: string | undefined): string {
  if (unclosedDiagramType === undefined) return NO_VALID_START_MESSAGE;
  return `${START_PREFIX}${unclosedDiagramType}${WITHOUT_END}${unclosedDiagramType}`;
}

/**
 * Nothing to draw: the document has no closed `@start…@end` block. The library
 * string API draws an error image, not a `PSystemError` page (no banner, no
 * listing): `GraphicStrings.createForError` through `TextBlockExporter.builder(
 * error, fileFormatOption, false).build().exportTo(os)`, whose Builder defaults
 * are the block's own backcolor, no margin, no scale, the identity colour
 * mapper and no handwriting (TextBlockExporter.java:549-573). It is not a
 * `PSystemError`, so it does not notify the error-page observer.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/SourceStringReader.java:174-177, :272-277
 */
export function noValidStartSvg(unclosedDiagramType: string | undefined, options?: RenderOptions): string {
  const measurer = errorMeasurer(options);
  const textBlock = GraphicStrings.createForError([getNoValidStartMessage(unclosedDiagramType)], USE_RED_FOR_ERROR);
  const exporter = {
    textBlock,
    backcolor: builderBackcolor(textBlock),
    margin: ClockwiseTopRightBottomLeft.none(),
    scale: undefined,
    colorMapper: ColorMapper.IDENTITY,
    isHandwritten: false,
  };
  return exportTo(exporter, stringBounderFor(measurer), measurer);
}

/**
 * The block parsed, ran, and said nothing -- upstream's *Empty description*,
 * raised by `PSystemCommandFactory#createSystem` before any command runs. The
 * assumed type is the FIRST factory the `@start` line selects: for `@startuml`
 * that is `SequenceDiagramFactory` (every legacy factory raises the same empty
 * error, and `PSystemErrorUtils#merge` keeps the first of the equal-scoring
 * ones) -- jar-verified, `Empty description (Assumed diagram type: sequence)`.
 * For a typed block (`@startjson`, ...) it is that block's own type.
 * The listing is the trace: the `@start` line and the line after it, waved.
 * @see ~/git/plantuml/.../command/PSystemAbstractFactory.java#buildEmptyError
 */
export function emptySvg(block: BlockUmlOk, options?: RenderOptions): string {
  const startLine = block.rawSource[0]!;
  // `getDiagramType()`'s human-readable name, not this port's routing key (`chen` prints `chen_eer`,
  // `packetdiag` prints `packet`). @see PSystemAbstractFactory.java:59-65, DiagramType.java:298-302
  const assumed =
    block.suffix === 'uml' ? UML_EMPTY_ASSUMED_TYPE : humanReadableName(upstreamTypeOf(block.source.type));
  const error = new ErrorUml('SYNTAX_ERROR', EMPTY_DESCRIPTION, 0, startLine, assumed);
  // The trace is the start line and the line after it: `if (it.hasNext()) it.next();` before
  // `buildEmptyError(source, startLine, it.getTrace(), ...)`. @see PSystemCommandFactory.java:117-121
  const trace = block.rawSource.slice(0, EMPTY_TRACE_LINES);
  const system = new PSystemErrorEmpty(block.rawSource, trace, error);
  return renderPSystemError(system, errorMeasurer(options));
}

/** @see ~/git/plantuml/.../command/PSystemAbstractFactory.java#EMPTY_DESCRIPTION */
const EMPTY_DESCRIPTION = 'Empty description';

/** The first factory `@startuml` selects -- see {@link emptySvg}. */
const UML_EMPTY_ASSUMED_TYPE: DiagramType = 'sequence';

/** `it.next()` for the start line, then once more. @see PSystemCommandFactory.java:112, 118-119 */
const EMPTY_TRACE_LINES = 2;

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
