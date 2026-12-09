/**
 * cms T8: notes are `LeafType.NOTE` entities, as the three note commands make them.
 *
 * - `CommandFactoryNoteOnEntity#executeInternal` (pass THREE): the host is `quarkInContext(true, cleanId(code))`'s
 *   entity, or `getLastEntity()` when no `of` is written ("Not known: X" / "Nothing to note to"); then a `GMN<n>`
 *   name (`getUniqueSequence("GMN")`, one tick), the note leaf (one tick), and a dashed NONE/NONE link between note and
 *   host whose direction and length follow the position (one tick).
 * - `CommandFactoryNote#executeInternal` (a free `note as N`): `quarkInContext(false, cleanId(alias))`; an entity
 *   there is "Note already created: N", else the note leaf.
 * - `CommandFactoryNoteOnLink#executeInternal` (pass TWO): the note goes on `getLastLink()` ("No link defined").
 *
 * The AST keeps each note's `StateNote` record (`ParseState.noteOf`), bound to its entity, and the projection lists
 * the notes from the diagram's NOTE leaves in quark order.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { NoSuchColorException } from '../../core/klimt/color/NoSuchColorException.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { Link } from '../../core/abel/Link.js';
import { LinkArg } from '../../core/abel/LinkArg.js';
import { Position, withRankdir } from '../../core/abel/Position.js';
import { LinkDecor } from '../../core/decoration/LinkDecor.js';
import { LinkType } from '../../core/decoration/LinkType.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { PragmaKey } from '../../core/skin/PragmaKey.js';
import type { NotePosition, StateNote, Transition } from './ast.js';
import type { ParseState } from './state-parse-state.js';
import { rankdirOf } from './state-ast-walk.js';

/** `CommandExecutionResult.error` texts of the three commands. */
const NOTHING_TO_NOTE_TO = 'Nothing to note to';
const NO_LINK_DEFINED = 'No link defined';

/** This port's position names to upstream's `Position`. */
export const POSITION_OF: Readonly<Record<NotePosition, Position>> = {
  left: Position.LEFT,
  right: Position.RIGHT,
  top: Position.TOP,
  bottom: Position.BOTTOM,
};

/** `color().getColor(arg, colorSet)` over a note's `#...` token (`CommandFactoryNoteOnLink.java#executeInternal`). */
export function noteColorsOf(color: string | undefined): Colors {
  return color === undefined ? Colors.empty() : Colors.parse(color, HColorSet.instance(), ColorType.BACK);
}

/** `CommandExecutionResult.badColor()`'s message and score (`CommandExecutionResult.java:85-87`). */
export const NO_SUCH_COLOR = 'No such color';
export const BAD_COLOR_SCORE = 10;

/** "No such color" (`CommandExecutionResult.badColor()`, score 10) when the note's colour token names no colour. */
export function badNoteColor(color: string | undefined): boolean {
  try {
    noteColorsOf(color);
    return false;
  } catch (error) {
    if (error instanceof NoSuchColorException) return true;
    throw error;
  }
}

/** The record id of an entity: a note's own id, a state's id, else its name. */
export function recordIdOf(ps: ParseState, entity: Entity): string {
  return ps.noteOf.get(entity)?.id ?? ps.stateOf.get(entity)?.id ?? entity.getName();
}

/**
 * The host of an attached note, or the command's error: `getLastEntity()` without `of`, else the entity at
 * `quarkInContext(true, cleanId(code))`. @see CommandFactoryNoteOnEntity.java#executeInternal
 */
export function noteHost(ps: ParseState, code: string | undefined): Entity | string {
  if (code === undefined) return ps.diagram.getLastEntity() ?? NOTHING_TO_NOTE_TO;
  const idShort = ps.diagram.cleanId(code) as string;
  return ps.diagram.quarkInContext(true, idShort).getData() ?? `Not known: ${idShort}`;
}

/** The record of a note leaf, bound both ways. */
function bindNote(ps: ParseState, entity: Entity, note: StateNote): void {
  ps.noteOf.set(entity, note);
  note.entity = entity;
}

