/**
 * `PSystemCommandFactory#isMultilineCommandOk` and `addOneSingleLineManageEmbedded2`: how the dispatcher reads a
 * multi-line command. A command that answered `OK_PARTIAL` to its first line is fed one more line per round (an
 * embedded `{{ ... }}` block counts as one line, nesting included) until it answers `OK` (the block), `NOT_OK` (no
 * block: the dispatcher tries the next command), or the lines run out (no block). A command that is a
 * `CommandDecoratorMultine` gives up after `getNbMaxLines()` partial answers.
 *
 * Upstream clones the iterator and copies its state back on success; here the caller passes the index and gets
 * the next index back, so a `NOT_OK` leaves nothing to undo.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/PSystemCommandFactory.java:391-430
 */
import { EmbeddedDiagram, getEmbeddedType } from '../EmbeddedDiagram.js';
import type { StringLocated } from '../tim/StringLocated.js';
import { BlocLines } from '../utils/BlocLines.js';
import { CommandControl } from './CommandControl.js';
import type { HasNbMaxLines, MultilineCommand } from './CommandMultilines2.js';

/** The lines a multi-line command accepted and the index of the line after them. */
export interface MultilineStep {
  readonly lines: BlocLines;
  readonly nextIndex: number;
}

/** What {@link addOneSingleLineManageEmbedded2} read. */
interface AddedLines {
  readonly added: readonly StringLocated[];
  readonly nextIndex: number;
  /** An embedded block ran to the end of the source: upstream its last line is then `@enduml`, not held here. */
  readonly unterminated?: true;
}

/** `cmd instanceof CommandDecoratorMultine`. */
function nbMaxLinesOf(cmd: object): number | undefined {
  const capped = cmd as Partial<HasNbMaxLines>;
  return typeof capped.getNbMaxLines === 'function' ? capped.getNbMaxLines() : undefined;
}

/**
 * `addOneSingleLineManageEmbedded2`: the line at `index`, or, when it opens an embedded diagram, every line up to
 * its matching end (an unterminated block takes the rest of the source).
 * @see PSystemCommandFactory.java:411-430
 */
function addOneSingleLineManageEmbedded2(
  lineAt: (i: number) => StringLocated,
  count: number,
  index: number,
): AddedLines {
  const added = [lineAt(index)];
  let next = index + 1;
  if (getEmbeddedType(added[0]!.getString()) === null) return { added, nextIndex: next };

  let nested = 1;
  while (next < count) {
    const s = lineAt(next++);
    added.push(s);
    if (getEmbeddedType(s.getString()) !== null) nested++;
    else if (s.getTrimmed().getString() === EmbeddedDiagram.EMBEDDED_END) {
      nested--;
      if (nested === 0) return { added, nextIndex: next };
    }
  }
  return { added, nextIndex: next, unterminated: true };
}

/**
 * `isMultilineCommandOk`, starting at the first line (`index`), which the command already called `OK_PARTIAL`.
 * `undefined` is Java `null`. Upstream copies the block for every line it adds and asks about the copy; here the lines
 * gather in one array, and a command with an `openBlockReader` is asked only about a line that can end its block.
 * @see PSystemCommandFactory.java:391-409
 */
export function isMultilineCommandOk<S>(
  lineAt: (i: number) => StringLocated,
  count: number,
  index: number,
  cmd: MultilineCommand<S>,
): MultilineStep | undefined {
  const block: StringLocated[] = [];
  const staysOpen = cmd.openBlockReader?.();
  const max = nbMaxLinesOf(cmd);
  let next = index;
  let nb = 0;
  while (next < count) {
    const { added, nextIndex, unterminated } = addOneSingleLineManageEmbedded2(lineAt, count, next);
    next = nextIndex;
    // Upstream the block has taken `@enduml` too, which ends no command, and no line is left to ask again about.
    // Code review: this ends the search for every engine that reads blocks here (state, timing, ebnf, activity-legacy).
    // Revisit if one of them has to take a block whose embedded diagram never ends.
    if (unterminated === true) return undefined;

    const first = block.length === 0;
    for (const line of added) block.push(line);
    if (first || staysOpen?.(added) !== true) {
      const lines = BlocLines.from(block);
      const result = cmd.isValid(lines);
      if (result === CommandControl.NOT_OK) return undefined;

      if (result === CommandControl.OK) return { lines, nextIndex: next };
    }
    nb++;
    if (max !== undefined && nb > max) return undefined;
  }
  return undefined;
}
