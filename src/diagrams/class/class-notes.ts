/**
 * Note-block accumulation + note AST construction for the class parser.
 *
 * Split out of `parser.ts` to keep it within the module line budget. These
 * helpers operate only on the public `ClassDiagramAST` (no parse state).
 */

import { BlocLines } from '../../core/utils/BlocLines.js';
import { removeEmptyColumns } from './class-note-columns.js';
import type { NotePosition } from './ast.js';
import type { UrlInfo } from './class-url.js';
import { applyNoteOnLink } from './class-note-on-link.js';
import { addFreeNote, addNoteOn } from './class-note-entities.js';
import type { ParseState } from './class-parse-state.js';
import { refuseUnknownNoteTarget } from './class-note-target.js';

/**
 * Optional note decoration segments, shared by all four note command shapes
 * in class-commands.ts (attached single/multi-line, freestanding
 * single/multi-line). Mirrors upstream's optional STEREO / COLOR / URL
 * groups, in order — TAGS1, STEREO, TAGS2, COLOR, URL
 * (CommandFactoryNoteOnEntity.java:96-109; CommandFactoryNote.java:83-88 has
 * no URL group). $-prefixed Stereotag groups (TAGS1/TAGS2) are STILL not
 * ported (no fixture in the corpus exercises a `.tagname` style-cascade
 * keyed on them — surveyed, not built, G2 N34) — STEREO stays non-capturing
 * for the same reason. `NOTE_COLOR` (G2 N34) IS now capturing: `ClassNote
 * .color` threads it through to `renderer-note.ts`'s background-fill
 * resolution (mirrors `Classifier.color`, N31). Every command below already
 * accounts for the shifted capture-group index this introduces (position/
 * target, alias, text, tags, …) — see each command's own comment.
 */
export const NOTE_STEREO = '(?:\\s*<<[^<>]+>>)?';
/**
 * G2 N37: the SAME optional `<<stereotype>>` group as {@link NOTE_STEREO},
 * but CAPTURING the inner label text -- used ONLY by the note-creation call
 * sites in class-commands.ts (6b/6c/6d/6e) that actually need the value
 * ({@link ClassNote.stereotype}, `ast.ts`'s own doc comment). Kept as a
 * SEPARATE constant rather than making `NOTE_STEREO` itself capturing --
 * that constant is ALSO imported by class-container.ts's namespace-block
 * commands (which have no use for a note's stereotype value), and G2 N34's
 * own ledger already recorded the capture-group-index regression risk of
 * silently widening a shared non-capturing fragment across module
 * boundaries; this avoids repeating that mistake.
 */
export const NOTE_STEREO_CAPTURE = '(?:\\s*<<([^<>]+)>>)?';
// `\` joins `-`/`/`/`|` as a gradient separator (upstream COLOR_REGEXP
// "#\\w+[-\\\\|/]?\\w+", ColorParser.java:43 — `#yellow\gold`, dacixi-46).
// `;`/`:` additionally cover ColorParser's PART2 multi-attribute form
// (`#color;attr:value;attr2:value2`, ColorParser.java:45 —
// `#blue;line.bold:purple;text:777`, xoxuni-96-fere626 mission A2 iteration
// 12): without them the color group stopped at the bare color name, leaving
// `;line.bold:purple;text:777` unconsumed and failing the whole note command
// match (not just dropping the extra attrs) since nothing else in the note
// grammar accounts for a stray `;`.
export const NOTE_COLOR = '(?:\\s*(#[-\\w./|\\\\;:]+))?';
// G2 N70: now CAPTURING (the full `[[...]]` bracket) so a note's own URL
// reaches `parseUrlBracket`. Adds ONE capture group at every use site -- each
// site's trailing group indices shift +1 (see the `execute` comments at the
// `class-commands.ts` note rules 6a/6b and the `class-container.ts` namespace
// rules). `[^\]]*` keeps the pre-N70 "stops at first `]`" behavior.
export const NOTE_URL = '(?:\\s*(\\[\\[[^\\]]*\\]\\]))?';
/**
 * `note <pos> of <Entity>` target: a bare id, a quoted string, or either
 * followed by a `::member`/`::"quoted member"` suffix (legacy UML namespace
 * separator reused to target a specific field/method —
 * CommandFactoryNoteOnEntity's entity-ref grammar). Captured whole; `addNote`
 * below splits the `::member` suffix back off via `splitEndpointPort` (same
 * helper the relationship parser uses for `Class::member` endpoints).
 *
 * T3 (unknown-bucket-routing-repair): the bare-id charset was ASCII `\w`;
 * upstream's `CODE` (`NameAndCodeParser.codeForClass()`, `command/
 * NameAndCodeParser.java:49,90-91`) is a NEGATED class --
 * `[^%s{}%g<>]+` (anything but whitespace/brace/quote/angle-bracket) --
 * which accepts Unicode identifiers (and everything else) trivially since it
 * excludes rather than enumerates. Widened to match (`note right of 春`);
 * the `+` here still backtracks to let the optional `::member` suffix split
 * off, same as the ASCII form did.
 */
