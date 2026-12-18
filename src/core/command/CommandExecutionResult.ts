/**
 * CommandExecutionResult — the ok/error outcome every command returns.
 *
 * SI1/T10 closure pull — full port (15/15 members; `errorAt` and `getErrorLocation` came with clst T2). TS adaptations,
 * each at its member: `AbstractDiagram` is an ADR-2 opaque brand (the
 * `core/` diagram stack is unported); `getStackTrace` derives its lines
 * from `Error#stack` (no `StackTraceElement` in JS).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandExecutionResult.java:44
 */

import type { StringLocated } from '../tim/StringLocated.js';

/**
 * AbstractDiagram — ADR-2 opaque brand for `core/AbstractDiagram.java`
 * (the diagram-stack root type). `CommandExecutionResult` only STORES
 * and RETURNS one (`abel/LinkConstraint.ts`-stub precedent); the real
 * class lands with the diagram-stack port, which should move this to
 * `src/core/code/AbstractDiagram.ts` and widen it there.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/AbstractDiagram.java
 */
export interface AbstractDiagram {
  /** TS-only nominal brand; never assigned. No member is consumed. */
  readonly __abstractDiagramBrand?: never;
}

export class CommandExecutionResult {
  /** Fields, upstream order. @see command/CommandExecutionResult.java:46-51 */
  private readonly error: string | undefined;
  private readonly newDiagramField: AbstractDiagram | undefined;
  private readonly debugLines: readonly string[] | undefined;
  private readonly score: number;
  private readonly rootCause: Error | undefined;
  private readonly errorLocation: StringLocated | undefined;

  /** Both private constructors (:53-66) — construct via the static factories.
   * Java field `newDiagram` collides with the static factory
   * `newDiagram(...)` on a TS class (statics and fields share the
   * declaration space seen by tooling only — the real conflict is the
   * private field vs the instance-independent name in this port's
   * lint), renamed `newDiagramField` (T5 `staticFlag` precedent). */
  private constructor(
    newDiagram: AbstractDiagram | undefined,
    error: string | undefined,
    score: number,
    rootCause: Error | undefined,
    errorLocation?: StringLocated,
  ) {
    this.errorLocation = errorLocation;
    this.error = error;
    this.rootCause = rootCause;
    this.newDiagramField = newDiagram;
    this.debugLines = rootCause === undefined ? undefined : CommandExecutionResult.getStackTrace(rootCause);
    this.score = score;
  }

  /** @see command/CommandExecutionResult.java:68-70 */
  withDiagram(newDiagram: AbstractDiagram): CommandExecutionResult {
    return new CommandExecutionResult(newDiagram, this.error, 0, undefined);
  }

  /** Java `super.toString() + " " + error` — the identity-hash prefix
   * has no JS equivalent; the class name stands in.
   * @see command/CommandExecutionResult.java:72-75 */
  toString(): string {
    return `CommandExecutionResult ${String(this.error)}`;
  }

  /** @see command/CommandExecutionResult.java:77-79 */
  static newDiagram(result: AbstractDiagram): CommandExecutionResult {
    return new CommandExecutionResult(result, undefined, 0, undefined);
  }

  /** @see command/CommandExecutionResult.java:81-83 */
  static ok(): CommandExecutionResult {
    return new CommandExecutionResult(undefined, undefined, 0, undefined);
  }

  /** @see command/CommandExecutionResult.java:85-87 */
  static badColor(): CommandExecutionResult {
    return new CommandExecutionResult(undefined, 'No such color', 10, undefined);
  }

  /** Java's three `error` overloads (:89-91, :108-114) merged: the optional third
   * argument is a score (number) or a root cause (Error). */
  static error(error: string, scoreOrCause?: number | Error): CommandExecutionResult {
    if (scoreOrCause instanceof Error) return new CommandExecutionResult(undefined, error, 0, scoreOrCause);
    return new CommandExecutionResult(undefined, error, scoreOrCause ?? 0, undefined);
  }

  /** An error that belongs to one line of a multi-line command, as opposed to the command as a whole (which is
   * reported at its first line). @see command/CommandExecutionResult.java:93-99 */
  static errorAt(error: string, location: StringLocated): CommandExecutionResult {
    return new CommandExecutionResult(undefined, error, 0, undefined, location);
  }

  /** The line the error belongs to, or `undefined` when it belongs to the command as a whole.
   * @see command/CommandExecutionResult.java:101-106 */
  getErrorLocation(): StringLocated | undefined {
    return this.errorLocation;
  }

  /** Java iterates `StackTraceElement`s of the exception and its cause;
   * JS exposes only the pre-formatted `Error#stack` string — split into
   * lines, with the cause chain appended, preserving upstream's shape
   * (toString first, indented frames, "Caused by " separator).
   * @see command/CommandExecutionResult.java:116-131 */
  static getStackTrace(exception: Error): readonly string[] {
    const result: string[] = [];
    result.push(exception.toString());
    for (const ste of stackLines(exception)) result.push('  ' + ste);

    const cause = (exception as { cause?: unknown }).cause;
    if (cause instanceof Error) {
      result.push('  ');
      result.push('Caused by ' + cause.toString());
      for (const ste of stackLines(cause)) result.push('  ' + ste);
    }
    return result;
  }

  /** @see command/CommandExecutionResult.java:133-135 */
  isOk(): boolean {
    return this.error === undefined;
  }

  /** @see command/CommandExecutionResult.java:137-142 */
  getError(): string {
    if (this.isOk()) throw new Error('IllegalStateException');

    return this.error as string;
  }

  /** @see command/CommandExecutionResult.java:144-146 */
  getScore(): number {
    return this.score;
  }

  /** @see command/CommandExecutionResult.java:148-150 */
  getNewDiagram(): AbstractDiagram | undefined {
    return this.newDiagramField;
  }

  /** @see command/CommandExecutionResult.java:152-154 */
  getDebugLines(): readonly string[] | undefined {
    return this.debugLines;
  }

  /** @see command/CommandExecutionResult.java:156-158 */
  getRootCause(): Error | undefined {
    return this.rootCause;
  }
}

/** `Error#stack` frames (the lines after the leading `toString()` line),
 * trimmed — the JS stand-in for `Throwable#getStackTrace`. */
function stackLines(exception: Error): readonly string[] {
  const stack = exception.stack;
  if (stack === undefined) return [];
  return stack
    .split('\n')
    .slice(1)
    .map((line) => line.trim());
}
