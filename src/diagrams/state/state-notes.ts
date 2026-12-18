/**
 * Note-block accumulation + note AST construction for the state parser.
 *
 * Mirrors `src/diagrams/class/class-notes.ts` (same upstream commands, same
 * grammar) with two simplifications: state notes have no namespace concept
 * and no `$tag` capture (no fixture in the corpus exercises tags on a state
 * note, and D5 does not list them as a gap).
 * @see ~/git/plantuml/.../statediagram/StateDiagramFactory.java:97-112
 *      (registers CommandFactoryNoteOnEntity/NoteOnLink/Note for "state")
 */

import type { Entity } from '../../core/abel/Entity.js';
import type { StateDiagramAST, NotePosition, Transition } from './ast.js';
import type { ParseState } from './state-parse-state.js';
import {
  addKermorGroupNote,
  createAttachedNote,
  createFreeNote,
  lastLinkTransition,
  noteColorsOf,
  POSITION_OF,
} from './state-note-entities.js';
import { CucaNote } from '../../core/abel/CucaNote.js';
import type { Display } from '../../core/klimt/creole/Display.js';
import { BlocLines } from '../../core/utils/BlocLines.js';
import { removeEmptyColumns } from '../../core/annotations/commands.js';

/**
 * Optional note decoration segments shared by every note command shape.
 * Non-capturing so they don't shift downstream capture-group indices.
 * Mirrors class-notes.ts's NOTE_STEREO/NOTE_COLOR/NOTE_URL.
 * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnEntity.java:96-109
 */
export const NOTE_STEREO = '(?:\\s*<<[^<>]+>>)?';
export const NOTE_COLOR = '(?:\\s*#[-\\w./|\\\\;:]+)?';
/** stdd T3d: captures the `[[...]]` token; the multi-line opener applies it (`CommandFactoryNoteOnEntity.java:241-244,336`),
 *  the single-line form parses and ignores it (`:180-183`). */
export const NOTE_URL = '(?:\\s*(\\[\\[[^\\]]*\\]\\]))?';

/**
 * CAPTURING variant of {@link NOTE_COLOR} (mission G4 S12) -- used ONLY by
 * the entity-note family (attached + freestanding, `state-commands-notes.ts`
 * rules 10/11/13/14). `note on link`'s own rules (12/12b) keep the
 * non-capturing `NOTE_COLOR` above unchanged -- `note on link`'s own
 * `#color` support is a SEPARATE, not-yet-built item (blocked on the
 * link's `linkNoteColor` field (ast-link.ts) + the edge-label real-size
 * injection gap that blocked `note on link` from reaching byte-exact
 * regardless (since closed by core `SvekEdge` labels, #334;
 * `plans/g4-state-svg/ledger.md` S11/S12) -- keeping ITS capture-group count
 * unchanged avoids an unrelated, unverified risk to `NOTE_ON_LINK_RE`/
 * `NOTE_ON_LINK_MULTI_RE`'s own downstream `match[N]` indices.
 * The `#` sits INSIDE the capture group (matching `State.color`'s own raw
 * grammar convention -- `state-commands-declarations.ts`'s `COLOR_OPT`, e.g.
 * `(#(?:...)|#\w+...)`-shaped -- so `resolveBareOrBackColor` sees the exact
 * same token shape for both a state's and a note's inline override).
 */
export const NOTE_COLOR_CAPTURE = '(?:\\s*(#[-\\w./|\\\\;:]+))?';

/**
 * `note <pos> of <State>` target: a bare id (`[%pLN_.]+` upstream) or a
 * quoted display string — `StateDiagramFactory.java:98-99`.
 */
export const NOTE_TARGET = '(\\w+(?:\\.\\w+)*|"[^"]+")';

/**
 * A note block being accumulated until `end note`. Three shapes:
 *  - `attached`: `note <pos> of <State>` — has a host + position.
 *  - `freestanding`: `note as <alias>` — no host; the alias becomes the
 *    note's id.
 *  - `link`: `note [pos] on|of link` — attaches to the last transition
 *    parsed in the scope open when the note started.
 */
export type PendingNote = PendingNoteShape & {
  /** The command's error, found by the opener on the pass the command runs in; it is reported at the closer, where a
   *  multi-line command executes (`PSystemCommandFactory.java:218-227`). */
  error?: string;
};

