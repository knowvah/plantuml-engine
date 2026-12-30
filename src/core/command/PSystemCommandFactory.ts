/**
 * `PSystemCommandFactory`: the engine every command-driven diagram is parsed by. One registered list of commands is
 * searched line by line, the first that matches claims the line (and, for a multi-line command, the lines up to its
 * end), and the whole source is walked once per pass the diagram asks for. A claimed command runs only on the passes
 * it is eligible for, but it consumes its lines on every one (`executeFewLines`, java:214).
 *
 * Adaptations (clst D2):
 * - Upstream walks an `IteratorCounter2`; here the walk is an index into `UmlSource.lines`, as `multiline-candidate.ts`
 *   has it. `Command` becomes {@link FactoryCommand}: `claim` is `getCandidate`'s `isValid` side, which touches no
 *   diagram, and the {@link Claim} it returns binds the lines `execute` needs.
 * - A `PSystemError` is a `ParseRefusal` (`parse-refusal.ts`). `getSyntaxErrorMessage` lives there.
 * - `skinparam` and `<style>` are commands upstream; the preprocessor pulled them out of the source, so the first pass
 *   executes them where they stood (`executeDeclarationsBefore`).
 * - The empty-source branches (java:154-159, 192-196) are the dispatcher's (`dispatcher.ts#isEmptyDescription`).
 * - The first-token index (`mandatoryFirstTokens`, java:289-315) is not ported: it "may skip candidates but never
 *   reorder them" (java:77-84). `explainFewLines` has no caller here.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:66-432
 */
import type { UmlSource } from '../block-extractor.js';
import { finalRefusedAt, refuse, refusedAt, syntaxErrorMessageOf, type ParseRefusal } from '../parse-refusal.js';
import { executeDeclarationsBefore, positionOf, type StyleDispatch } from '../style/style-dispatch.js';
import { isEndDirective, isStartDirective } from '../tim/StartUtils.js';
import type { LineLocation } from '../tim/LineLocation.js';
import { LineLocationImpl } from '../tim/LineLocationImpl.js';
import { TopLineLocation } from '../tim/TopLineLocation.js';
import { StringLocated } from '../tim/StringLocated.js';
import { BlocLines } from '../utils/BlocLines.js';
import { CommandControl } from './CommandControl.js';
import type { CommandExecutionResult } from './CommandExecutionResult.js';
import type { MultilineCommand } from './CommandMultilines2.js';
import { isMultilineCommandOk } from './multiline-candidate.js';
import type { ParserPass } from './ParserPass.js';
import { ProtectedCommand, type ExecutableCommand } from './ProtectedCommand.js';
import type { SingleLineCommand2 } from './SingleLineCommand2.js';

/** The location description of a source string. @see LineLocation.getDescription */
const LOCATION_DESCRIPTION = 'string';

/** What a command is asked to claim: the line at `index`, with the rest of the source behind it. */
export interface ClaimInput {
  readonly lines: readonly string[];
  readonly index: number;
  /** Line `i` with its document location. */
  readonly lineAt: (i: number) => StringLocated;
}

/** `Step`: a command and the lines it consumed. @see PSystemCommandFactory.java:278-287 */
export interface Claim<S> extends ExecutableCommand<S> {
  /** The index of the first line after the command. */
  readonly nextIndex: number;
}

/** One registered `Command`. */
export interface FactoryCommand<S> {
  /** The Java class name. */
  readonly name: string;
  isEligibleFor(pass: ParserPass): boolean;
  /** `getCandidate`'s test of this command: `undefined` when it does not take the line. Touches no diagram. */
  claim(input: ClaimInput): Claim<S> | undefined;
}

/** What the factory calls on the diagram it fills. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/Diagram.java */
export interface CommandSystem {
  getRequiredPass(): ReadonlySet<ParserPass>;
  startingPass(pass: ParserPass): void;
  checkFinalError(): string | undefined;
}