const NOTE_TARGET_CODE = '[^\\s{}"\'<>]+';
export const NOTE_TARGET = `(${NOTE_TARGET_CODE}(?:::(?:${NOTE_TARGET_CODE}|"[^"]+"))?|"[^"]+")`;

/**
 * A note block being accumulated until `end note`. Two shapes:
 *  - `attached`: `note <pos> of <Entity>` — has a host + position.
 *  - `freestanding`: `note as <alias>` — no host; the alias becomes the note's
 *    id so later relationship lines (`alias .> Something`) can reference it.
 */
export type PendingNote =
  | {
      kind: 'attached';
      target: string | undefined;
      /**
       * True when `target` came from falling back to `lastEntity` (no
       * `of <Entity>` clause was written at all) rather than an explicit
       * `of` reference. `CommandFactoryNote` (bare `note <pos>`) and
       * `CommandFactoryNoteOnEntity` (`note <pos> of <Entity>`) are separate
       * upstream commands with separate merge behavior — verified against
       * the oracle (zepeki-75-pifo352: a bare `note left` and an explicit
       * `note left of test::member`, same host+side, do NOT merge into one
       * svek node, unlike two explicit `of` notes on the same side — see
       * note-layout.ts's `groupNotes`).
       */
      implicitTarget: boolean;
      position: NotePosition;
      textLines: string[];
      /**
       * `'brace'` for the `note <pos> [of X] {` opener, closed by a bare `}`
       * instead of `end note` — upstream registers this as a SEPARATE
       * `withBracket=true` grammar; only the attached-note command has a
       * bracket form, freestanding notes never do.
       * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnEntity.java:120-146
       * @see ~/git/plantuml/.../classdiagram/ClassDiagramFactory.java:150-157
       */
      closer?: 'brace';
      /** G2 N34: this note's own `#color` override, captured from
       *  `NOTE_COLOR` — see `ClassNote.color`'s doc comment (ast.ts) for the
       *  full grammar/precedence. */
      color?: string;
      /** G2 N37: this note's own `<<stereotype>>`, captured from
       *  `NOTE_STEREO_CAPTURE` — see `ClassNote.stereotype`'s doc comment
       *  (ast.ts). */
      stereotype?: string;
      /** G2 N70: this note's own `[[url]]`, captured from `NOTE_URL` and
       *  parsed via `parseUrlBracket` — see `ClassNote.url`'s doc comment. */
      url?: UrlInfo;
    }
  | {
      kind: 'freestanding';
      alias: string;
      textLines: string[];
      /** G2 N34: see the `attached` variant's identical field above. */
      color?: string;
      /** G2 N37: see the `attached` variant's identical field above. */
      stereotype?: string;
    }
  | {
      /** T10: `note [pos] on|of link` (multi-line, `NOTE_ON_LINK_MULTI_RE`)
       *  — attaches to the LAST relationship in `ast.relationships` at
       *  `end note` time, not to an entity; never sets `lastEntity`. Mirrors
       *  `state-notes.ts#PendingNote`'s `'link'` variant. */
      kind: 'link';
      position: NotePosition;
      textLines: string[];
      /** cdd2-T19c: this note-on-link's own `#color` spec, captured from
       *  `NOTE_ON_LINK_COLOR` (group 2 of `NOTE_ON_LINK_MULTI_RE`) — see
       *  {@link applyNoteOnLink}'s doc comment for how it is parsed and
       *  applied. */
      color?: string;
    };

