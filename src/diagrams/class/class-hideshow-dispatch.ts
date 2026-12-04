/**
 * `hide`/`show` dispatch (rule 3 of class-commands.ts's COMMANDS table): the class hide/show commands run on the
 * diagram (`class-hide-commands.ts`, cmc T8); the stereotype-label filter asks core too (cmc T10).
 */
import type { ParseState } from './parser.js';
import { runHideShowCommand } from './class-hide-commands.js';

/** Runs the hide/show command the line names. */
export function executeHideShow(state: ParseState, match: RegExpExecArray): void {
  runHideShowCommand(state, match.input);
}