/** Registers a `SingleLineCommand2` (`isValid` answering `OK`). @see PSystemCommandFactory.java:354-358 */
export function singleLine<S>(name: string, command: SingleLineCommand2<S>): FactoryCommand<S> {
  return {
    name,
    isEligibleFor: (pass) => command.isEligibleFor(pass),
    claim({ index, lineAt }) {
      const line = lineAt(index);
      if (command.isValid(line) !== CommandControl.OK) return undefined;
      return { nextIndex: index + 1, execute: (system, pass) => command.execute(system, line, pass) };
    },
  };
}

/**
 * Registers a multi-line command: `OK` on its first line takes that line, `OK_PARTIAL` reads on; a command that finds
 * no block does not claim the line.
 * @see PSystemCommandFactory.java:354-367
 */
export function multiLine<S>(name: string, command: MultilineCommand<S>): FactoryCommand<S> {
  const claimOf = (lines: BlocLines, nextIndex: number): Claim<S> => ({
    nextIndex,
    execute: (system, pass) => command.execute(system, lines, pass),
  });
  return {
    name,
    isEligibleFor: (pass) => command.isEligibleFor(pass),
    claim({ lines, index, lineAt }) {
      const single = BlocLines.single(lineAt(index));
      const result = command.isValid(single);
      if (result === CommandControl.OK) return claimOf(single, index + 1);
      if (result !== CommandControl.OK_PARTIAL) return undefined;

      const step = isMultilineCommandOk(lineAt, lines.length, index, command);
      return step === undefined ? undefined : claimOf(step.lines, step.nextIndex);
    },
  };
}

/** The document position a location of line `i` carries. */
function linePositionOf(source: UmlSource, i: number): number {
  return source.linePositions?.[i] ?? i;
}

/**
 * The location of line `i`. Port-only: a line that a top line called for knows that line too
 * (`UmlSource.callerPositions`), which no reader of a `LineLocation` sees (`tim/TopLineLocation.ts`).
 */
function locationOf(source: UmlSource, i: number): LineLocation {
  const location = new LineLocationImpl(LOCATION_DESCRIPTION, undefined, linePositionOf(source, i));
  const caller = source.callerPositions?.[i];
  return caller === undefined ? location : new TopLineLocation(location, caller, false);
}

/** One parse: the source and what reads it. */
interface Walk {
  readonly source: UmlSource;
  readonly lineAt: (i: number) => StringLocated;
}

/**
 * `traceUpTo`: the last line of the trace an error at `errorLocation` is reported with; the whole trace when no line
 * of it stands there. @see PSystemCommandFactory.java:235-247
 *
 * Code review: this compares positions only; Java also compares `LineLocation#getDescription` (java:242-243). Every line
 * of a walk has one description here. Revisit if a command starts returning a location of another source.
 */
function traceUpTo(source: UmlSource, last: number, errorLocation: StringLocated): number {
  for (let i = last; i >= 0; i--)
    if (linePositionOf(source, i) === errorLocation.getLocation()?.getPosition()) return i;

  return last;
}

/** A failed command's refusal, at its first line or at the line its result names. @see PSystemCommandFactory.java:218-227 */
function executionRefusal(
  { source }: Walk,
  result: CommandExecutionResult,
  first: number,
  nextIndex: number,
): ParseRefusal {
  const errorLocation = result.getErrorLocation();
  const last = errorLocation === undefined ? nextIndex - 1 : traceUpTo(source, nextIndex - 1, errorLocation);
  const at = refusedAt(source, errorLocation === undefined ? first : last, last);
  const refusal = refuse('execution', at, last + 1, result.getError(), result.getScore());
  const rootCause = result.getRootCause();
  return rootCause === undefined ? refusal : { ...refusal, rootCause };
}

/** Whether `diagram` is of the class of `system`. */
function isSameClass<S extends object>(diagram: object, system: S): diagram is S {
  return diagram instanceof system.constructor;
}

/** The newer diagram of a result: a whole one of the same factory. @see PSystemCommandFactory.java:228-229 */
function newDiagramOf<S extends object>(result: CommandExecutionResult, system: S): S | undefined {
  const newDiagram = result.getNewDiagram();
  if (newDiagram === undefined) return undefined;
  if (!isSameClass(newDiagram, system)) throw new Error('ClassCastException: the new diagram is of another class');
  return newDiagram;
}

export abstract class PSystemCommandFactory<S extends CommandSystem> {
  private cmds: readonly FactoryCommand<S>[] | undefined;