/** True if `line` is the closer for `note` (`}` for a brace note, else `end note`). */
export function isNoteCloser(note: PendingNote, line: string): boolean {
  if (note.kind === 'attached' && note.closer === 'brace') return /^\}\s*$/.test(line);
  return /^end\s*note\s*$/i.test(line);
}

/**
 * Creates the note a closed multi-line block holds, returning its record id, or undefined when it was dropped or
 * refused (no host, a duplicate free note). A `'link'` note never has an id: `CommandFactoryNoteOnLink` only calls
 * `link.addNote(...)` (same posture as `state-notes.ts#finalizePendingNote`'s `'link'` branch).
 */
export function finalizePendingNote(state: ParseState, note: PendingNote): string | undefined {
  // isw-T2-cls F3: BlocLines#removeEmptyColumns only -- trailing and interior
  // whitespace survive (the lines are the RAW source lines, see
  // handlePendingNoteLine).
  const text = removeEmptyColumns(note.textLines).join('\n');
  if (note.kind === 'attached') {
    return addNoteOn(state, note.target, note.position, text, {
      implicitTarget: note.implicitTarget,
      color: note.color,
      stereotype: note.stereotype,
      url: note.url,
    });
  }
  if (note.kind === 'link') {
    applyNoteOnLink(state, note.position, BlocLines.fromArray(text.split('\n')).toDisplay(), text, note.color);
    return undefined;
  }
  return addFreeNote(state, note.alias, text, { color: note.color, stereotype: note.stereotype });
}

/**
 * Consume a line while inside a multi-line note block, accumulating text
 * until `end note`. Returns true when the line was consumed (i.e. a note
 * was open). Moved from parser.ts (500-line cap split) — pure move, no
 * behavior change.
 */
export function handlePendingNoteLine(state: ParseState, line: string): boolean {
  if (state.pendingNote === null) return false;
  if (isNoteCloser(state.pendingNote, line)) {
    const pending = state.pendingNote;
    if (
      pending.kind === 'attached' &&
      refuseUnknownNoteTarget(state, pending.target, pending.implicitTarget === true)
    ) {
      state.pendingNote = null;
      return true;
    }
    const id = finalizePendingNote(state, state.pendingNote);
    if (id !== undefined) {
      // Attach `$tag`s captured on the opener (multi-line freestanding note).
      if (state.pendingNoteTags.length > 0) {
        const note = state.ast.notes.find((n) => n.id === id);
        if (note !== undefined) note.tags = state.pendingNoteTags;
      }
    }
    state.pendingNote = null;
    state.pendingNoteTags = [];
  } else {
    state.pendingNote.textLines.push(state.currentRawLine ?? line);
  }
  return true;
}

// cdd5-T3c (file-cap push-forward): `note on link` + `constraint on links`
// moved to `class-note-on-link.ts` to make room in this file for the
// namespace-qualification fix below; re-exported so existing
// `from './class-notes.js'` import sites (class-command-containers.ts,
// tests/unit/class/class-notes-link-color.test.ts) are unchanged. Pure move,
// no behavior change.
export {
  NOTE_ON_LINK_RE,
  NOTE_ON_LINK_MULTI_RE,
  parseNoteOnLinkColors,
  resolveLinkNotePosition,
  applyNoteOnLink,
  CONSTRAINT_ON_LINKS_RE,
  applyConstraintOnLinks,
} from './class-note-on-link.js';
export type { NoteOnLinkColors } from './class-note-on-link.js';
