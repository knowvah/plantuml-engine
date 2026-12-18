/** How a sequence command that matched and failed is reported (`PSystemCommandFactory.java:218-227`). */
import { CommandExecutionResult } from '../../core/command/CommandExecutionResult.js';
import { refuse, SYNTAX_ERROR_MESSAGE, type ParseRefusal, type RefusedLine } from '../../core/parse-refusal.js';
import type { ParseState } from './sequence-parse-helpers.js';

/** What an open multi-line block adds to the event it becomes. */
export interface PendingBlock {
  /** Its colour is bad: refused at its end line, where the command runs (`PSystemCommandFactory.java:218-227`). */
  readonly badColor?: boolean;
}

const BAD_COLOR = CommandExecutionResult.badColor();

/**
 * `CommandExecutionResult.badColor()`, what a command answers when `getColor` throws inside it.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/SingleLineCommand2.java:176-180
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandMultilines2.java:119-123
 */
export function refuseBadColor(state: ParseState): void {
  state.executionError = BAD_COLOR.getError();
  state.executionErrorScore = BAD_COLOR.getScore();
}

/** The `execution` refusal of a command that set `state.executionError`, if it did. */
export function executionRefusal(state: ParseState, at: RefusedLine): ParseRefusal | null {
  if (state.executionError === undefined) return null;
  return refuse('execution', at, at.line, state.executionError, state.executionErrorScore);
}

/**
 * The refusal of a block with a bad colour that nothing closed. No end line means no command, so the lines never reach
 * `getColor` and the opener is a line nothing accepts.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:206-212
 */
export function unclosedBadColorRefusal(state: ParseState, opener: RefusedLine): ParseRefusal | null {
  if ((state.pendingNote ?? state.pendingRef)?.badColor !== true) return null;
  return refuse('syntax', opener, opener.line, SYNTAX_ERROR_MESSAGE);
}
