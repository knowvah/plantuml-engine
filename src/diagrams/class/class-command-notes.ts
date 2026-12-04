/**
 * Note-declaration commands for the class diagram dispatch table (rules
 * 6b-6e of the original class-commands.ts COMMANDS array): the attached
 * multi-line note opener, the attached single-line note, and both
 * freestanding-note forms. Split out of class-commands.ts to stay under the
 * line cap; order preserved (spread fifth in COMMANDS, right after the
 * declaration group, before the descriptive-leaf spread).
 */
import type { NotePosition } from './ast.js';
import { parseTagTokens } from './class-declaration-parser.js';
import { NOTE_STEREO_CAPTURE, NOTE_COLOR, NOTE_URL, NOTE_TARGET } from './class-notes.js';
import { refuseUnknownNoteTarget } from './class-note-target.js';
import { parseUrlBracket } from './class-url.js';
import type { Command } from './class-command-types.js';
import { refuseExecution } from './class-parse-state.js';
import { addFreeNote, addNoteOn } from './class-note-entities.js';

/**
 * Upstream's own wording, verbatim — `CommandFactoryNoteOnEntity.java:301`.
 *
 * T2 M8 (unknown-bucket-routing-repair): upstream's matching command,
 * `CommandFactoryNoteOnEntity#executeArg0`
 * (`CommandFactoryNoteOnEntity.java:293-303`), does the SAME `of`-then-
 * `lastEntity` fallback the 6b single-line note command below performs, but
 * CHECKS the result -- when there is no `of <Entity>` AND no last entity,
 * it returns `CommandExecutionResult.error("Nothing to note to")`, an
 * EXECUTION-error refusal that aborts the whole class attempt, not a
 * silent no-op that leaves an empty diagram.
 */
const NOTHING_TO_NOTE_TO = 'Nothing to note to';

/** A run of `$tag` tokens — upstream `Stereotag.pattern()` (the TAGS/TAGS1/
 *  TAGS2 note-command slots). Non-capturing form = acceptance only (attached
 *  notes' tags are never consulted — remove/restore delegates to the host);
 *  capturing form feeds `parseTagTokens` for freestanding notes. */
const NOTE_TAGS = '(?:\\s+\\$[^\\s{}"\'<>$]+)*';
const NOTE_TAGS_CAPTURE = '((?:\\s+\\$[^\\s{}"\'<>$]+)*)';

/**
 * T4 Mechanism D (unknown-bucket-routing-repair): a freestanding note's own
 * `as <alias>` CODE -- upstream's `CommandFactoryNote` allows a dot in the
 * name (a namespaced note id, e.g. `note as X.n`): `CODE = "([%pLN_.]+)"`
 * (`command/note/CommandFactoryNote.java:83,101`, shared by BOTH the
 * single-line and multi-line variants). The previous `\w+` excluded `.`.
 */
const FREESTANDING_NOTE_CODE = '([\\w.]+|"[^"]+")';

/**
 * A target token ending in one `:` (`A:` in `note right of A: [[u t]]`). Upstream registers the single-line command
 * before both multi-line ones (`ClassDiagramFactory.java:152` vs `:155-156`), and its `(.*)` text may be empty
 * (`CommandFactoryNoteOnEntity.java:92-116`), so a line whose target backtracks to end in the `:` separator is
 * always a single-line note. Our multi-line opener (6c) is tried first, so it refuses such a target here.
 * `::member` targets (`CommandFactoryTipOnEntity`, registered earlier still, `:147-148`) end in `::` or a name and
 * are unaffected.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/ClassDiagramFactory.java:147-156
 */
const NOT_SINGLE_LINE_TARGET = '(?![^\\s{}"\'<>]*[^:\\s{}"\'<>]:(?:\\s|$))';

/**
 * Order matters: patterns are tested top-to-bottom; first match wins.
 */
