/**
 * The refusal outcome a plugin returns instead of an AST, and the upstream
 * tie-break for picking a winner when every candidate refuses.
 *
 * Upstream's `PSystemCommandFactory#createSystem` has four ways to say "this
 * source is not mine": it never returns a bare failure signal, only an
 * `AbstractDiagram` that is itself a `PSystemError`, or `null`
 * (`~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/
 * PSystemCommandFactory.java:107-165`). Per D1 (decisions.md#d1), this port's
 * `parse()` returns a `ParseRefusal` for all four rather than throwing or
 * returning `null` — `throw` is reserved for the crash path
 * (`PSystemBuilder.java:275-281`), a different outcome from a syntax refusal.
 *
 * The four refusal points, each read directly off `PSystemCommandFactory
 * #executeFewLines` / `#finalizeDiagram`:
 *
 * 1. No `Command` matched the line — `SYNTAX_ERROR "Syntax Error?"` (or the
 *    unclosed-`<style>` message, {@link getSyntaxErrorMessage}), score
 *    contribution 0 (the literal third arg to `new ErrorUml(...)`).
 *    @see PSystemCommandFactory.java:206-212
 * 2. A `Command` matched but execution failed — `EXECUTION_ERROR`, score
 *    contribution `result.getScore()`.
 *    @see PSystemCommandFactory.java:217-227
 * 3. `sys.isIncomplete()` after the pass loop — upstream returns `null`,
 *    building no `ErrorUml` at all, and the merge skips it. This port still
 *    returns a `ParseRefusal` (never `null`, per D1), with {@link NULL_SCORE},
 *    which loses to every real refusal.
 *    @see PSystemCommandFactory.java:198-199
 * 4. `sys.checkFinalError() != null` — built through
 *    `PSystemAbstractFactory#buildExecutionError`, which also passes a
 *    literal 0 as the `ErrorUml` score.
 *    @see PSystemCommandFactory.java:187-191
 *    @see PSystemAbstractFactory.java:67-72
 *
 * The `ErrorUml` score itself is exactly the constructor's third argument —
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/ErrorUml.java:52-53.
 */

import type { UmlSource } from './block-extractor.js';
import { StringLocated } from './tim/StringLocated.js';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:258 */
export const SYNTAX_ERROR_MESSAGE = 'Syntax Error?';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:256 */
export const UNCLOSED_STYLE_MESSAGE = "Unclosed <style> block: '</style>' is missing";

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:255 */
const STYLE_OPENING = '<style>';

/**
 * Refusal point 1's message (upstream 96380842043): a line that no command
 * accepts is a "Syntax Error?", except an opening `<style>` on its own line:
 * the only way for it to be refused is that nothing closes the block, the
 * lines that follow having been looked at up to the end of the diagram.
 * `equalsIgnoreCase` against an ASCII literal is a lower-case compare.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:249-259
 */
export function getSyntaxErrorMessage(line: StringLocated): string {
  if (line.getTrimmed().getString().toLowerCase() === STYLE_OPENING) return UNCLOSED_STYLE_MESSAGE;
  return SYNTAX_ERROR_MESSAGE;
}

/** {@link getSyntaxErrorMessage} of a body line held as a plain string (port-only adapter). */
export function syntaxErrorMessageOf(text: string): string {
  return getSyntaxErrorMessage(new StringLocated(text, undefined));
}

/** The four refusal points ported off `PSystemCommandFactory`; see file header. */
export type ParseRefusalKind = 'syntax' | 'execution' | 'incomplete' | 'final';

/** Where a refusal stands. */
export interface RefusedLine {
  /** 0-based document position of the offending line. */
  readonly line: number;
  /**
   * The index in `BlockUmlOk.sourceLines` of the last line the failing command consumed, where upstream's
   * `it.getTrace()` ends. `line` cannot say it: a procedure's, a loop's or an include's lines share positions. Absent
   * for a hand-built source, unless the factory frames its lines itself ({@link noiseFreeAt}).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/version/IteratorCounter2Impl.java:78-83,100-102
   */
  readonly traceIndex?: number | undefined;
  /** {@link traceIndex} counts the source `UmlSource#removeInitialNoise` leaves (`command/initial-noise.ts`). */
  readonly noiseFree?: boolean | undefined;
}

/** What {@link refusedAt} reads of a source. Absent on a hand-built one, whose interior index is its document line. */
interface LinePlaces {
  readonly linePositions?: UmlSource['linePositions'] | undefined;
  readonly traceIndexes?: UmlSource['traceIndexes'] | undefined;
}

/**
 * The {@link RefusedLine} of interior line `i` (an index into `source.lines`). A failed multi-line command names its
 * opening line `i`, and its trace ends on the last line it read, `last`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:218-227
 */
export function refusedAt(source: LinePlaces, i: number, last = i): RefusedLine {
  return { line: source.linePositions?.[i] ?? i, traceIndex: source.traceIndexes?.[last] };
}

/** The {@link RefusedLine} of a factory that walks the source `removeInitialNoise` leaves, at that list's index. */
export function noiseFreeAt(line: number, traceIndex: number): RefusedLine {
  return { line, traceIndex, noiseFree: true };
}

/** The index of the line after the start line, in the whole list. */
const FINAL_TRACE_INDEX = 1;