  /** Fills `cmds` in registration order, which decides the command that claims a line. @see PSystemCommandFactory.java:102 */
  protected abstract initCommandsList(cmds: FactoryCommand<S>[]): void;

  /** The registered commands, built on the first use. @see PSystemCommandFactory.java:320-347 */
  getCommands(): readonly FactoryCommand<S>[] {
    if (this.cmds === undefined) {
      const cmds: FactoryCommand<S>[] = [];
      this.initCommandsList(cmds);
      this.cmds = cmds;
    }
    return this.cmds;
  }

  /**
   * Parses `source` into `system` (`createEmptyDiagram`'s result, which the caller builds).
   * @see PSystemCommandFactory.java:144-180
   */
  createSystem(source: UmlSource, system: S, dispatch?: StyleDispatch): S | ParseRefusal {
    const lineAt = (i: number): StringLocated => new StringLocated(source.lines[i]!, locationOf(source, i));
    let sys = system;
    let styles = dispatch;
    for (const pass of system.getRequiredPass()) {
      sys.startingPass(pass);
      const walked = this.walk({ source, lineAt }, sys, pass, styles);
      if ('refused' in walked) return walked;
      sys = walked;
      styles = undefined;
    }
    return finalizeDiagram(sys, source);
  }

  /** One pass over the source, up to its end directive. @see PSystemCommandFactory.java:163-178 */
  private walk(walk: Walk, system: S, pass: ParserPass, dispatch: StyleDispatch | undefined): S | ParseRefusal {
    const { source } = walk;
    let sys = system;
    let i = 0;
    while (i < source.lines.length) {
      const styleRefusal = dispatch && executeDeclarationsBefore(dispatch, positionOf(source, i));
      if (styleRefusal) return styleRefusal;
      if (isEndDirective(source.lines[i]!)) break;
      // `it.next()` on the start line (java:150, :169), which only a hand-built source still holds: the extractor
      // (`BlockUmlBuilder.ts`) starts a block after its last start directive.
      if (isStartDirective(source.lines[i]!)) {
        i++;
        continue;
      }
      const step = this.executeFewLines(walk, sys, i, pass);
      if ('refused' in step) return step;
      sys = step.system;
      i = step.nextIndex;
    }
    return (dispatch && executeDeclarationsBefore(dispatch, Number.POSITIVE_INFINITY)) ?? sys;
  }

  /** @see PSystemCommandFactory.java:204-233 */
  private executeFewLines(
    walk: Walk,
    system: S,
    index: number,
    currentPass: ParserPass,
  ): { readonly system: S; readonly nextIndex: number } | ParseRefusal {
    const { source, lineAt } = walk;
    const step = this.getCandidate({ lines: source.lines, index, lineAt });
    if (step === undefined)
      return refuse('syntax', refusedAt(source, index), index + 1, syntaxErrorMessageOf(source.lines[index]!));

    const { nextIndex } = step.claim;
    if (!step.command.isEligibleFor(currentPass)) return { system, nextIndex };

    const result = new ProtectedCommand(step.claim).execute(system, currentPass);
    // Code review: an error result that also carries a new diagram is a refusal here, where Java goes on with the diagram
    // (java:228-229). Revisit if a command returns both (`CommandExecutionResult#withDiagram` on an error).
    if (!result.isOk()) return executionRefusal(walk, result, index, nextIndex);

    return { system: newDiagramOf(result, system) ?? system, nextIndex };
  }

  /** The first command, in registration order, that claims the line. @see PSystemCommandFactory.java:317-370 */
  private getCandidate(input: ClaimInput): { command: FactoryCommand<S>; claim: Claim<S> } | undefined {
    for (const command of this.getCommands()) {
      const claim = command.claim(input);
      if (claim !== undefined) return { command, claim };
    }
    return undefined;
  }
}

/** `checkFinalError`, reported on the line after the start line. @see PSystemCommandFactory.java:182-202 */
function finalizeDiagram<S extends CommandSystem>(system: S, source: UmlSource): S | ParseRefusal {
  const err = system.checkFinalError();
  return err === undefined ? system : refuse('final', finalRefusedAt(source), 1, err);
}