export const NOTE_COMMANDS: readonly Command[] = [
  // 6c. Multi-line note opener: note <pos> [of <Entity>] [<<s>>] [#c] [[u]]
  //     (… end note), OR ending in `{` (… `}`) — upstream's two SEPARATE
  //     withBracket=false/true commands merged (header identical, only the
  //     closer differs). @see CommandFactoryNoteOnEntity#createMultiLine
  //
  //     Tried BEFORE 6b: 6b ends in a MANDATORY `:`+text, and a `::member`
  //     target supplies a spare `:` for that — `note left of A::counter`
  //     would otherwise satisfy 6b by backtracking the target to `A` and
  //     reading `:counter` as bogus text. Real single-line notes always have
  //     text after `:`, so 6c's no-colon tail can't match them and they
  //     still fall through to 6b.
  {
    pattern: new RegExp(
      '^note\\s+(left|right|top|bottom)(?:\\s+of\\s+' +
        NOT_SINGLE_LINE_TARGET +
        NOTE_TARGET +
        ')?' +
        NOTE_TAGS +
        NOTE_STEREO_CAPTURE +
        NOTE_TAGS +
        NOTE_COLOR +
        NOTE_URL +
        '\\s*(\\{)?\\s*$',
      'i',
    ),
    execute(state, match) {
      // T2 M8 (unknown-bucket-routing-repair): `executeInternal`
      // (`CommandFactoryNoteOnEntity.java:293-303`) is SHARED by the
      // single-line (6b) and multi-line (this) forms -- the SAME "Nothing
      // to note to" check applies here. Checked at the OPENER line rather
      // than at `end note`/`}` (where upstream's shared executeInternal
      // actually runs, since it needs the full accumulated body text) --
      // this class attempt aborts either way; the exact refusal line
      // number is not otherwise observable through the routing/refusal
      // gates (D3), and no assigned fixture exercises this multi-line form.
      if (match[2] === undefined && state.diagram.getLastEntity() === undefined) {
        refuseExecution(state, NOTHING_TO_NOTE_TO);
        return;
      }
      // G2 N70: NOTE_URL is now capturing (group 5) -- the brace-closer
      // shifted from match[5] to match[6]. See NOTE_URL's own doc comment.
      const url = match[5] !== undefined ? parseUrlBracket(match[5]) : undefined;
      state.pendingNote = {
        kind: 'attached',
        position: match[1]!.toLowerCase() as NotePosition,
        target: match[2],
        implicitTarget: match[2] === undefined,
        textLines: [],
        // G2 N37: NOTE_STEREO_CAPTURE is now capturing (group 3) -- COLOR
        // shifted from match[3] to match[4].
        ...(match[3] !== undefined ? { stereotype: match[3] } : {}),
        ...(match[4] !== undefined ? { color: match[4] } : {}),
        ...(url !== undefined ? { url } : {}),
        ...(match[6] !== undefined ? { closer: 'brace' } : {}),
      };
    },
  },

  // 6b. Single-line note: note <pos> [of <Entity>] [<<s>>][#c][[u]] : text
  //     `of <Entity>` absent -> attaches to the last created entity. Tried
  //     after 6c — see that entry's comment for why.
  // @see ~/git/plantuml/.../CommandFactoryNoteOnEntity.java:92-116 (regex),
  //      :293-301 (idShort==null -> getLastEntity(); null -> no-op here)
  {
    pattern: new RegExp(
      '^note\\s+(left|right|top|bottom)(?:\\s+of\\s+' +
        NOTE_TARGET +
        ')?' +
        NOTE_TAGS +
        NOTE_STEREO_CAPTURE +
        NOTE_TAGS +
        NOTE_COLOR +
        NOTE_URL +
        '\\s*:\\s*(.+)$',
      'i',
    ),
    execute(state, match) {
      const target = match[2];
      if (target === undefined && state.diagram.getLastEntity() === undefined) {
        refuseExecution(state, NOTHING_TO_NOTE_TO);
        return;
      }
      if (refuseUnknownNoteTarget(state, target, target === undefined, true)) return;
      // G2 N37: NOTE_STEREO_CAPTURE is now capturing (group 3) -- COLOR
      // shifted from match[3] to match[4].
      // G2 N70: NOTE_URL is now capturing (group 5) -- the text group shifted
      // from match[5] to match[6]. See NOTE_URL's own doc comment.
      const url = match[5] !== undefined ? parseUrlBracket(match[5]) : undefined;
      addNoteOn(state, target, match[1]!.toLowerCase() as NotePosition, match[6]!.trim(), {
        implicitTarget: target === undefined,
        color: match[4],
        stereotype: match[3],
        url,
      });
    },
  },

  // 6d. Multi-line freestanding note opener: note as <alias> [$tags]
  //     [<<stereo>>] [#color]  (… end note). Unattached; referenced later by
  //     a relationship (`N4 .> Drawable`). No URL group upstream —
  //     CommandFactoryNote.java's multiLine regex has none. TAGS captured and
  //     attached on finalize via ParseState.pendingNoteTags (PendingNote
  //     itself lives in class-notes.ts and carries no tags field).
  {
    pattern: new RegExp(
      '^note\\s+as\\s+' + FREESTANDING_NOTE_CODE + NOTE_TAGS_CAPTURE + NOTE_STEREO_CAPTURE + NOTE_COLOR + '\\s*$',
      'i',
    ),
    execute(state, match) {
      state.pendingNote = {
        kind: 'freestanding',
        alias: match[1]!,
        textLines: [],
        // G2 N37: NOTE_STEREO_CAPTURE is now capturing, group 3 (after
        // alias/tags) -- COLOR shifted from match[3] to match[4].
        ...(match[3] !== undefined ? { stereotype: match[3] } : {}),
        ...(match[4] !== undefined ? { color: match[4] } : {}),
      };
      state.pendingNoteTags = parseTagTokens(match[2] ?? '');
    },
  },

  // 6e. Single-line freestanding note: note "text" as <alias> [$tags]
  //     [<<stereo>>] [#color]. A distinct upstream command from 6b-6d
  //     (CommandFactoryNote's `singleLine`, not CommandFactoryNoteOnEntity) —
  //     creates the note leaf immediately; there is no `end note` to wait for.
  //     TAGS sit right after CODE (before STEREO) in the upstream grammar.
  // @see ~/git/plantuml/.../CommandFactoryNote.java:91-107 (regex), :189-212
  //      (executeInternal), :210 (addTags)
  {
    pattern: new RegExp(
      '^note\\s+"([^"]+)"\\s+as\\s+' +
        FREESTANDING_NOTE_CODE +
        NOTE_TAGS_CAPTURE +
        NOTE_STEREO_CAPTURE +
        NOTE_COLOR +
        '\\s*$',
      'i',
    ),
    execute(state, match) {
      // G2 N37: NOTE_STEREO_CAPTURE is now capturing, group 4 (after
      // text/alias/tags) -- COLOR shifted from match[4] to match[5].
      // CommandFactoryNote.java:124 -- `Display.getWithNewlines(.., arg.get("DISPLAY", 0))`, no trim: the
      // first line keeps its leading whitespace (cogr T4g).
      const id = addFreeNote(state, match[2]!, match[1]!, { color: match[5], stereotype: match[4] });
      const tags = parseTagTokens(match[3] ?? '');
      if (id !== undefined && tags.length > 0) {
        const note = state.diagram.getNoteRecords().find((n) => n.id === id);
        if (note !== undefined) note.tags = tags;
      }
    },
  },
];
