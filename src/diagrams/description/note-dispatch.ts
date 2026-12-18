/**
 * The note-command dispatch phase of the descriptive-diagram parser's line
 * loop — split out of `parser.ts` (T8b, unknown-bucket-routing-repair)
 * purely to keep that file under the project's 500-line cap once the
 * "Nothing to note to" refusal (`CommandFactoryNoteOnEntity.java:295-303`)
 * needed the same `refuse`/`ParseRefusal` machinery `parser.ts#dispatchCommand`
 * already uses for the identical execution-refusal pattern
 * (`PSystemCommandFactory.java:180-186`).
 */
import { refuse, refusedAt, type ParseRefusal } from '../../core/parse-refusal.js';
import { classifyNoteOpen, isNoteTerminator } from './note-grammar.js';
import type { ParseState } from './parse-state.js';
import { closePendingNote, executeNoteOpen } from './parse-state-notes.js';

/** `1` when the line was consumed by this phase, `null` when it doesn't
 *  apply and the next dispatch phase should be tried. */
export type NoteLineOutcome = number | null;

/** The `kind: 'execution'` refusal at line `i` for a command that set `state.executionError`, if it did. */
function executionRefusal(state: ParseState, i: number): ParseRefusal | undefined {
  if (state.executionError === undefined) return undefined;
  return refuse('execution', refusedAt(state, i), i + 1, state.executionError, state.executionErrorScore);
}

/**
 * A note-command multi-line body owns every line until its terminator
 * (CommandMultilines2) — never re-dispatched through COMMANDS, so a body
 * line that happens to look like another command (e.g. razefo-71-pice114's
 * embedded `{{ skinparam note { ... } }}`) is never misparsed as one.
 *
 * T8b: the note commands can set `state.executionError` themselves (the
 * on-entity forms' shared "Nothing to note to" refusal). Checked the same
 * way `dispatchCommand` checks it after a `COMMANDS` match. A multi-line
 * note's command runs at its closer, so its refusal lands there.
 */
export function tryNoteHandling(
  state: ParseState,
  line: string,
  i: number,
  sourceLine: string = line,
): NoteLineOutcome | ParseRefusal {
  if (state.pendingNote !== undefined) {
    if (isNoteTerminator(line, state.pendingNote.terminator)) {
      closePendingNote(state);
      return executionRefusal(state, i) ?? 1;
    }
    // isw-T2-cls F3d: the RAW source line -- BlocLines#removeEmptyColumns
    // (applied in closePendingNote) keeps trailing/interior whitespace.
    state.pendingNote.lines.push(sourceLine);
    return 1;
  }
  const noteOpen = classifyNoteOpen(line);
  if (noteOpen !== undefined) {
    executeNoteOpen(state, noteOpen);
    return executionRefusal(state, i) ?? 1;
  }
  return null;
}