/**
 * Where a `checkFinalError` message is reported: the pass loop leaves the iterator just past the start line
 * (`it = source.iterator2(); it.next();`), so `finalizeDiagram`'s `it.next()` reads the line after it, whatever that
 * is (a hoisted `skinparam`, which no interior index names).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:165-171,187-191
 */
export function finalRefusedAt(source: LinePlaces): RefusedLine {
  return { ...refusedAt(source, 0), traceIndex: source.traceIndexes === undefined ? undefined : FINAL_TRACE_INDEX };
}

/**
 * A plugin's "not mine" outcome. `refused: true` is the discriminant — no
 * engine AST carries this field, so a `ParseRefusal` narrows out of a
 * `AST | ParseRefusal` union without a cast, and callers must never
 * discriminate on the ABSENCE of a field instead.
 */
export interface ParseRefusal extends RefusedLine {
  readonly refused: true;
  readonly kind: ParseRefusalKind;
  /**
   * The engine's own count of the lines it read, at its own scale (some count the failing line, some do not). It ranks
   * a refusal only where there is no {@link RefusedLine.traceIndex}: {@link refusalScore}.
   */
  readonly consumed: number;
  readonly message: string;
  /** Upstream's per-command score contribution; see file header for its value per kind. */
  readonly commandScore: number;
  /**
   * What a command threw (`CommandExecutionResult#getRootCause`), for whoever debugs the refusal: no page draws it.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:224-226
   */
  readonly rootCause?: Error;
}

/**
 * Builds a {@link ParseRefusal} at a {@link RefusedLine}, or at a bare
 * document position. `commandScore` defaults to 0 because three of
 * the four upstream refusal points never carry a nonzero score component —
 * only the execution-failure point (`PSystemCommandFactory.java:222`,
 * `result.getScore()`) does, and its caller passes it explicitly. A bare
 * position has no {@link RefusedLine.traceIndex}, so {@link refusalScore} ranks
 * it by `consumed`: for a hand-built source, or a refusal that never owns a page.
 */
export function refuse(
  kind: ParseRefusalKind,
  at: number | RefusedLine,
  consumed: number,
  message: string,
  commandScore = 0,
): ParseRefusal {
  return { refused: true, kind, ...(typeof at === 'number' ? { line: at } : at), consumed, message, commandScore };
}

/**
 * The `commandScore` of a factory that returns `null`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemErrorUtils.java:120-121
 */
export const NULL_SCORE = Number.NEGATIVE_INFINITY;

/**
 * A factory's `createSystem` returning `null`: not its source at all.
 * Upstream adds that `null` to the error list and `PSystemErrorUtils#merge`
 * skips it (`if (system == null) continue;`, PSystemErrorUtils.java:120-121),
 * so it can never own the error page. The registry merges `ParseRefusal`s
 * only; a `commandScore` of {@link NULL_SCORE} makes this one lose to every real
 * refusal (`mergeRefusals` keeps the first maximum, so a later finite score
 * always replaces it). Returned by `PSystemSingleLineFactory` (java:75-76)
 * and `PSystemWelcomeFactory` (java:55); the dispatcher's empty test tells it
 * apart by identity (`dispatcher.ts#isEmptyDescription`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemErrorUtils.java:120-121
 */
export const NULL_SYSTEM: ParseRefusal = refuse('incomplete', 0, 0, '', NULL_SCORE);

/**
 * `trace.size() * 10 + singleError.score()`: the trace ends at {@link RefusedLine.traceIndex}. A hand-built source has
 * none, so its `consumed` stands in.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemError.java:295-298
 */
export function refusalScore(r: ParseRefusal): number {
  const traceSize = r.traceIndex === undefined ? r.consumed : r.traceIndex + 1;
  return traceSize * 10 + r.commandScore;
}

/**
 * When every candidate refuses, the one that got furthest owns the error
 * page: the maximum by {@link refusalScore}, first-wins on an exact tie
 * (`result.score() < err.score()` is a strict `<`, so a later equal score
 * never replaces the earlier one).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemErrorUtils.java:140-147
 *
 * Throws on an empty array, mirroring `PSystemErrorUtils.merge`'s
 * `IllegalStateException` when handed zero candidates.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemErrorUtils.java:112-114
 */
export function mergeRefusals(rs: readonly ParseRefusal[]): ParseRefusal {
  if (rs.length === 0) {
    throw new Error('mergeRefusals: no refusal to merge');
  }

  let result: ParseRefusal | undefined;
  for (const r of rs) {
    if (result === undefined || refusalScore(result) < refusalScore(r)) result = r;
  }
  return result!;
}

/**
 * Narrows a `parse()` result to the refusal arm. Moved here from
 * `dispatcher.ts` (cdd8 T1a, file cap), which still re-exports it.
 *
 * The registry erases each plugin's AST type parameter to `unknown`, so at the
 * pipeline's call sites `AST | ParseRefusal` collapses to `unknown` and a
 * plain discriminant check does not typecheck. This is the same structural
 * `in` narrowing `core/annotations/of-ast.ts#annotationsOf` uses, and for the same reason:
 * the value is THIS pipeline's own trusted `parse()` output, not external
 * input, so it is a stage boundary rather than a validation boundary.
 *
 * `refused` is the discriminant because no engine AST carries that field (T1);
 * absence of a field is never the test.
 */
export function parseRefusalOf(parsed: unknown): ParseRefusal | undefined {
  if (typeof parsed !== 'object' || parsed === null) return undefined;
  return 'refused' in parsed ? (parsed as ParseRefusal) : undefined;
}