/** The dashed NONE/NONE note link: RIGHT/BOTTOM host -> note, LEFT/TOP note -> host; length 1 beside, 2 above or below. */
function noteLink(ps: ParseState, host: Entity, note: Entity, position: Position): Link {
  const type = new LinkType(LinkDecor.NONE, LinkDecor.NONE).goDashed();
  const fromHost = position === Position.RIGHT || position === Position.BOTTOM;
  const beside = position === Position.RIGHT || position === Position.LEFT;
  const link = new Link(
    undefined,
    ps.diagram,
    ps.diagram.getSkinParam().getCurrentStyleBuilder(),
    fromHost ? host : note,
    fromHost ? note : host,
    type,
    LinkArg.noDisplay(beside ? 1 : 2),
  );
  if (beside) link.setHorizontalSolitary(true);
  return link;
}

/**
 * `CommandFactoryNoteOnEntity`'s note, link and ticks for `note` (its text already joined) on `host`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java#executeInternal
 */
export function createAttachedNote(ps: ParseState, host: Entity, note: StateNote, position: NotePosition): void {
  const rankdir = rankdirOf(ps.ast);
  const tmp = ps.diagram.getUniqueSequence('GMN');
  const quark = ps.diagram.quarkInContext(true, tmp);
  const display = Display.getWithNewlines(ps.diagram.getPragma(), note.text);
  const entity = ps.diagram.reallyCreateLeaf(undefined, quark, display, LeafType.NOTE, undefined);
  note.creationIndex = Number(entity.getUid().slice(3));
  bindNote(ps, entity, note);
  ps.diagram.addLink(noteLink(ps, host, entity, withRankdir(POSITION_OF[position], rankdir)));
}

/**
 * `CommandFactoryNoteOnEntity.java:337-340` (at the pin): under `!pragma kermor`, a note on a group stays on the group
 * (`Entity#addNote`, which keeps TOP and BOTTOM and drops any other side, `Entity.java:139-144`), before the `GMN`
 * tick: no leaf, no link, no record. True when the group took the note, or refused it: the colours are built first
 * (`:327`), and a colour that names none is `SingleLineCommand2.java:178-180`'s / `CommandMultilines2.java:121-122`'s
 * `badColor()`, set on `ps.executionError`.
 */
export function addKermorGroupNote(
  ps: ParseState,
  host: Entity,
  position: NotePosition,
  display: Display,
  color: string | undefined,
): boolean {
  if (!ps.diagram.getPragma().isTrue(PragmaKey.KERMOR) || !host.isGroup()) return false;
  if (badNoteColor(color)) {
    ps.executionError = NO_SUCH_COLOR;
    ps.executionErrorScore = BAD_COLOR_SCORE;
    return true;
  }
  const rankdir = rankdirOf(ps.ast);
  host.addNote(display, withRankdir(POSITION_OF[position], rankdir), noteColorsOf(color));
  return true;
}

/**
 * `CommandFactoryNote`: the free note `alias`, or "Note already created: N".
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNote.java#executeInternal
 */
export function createFreeNote(ps: ParseState, alias: string, note: StateNote): string | undefined {
  const quark = ps.diagram.quarkInContext(false, ps.diagram.cleanId(alias) as string);
  if (quark.getData() !== undefined) return `Note already created: ${quark.getName()}`;
  const display = Display.getWithNewlines(ps.diagram.getPragma(), note.text);
  const entity = ps.diagram.reallyCreateLeaf(undefined, quark, display, LeafType.NOTE, undefined);
  note.creationIndex = Number(entity.getUid().slice(3));
  bindNote(ps, entity, note);
  return undefined;
}

/**
 * `CommandFactoryNoteOnLink`: the record of `getLastLink()` (the last link with no note at either end), or "No link
 * defined". @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnLink.java
 */
export function lastLinkTransition(ps: ParseState): Transition | string {
  const link = ps.diagram.getLastLink();
  if (link === undefined) return NO_LINK_DEFINED;
  return ps.transitionOf.get(link) ?? NO_LINK_DEFINED;
}
