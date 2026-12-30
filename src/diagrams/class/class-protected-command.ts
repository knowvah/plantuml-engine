/**
 * The class parser's {@link ProtectedCommand}: upstream runs every command in one (`AbstractDiagram.java:173-180`), so
 * what a command throws is an execution error at that command. The parser has a dispatch loop of its own, whose commands
 * report through `ParseState.executionRefusal`.
 */
import { CommandExecutionResult } from '../../core/command/CommandExecutionResult.js';
import { ParserPass } from '../../core/command/ParserPass.js';
import { ProtectedCommand } from '../../core/command/ProtectedCommand.js';
import { DiagramRefusal } from '../../core/error/error-diagrams.js';
import { refuseExecution, type ParseState } from './class-parse-state.js';

/**
 * `run`'s answer, or `claimed` when it throws: the line was the command's, and `executionRefusal` says what it threw. A
 * {@link DiagramRefusal} is no command's exception: it ends the parse for every engine, so it goes on.
 */
export function runProtected<T>(state: ParseState, claimed: T, run: () => T): T {
  let answer = claimed;
  let refusal: DiagramRefusal | undefined;
  const command = new ProtectedCommand<ParseState>({
    execute() {
      try {
        answer = run();
      } catch (err) {
        if (!(err instanceof DiagramRefusal)) throw err;
        refusal = err;
      }
      return CommandExecutionResult.ok();
    },
  });
  const result = command.execute(state, ParserPass.ONE);
  if (refusal !== undefined) throw refusal;
  if (!result.isOk()) refuseExecution(state, result.getError(), result.getScore(), result.getRootCause());
  return answer;
}
