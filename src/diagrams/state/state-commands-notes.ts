/**
 * Note-family command rules for the state parser — split out of
 * `state-commands.ts` purely for the project's 500-line file cap (the note
 * family is self-contained: no other rule in `state-commands.ts` reads
 * `NotePosition` or any `state-notes.js` export). Spread into `COMMANDS` at
 * the same priority position (between the plain-state declaration rule and
 * the standalone `CODE : text` rule) — see `state-commands.ts`'s ordering
 * doc for why order matters.
 * @see ~/git/plantuml/.../statediagram/StateDiagramFactory.java
 */

import { Display } from '../../core/klimt/creole/Display.js';
import { splitDisplayLines } from '../../core/klimt/creole/DisplayNewlines.js';
import type { NotePosition, Transition } from './ast.js';
import type { Command } from './state-commands.js';
import { noteScopeId, type ParseState } from './state-parse-state.js';
import {
  BAD_COLOR_SCORE,
  NO_SUCH_COLOR,
  badNoteColor,
  addKermorGroupNote,
  createAttachedNote,
  createFreeNote,
  lastLinkTransition,
  noteHost,
  recordIdOf,
} from './state-note-entities.js';
import {
  NOTE_COLOR_CAPTURE,
  NOTE_STEREO,
  NOTE_TARGET,
  NOTE_URL,
  NOTE_ON_LINK_RE,
  NOTE_ON_LINK_MULTI_RE,
  addNote,
  addFreestandingNote,
  applyNoteOnLink,
} from './state-notes.js';

/** A `(left|right|top|bottom)` capture (every note regex here admits only those, case-insensitively) as its
 *  `NotePosition`. */
function notePosition(raw: string): NotePosition {
  return raw.toLowerCase() as NotePosition;
}

/** Parse an optional `left|right|top|bottom` capture, defaulting to BOTTOM
 *  (`CommandFactoryNoteOnLink.java:203`) — shared by rules 12/12b. */
function linkNotePosition(raw: string | undefined): NotePosition {
  return raw === undefined ? 'bottom' : notePosition(raw);
}

/** Upstream's own wording, verbatim — `CommandFactoryNoteOnEntity.java:301`. */
/** A link note's transition (`getLastLink()`), or its error: "No link defined", then "No such color" (score 10). */
function linkNoteTarget(ps: ParseState, color: string | undefined): Transition | string {
  const last = lastLinkTransition(ps);
  if (typeof last === 'string') return last;
  if (!badNoteColor(color)) return last;
  ps.executionErrorScore = BAD_COLOR_SCORE;
  return NO_SUCH_COLOR;
}

/** `CommandFactoryNote`'s error for a name an entity already holds (`CommandFactoryNote.java#executeInternal`). */
function freeNoteError(ps: ParseState, alias: string): string | undefined {
  const quark = ps.diagram.quarkInContext(false, ps.diagram.cleanId(alias) as string);
  return quark.getData() === undefined ? undefined : `Note already created: ${quark.getName()}`;
}