type PendingNoteShape =
  | {
      kind: 'attached';
      target: string | undefined;
      /** True when `target` fell back to `lastEntity` (no `of <State>`
       *  clause) rather than an explicit `of` reference. */
      implicitTarget: boolean;
      position: NotePosition;
      textLines: string[];
      /** mission G4 S12 -- see `StateNote.color`'s own doc comment. */
      color?: string;
      /** stdd T3d: the opener's raw `[[...]]` token (`CommandFactoryNoteOnEntity.java:241-244`). */
      url?: string;
      /** cms T8: the host entity, resolved by the opener on pass THREE (`state-note-entities.ts#noteHost`). */
      host?: Entity;
      /**
       * `'brace'` for the `note <pos> [of X] {` opener, closed by a bare
       * `}` instead of `end note`.
       * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnEntity.java:120-146
       */
      closer?: 'brace';
    }
  | { kind: 'freestanding'; alias: string; textLines: string[]; color?: string }
  | { kind: 'link'; position: NotePosition; textLines: string[]; color?: string };

/** True if `line` is the closer for `note` (`}` for a brace note, else `end note`). */
export function isNoteCloser(note: PendingNote, line: string): boolean {
  if (note.kind === 'attached' && note.closer === 'brace') return /^\}\s*$/.test(line);
  return /^end\s*note\s*$/i.test(line);
}

export function stripQuotes(s: string): string {
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) return s.slice(1, -1);
  return s;
}

/**
 * Notes accumulate on the ROOT `StateDiagramAST.notes` array, tagged with the
 * composite scope active when parsed (`scopeId` — mission A4 Phase L iter 9;
 * see `StateNote.scopeId`'s doc, ast.ts) — the DOT-graph builders
 * (state-composite-pass.ts / the core svek driver) route each note into the
 * svek pass that owns its declaring scope, mirroring upstream's
 * `quarkInContext`-based leaf placement.
 *
 * Append an attached (`note <pos> [of <State>]`) note with a generated id.
 * Returns the generated id so the caller can update `lastEntity` — upstream
 * unconditionally sets `lastEntity` to every leaf it creates, notes included
 * (`reallyCreateLeaf`, `CucaDiagram.java:218-228`; the note's own leaf is made
 * by `state-note-entities.ts`, cms T8).
 */
export function addNote(
  ast: StateDiagramAST,
  position: NotePosition,
  target: string,
  text: string,
  opts: { implicitTarget: boolean; scopeId: string; creationIndex?: number; color?: string; url?: string },
): string {
  const notes = (ast.notes ??= []);
  const id = `__note_${notes.length}`;
  notes.push({
    id,
    target: stripQuotes(target),
    ...(opts.implicitTarget ? { implicitTarget: true } : {}),
    position,
    text,
    scopeId: opts.scopeId,
    ...(opts.creationIndex !== undefined ? { creationIndex: opts.creationIndex } : {}),
    ...(opts.color !== undefined ? { color: opts.color } : {}),
    ...(opts.url !== undefined ? { url: opts.url } : {}),
  });
  return id;
}

export function addFreestandingNote(
  ast: StateDiagramAST,
  alias: string,
  text: string,
  scopeId: string,
  opts?: { creationIndex?: number; color?: string },
): string {
  const id = stripQuotes(alias);
  (ast.notes ??= []).push({
    id,
    text,
    scopeId,
    ...(opts?.creationIndex !== undefined ? { creationIndex: opts.creationIndex } : {}),
    ...(opts?.color !== undefined ? { color: opts.color } : {}),
  });
  return id;
}

/** {@link finalizePendingNote} for an attached note. */
function finalizeAttachedNote(
  ps: ParseState,
  note: Extract<PendingNote, { kind: 'attached' }>,
  scopeId: string,
  text: string,
): string | undefined {
  if (note.host === undefined || note.target === undefined) return undefined;
  // `lines.subExtract(1, 1).expandsNewline(false).removeEmptyColumns().toDisplay()` (`CommandFactoryNoteOnEntity.java:251-253`).
  const display = BlocLines.fromArray(note.textLines).removeEmptyColumns().toDisplay();
  if (addKermorGroupNote(ps, note.host, note.position, display, note.color)) return undefined;
  const id = addNote(ps.ast, note.position, note.target, text, {
    implicitTarget: note.implicitTarget,
    scopeId,
    ...(note.color !== undefined ? { color: note.color } : {}),
    ...(note.url !== undefined ? { url: note.url } : {}),
  });
  createAttachedNote(ps, note.host, ps.ast.notes!.at(-1)!, note.position);
  return id;
}

/**
 * Finalizes a multi-line note at its closer, on the note kind's own pass: an attached note becomes its NOTE leaf and
 * link on its host (`createAttachedNote`), a free note its NOTE leaf (`createFreeNote`), a link note goes on
 * `getLastLink()`'s transition. The opener already raised each command's error. Returns the new leaf's record id
 * (the new `lastEntity`); a link note has none (`CommandFactoryNoteOnLink` never sets `lastEntity`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:298-301
 */
export function finalizePendingNote(ps: ParseState, note: PendingNote, scopeId: string): string | undefined {
  if (note.error !== undefined) {
    ps.executionError = note.error;
    return undefined;
  }
  const text = removeEmptyColumns(note.textLines).join('\n');
  if (note.kind === 'attached') {
    return finalizeAttachedNote(ps, note, scopeId, text);
  }
  if (note.kind === 'link') {
    const t = lastLinkTransition(ps);
    // `lines.subExtract(1, 1).expandsNewline(false).removeEmptyColumns().toDisplay()`: one element per line.
    // @see CommandFactoryNoteOnLink.java:147-151
    const display = BlocLines.fromArray(note.textLines).removeEmptyColumns().toDisplay();
    if (typeof t !== 'string') applyNoteOnLink(t, display, note.position, note.color);
    return undefined;
  }
  const id = addFreestandingNote(ps.ast, note.alias, text, scopeId, {
    ...(note.color !== undefined ? { color: note.color } : {}),
  });
  createFreeNote(ps, note.alias, ps.ast.notes!.at(-1)!);
  return id;
}

/**
 * `note [pos] on|of link [#color] : text` (CommandFactoryNoteOnLink,
 * single-line form) — a note attached to the LAST transition parsed, not to
 * a state. Matched BEFORE the attached-note commands (which require an
 * explicit `left|right|top|bottom` position and would otherwise treat a
 * position-less `note on link:` as a bare `note <pos>` targeting
 * `lastEntity`, or read `link` as a literal state id). Position is
 * OPTIONAL (default BOTTOM, applied by the caller) — mirrors upstream's
 * `(right|left|top|bottom)?` regex leaf, unlike the attached-note commands'
 * mandatory position.
 * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnLink.java:76-91
 */
export const NOTE_ON_LINK_RE = new RegExp(
  // stdd T5b: the colour is captured (`ColorParser.simpleColor(ColorType.BACK)`, `CommandFactoryNoteOnLink.java:106-108`).
  String.raw`^note\s+(left|right|top|bottom)?\s*(?:on|of)\s+link` + NOTE_COLOR_CAPTURE + String.raw`\s*:\s*(.+)$`,
  'i',
);

/**
 * `note [pos] on|of link [#color]` (CommandFactoryNoteOnLink, multi-line
 * form) — same target/position rule as `NOTE_ON_LINK_RE`, opens a block
 * closed by `end note` (no bracket variant upstream). Anchored at `$` with
 * no colon so it never overlaps the single-line form.
 * @see ~/git/plantuml/.../command/note/CommandFactoryNoteOnLink.java:93-102
 */
export const NOTE_ON_LINK_MULTI_RE = new RegExp(
  String.raw`^note\s+(left|right|top|bottom)?\s*(?:on|of)\s+link` + NOTE_COLOR_CAPTURE + String.raw`\s*$`,
  'i',
);

/**
 * Attach the note `display` to the core link of `last`, the transition of `getLastLink()` (cms T8,
 * `state-note-entities.ts#lastLinkTransition`): `link.addNote(CucaNote.build(display, position, colors))`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnLink.java#executeInternal
 */
export function applyNoteOnLink(last: Transition, display: Display, position: NotePosition, color?: string): void {
  // stdd T5b: `link.addNote(CucaNote.build(display, position, colors))` (`CommandFactoryNoteOnLink.java:217-218`).
  last.link?.addNote(CucaNote.build(display, POSITION_OF[position], noteColorsOf(color)));
}