export const NOTE_COMMANDS: readonly Command[] = [
  // -------------------------------------------------------------------------
  // 10. Multi-line attached note opener: note <pos> [of <State>] [<<s>>]
  //     [#color] [[[url]]] — ending in `{` (bracket form, closed by `}`)
  //     or nothing (closed by `end note`). The single-line form (rule 11)
  //     ends in a MANDATORY `: text` tail that this pattern's optional
  //     trailing `{` cannot satisfy, so there is no overlap between them.
  //     Dispatches on BOTH passes (see the `Command.passes` doc above) --
  //     upstream's real ParserPass.THREE eligibility is instead enforced
  //     at the closer (parser.ts's `noteFinalizePass`).
  //     mission G4 S12: `#color` is now CAPTURED (match[3]) -- the trailing
  //     brace-closer capture shifts from match[3] to match[4] accordingly.
  //     T9b: shares upstream's `executeInternal` with rule 11 -- the SAME
  //     "Nothing to note to" guard applies (`needsNothingToNoteTo`'s doc
  //     above), but checked ONLY on pass 'three': the earlier passes still
  //     open `pendingNote` unconditionally so the body keeps being swallowed
  //     on EVERY pass (`parser.ts#handlePendingNoteLine`) -- an earlier
  //     check would read `ps.lastEntity` before pass-'two'-only commands
  //     (e.g. a transition's implicit state creation) earlier on this SAME
  //     line position have run, which could refuse a source upstream's
  //     ParserPass.THREE would accept. Refusing on pass 'three' aborts the
  //     whole parse before that pass's walk needs `pendingNote` again, so
  //     skipping the open there is safe.
  // @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnEntity.java
  // -------------------------------------------------------------------------
  {
    pattern: new RegExp(
      String.raw`^note\s+(left|right|top|bottom)(?:\s+of\s+` +
        NOTE_TARGET +
        `)?` +
        NOTE_STEREO +
        NOTE_COLOR_CAPTURE +
        NOTE_URL +
        // The with- and without-brace forms (`CommandFactoryNoteOnEntity.java:148-150`, `:170-172`) as one tail,
        // `\s*(\{)?\s*$` with the brace's trailing run inside the optional group: the same language and group 5, but
        // linear, where two adjacent `\s*` runs split a long blank tail N^2 ways.
        String.raw`\s*(?:(\{)\s*)?$`,
      'i',
    ),
    passes: ['one', 'two', 'three'],
    execute(ps, match, pass) {
      const position = notePosition(match[1]!);
      const target = match[2];
      const host = pass === 'three' ? noteHost(ps, target) : undefined;
      if (typeof host === 'string') {
        ps.executionError = host;
        return;
      }
      ps.pendingNote = {
        kind: 'attached',
        target: target ?? (host === undefined ? undefined : recordIdOf(ps, host)),
        implicitTarget: target === undefined,
        ...(host !== undefined ? { host } : {}),
        position,
        textLines: [],
        ...(match[3] !== undefined ? { color: match[3] } : {}),
        ...(match[4] !== undefined ? { url: match[4] } : {}),
        ...(match[5] !== undefined ? { closer: 'brace' } : {}),
      };
    },
  },

  // -------------------------------------------------------------------------
  // 11. Single-line attached note: note <pos> [of <State>] [<<s>>][#c][[u]] : text
  //     `of <State>` absent -> attaches to the last created entity.
  //     Upstream CommandFactoryNoteOnEntity is ParserPass.THREE for state
  //     diagrams (`StateDiagramFactory.java:97-100`).
  //     mission G4 S12: `#color` is now CAPTURED (match[3]) -- the trailing
  //     text capture shifts from match[3] to match[4] accordingly.
  // @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnEntity.java:92-116 (regex)
  //      :293-303 (idShort==null -> getLastEntity(); null -> EXECUTION_ERROR,
  //      T9b -- see `needsNothingToNoteTo`'s doc above)
  // -------------------------------------------------------------------------
  {
    pattern: new RegExp(
      String.raw`^note\s+(left|right|top|bottom)(?:\s+of\s+` +
        NOTE_TARGET +
        `)?` +
        NOTE_STEREO +
        NOTE_COLOR_CAPTURE +
        NOTE_URL +
        String.raw`\s*:\s*(.+)$`,
      'i',
    ),
    passes: ['three'],
    execute(ps, match) {
      const host = noteHost(ps, match[2]);
      if (typeof host === 'string') {
        ps.executionError = host;
        return;
      }
      const target = match[2] ?? recordIdOf(ps, host);
      // mission G4 S10: burned GMN quark-name tick -- see
      // `StateNote.creationIndex`'s own doc comment.
      // `match[4]` is the url, which the single-line form ignores (`CommandFactoryNoteOnEntity.java:180-183`).
      // stdd T5b: the one-line form is `Display.getWithNewlines(pragma, note)` (`CommandFactoryNoteOnEntity.java:
      // 300-303`), so a literal `\n` breaks the line; the multi-line form's `BlocLines#toDisplay` does not.
      const text = splitDisplayLines(match[5]!.trim()).lines.join('\n');
      const display = Display.getWithNewlines(ps.diagram.getPragma(), match[5]!.trim()); // `:201`
      if (addKermorGroupNote(ps, host, notePosition(match[1]!), display, match[3])) return;
      const id = addNote(ps.ast, notePosition(match[1]!), target, text, {
        implicitTarget: match[2] === undefined,
        scopeId: noteScopeId(ps),
        ...(match[3] !== undefined ? { color: match[3] } : {}),
      });
      createAttachedNote(ps, host, ps.ast.notes!.at(-1)!, notePosition(match[1]!));
      ps.lastEntity = id;
    },
  },

  // -------------------------------------------------------------------------
  // 12. `note [pos] on|of link [#color] : text` — attaches to the last
  //     transition parsed WITHIN the currently open scope. Position is
  //     OPTIONAL (defaults to BOTTOM — CommandFactoryNoteOnLink.java:203).
  //     CommandFactoryNoteOnLink#isEligibleFor -> ParserPass.TWO only.
  //     `#color` stays NON-capturing here (unchanged this iteration) --
  //     see `NOTE_COLOR_CAPTURE`'s own doc comment (state-notes.ts).
  // @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnLink.java
  // -------------------------------------------------------------------------
  {
    pattern: NOTE_ON_LINK_RE,
    passes: ['two'],
    execute(ps, match) {
      const last = linkNoteTarget(ps, match[2]);
      if (typeof last === 'string') ps.executionError = last;
      else {
        // `Display.getWithNewlines(diagram.getPragma(), arg.get("NOTE", 0))`. @see CommandFactoryNoteOnLink.java:183
        const display = Display.getWithNewlines(ps.diagram.getPragma(), match[3]!.trim());
        applyNoteOnLink(last, display, linkNotePosition(match[1]), match[2]);
      }
    },
  },

  // -------------------------------------------------------------------------
  // 12b. Multi-line `note [pos] on|of link [#color]` opener — same target/
  //      position rule as rule 12, closed by `end note`. Dispatches on BOTH
  //      passes (opens/swallows the block regardless of pass, same as rules
  //      10/13); `noteFinalizePass` gates the actual `applyNoteOnLink` call
  //      to pass TWO only.
  // @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnLink.java:93-102
  // -------------------------------------------------------------------------
  {
    pattern: NOTE_ON_LINK_MULTI_RE,
    passes: ['one', 'two', 'three'],
    execute(ps, match, pass) {
      const last = pass === 'two' ? linkNoteTarget(ps, match[2]) : undefined;
      if (typeof last === 'string') {
        ps.executionError = last;
        return;
      }
      ps.pendingNote = {
        kind: 'link',
        position: linkNotePosition(match[1]),
        textLines: [],
        ...(match[2] !== undefined ? { color: match[2] } : {}),
      };
    },
  },

  // -------------------------------------------------------------------------
  // 13. Multi-line freestanding note opener: note as <alias> [<<s>>] [#c]
  //     (… end note). Unattached. Dispatches on BOTH passes (see the
  //     `Command.passes` doc above); real ParserPass.ONE eligibility
  //     (CommandFactoryNote's base-class default -- no override) is
  //     enforced at the closer (parser.ts's `noteFinalizePass`).
  //     mission G4 S12: `#color` is now CAPTURED (match[2]).
  // @see ~/git/plantuml/.../command/note/CommandFactoryNote.java:77-89
  // -------------------------------------------------------------------------
  {
    pattern: new RegExp(
      String.raw`^note\s+as\s+` + NOTE_TARGET + NOTE_STEREO + NOTE_COLOR_CAPTURE + String.raw`\s*$`,
      'i',
    ),
    passes: ['one', 'two', 'three'],
    execute(ps, match, pass) {
      const error = pass === 'one' ? freeNoteError(ps, match[1]!) : undefined;
      if (error !== undefined) {
        ps.executionError = error;
        return;
      }
      ps.pendingNote = {
        kind: 'freestanding',
        alias: match[1]!,
        textLines: [],
        ...(match[2] !== undefined ? { color: match[2] } : {}),
      };
    },
  },

  // -------------------------------------------------------------------------
  // 14. Single-line freestanding note: note "text" as <alias> [<<s>>][#c].
  //     Creates the note leaf immediately; there is no `end note` to wait
  //     for — a distinct upstream command from 10/11/13
  //     (CommandFactoryNote's singleLine, not CommandFactoryNoteOnEntity).
  //     No `isEligibleFor` override -> base-class default PASS ONE only.
  //     mission G4 S12: `#color` is now CAPTURED (match[3]).
  // @see ~/git/plantuml/.../command/note/CommandFactoryNote.java:91-107
  // -------------------------------------------------------------------------
  {
    pattern: new RegExp(
      String.raw`^note\s+"([^"]+)"\s+as\s+` + NOTE_TARGET + NOTE_STEREO + NOTE_COLOR_CAPTURE + String.raw`\s*$`,
      'i',
    ),
    passes: ['one'],
    execute(ps, match) {
      const id = addFreestandingNote(ps.ast, match[2]!, match[1]!, noteScopeId(ps), {
        ...(match[3] !== undefined ? { color: match[3] } : {}),
      });
      const error = createFreeNote(ps, match[2]!, ps.ast.notes!.at(-1)!);
      if (error !== undefined) {
        ps.executionError = error;
        return;
      }
      ps.lastEntity = id;
    },
  },
] satisfies readonly Command[];
