/**
 * parse-state-notes.ts -- the note commands' state mutation, split out of `parse-state.ts` (500-line cap, dss T3a added
 * `note on link` colours). Regex classification lives in `note-grammar.ts`; node/link creation and `lastEntityId`
 * stay on the shared `ParseState` helpers.
 */
import { extractNodeStereotype, makeNode, resolveNewlineEscapes } from './parse-helpers.js';
import { removeEmptyColumns } from './note-columns.js';
import {
  noteAttachment,
  resolvePosition,
  type NoteDecor,
  type NoteOpenMatch,
  type NotePosition,
} from './note-grammar.js';
import type { DescriptiveNode } from './ast.js';
import { declareNode, type ParseState } from './parse-state.js';
import { addDescriptionLink, newNoteLink } from './link-entities.js';
import type { Entity } from '../../core/abel/Entity.js';
import { ColorType } from '../../core/abel/ColorType.js';
import type { Colors } from '../../core/abel/Colors.js';
import { CucaNote } from '../../core/abel/CucaNote.js';
import { fromString, Position, withRankdir } from '../../core/abel/Position.js';
import type { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import { NoteColorParam } from '../../core/skin/ColorParam.js';
import { PragmaKey } from '../../core/skin/PragmaKey.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { BlocLines } from '../../core/utils/BlocLines.js';
import { colorsOrRefusal, commandColors, writtenColors } from './description-entity-attributes.js';
import type { LeafOptions } from './parse-state-entities.js';

// ---------------------------------------------------------------------------
// Note commands (CommandFactoryNote / CommandFactoryNoteOnEntity /
// CommandFactoryNoteOnLink) — regex classification lives in note-grammar.ts;
// state mutation (node/link creation, lastEntityId) stays here.
// ---------------------------------------------------------------------------

/** Notes are ordinary leaves upstream (EntityImageNote/svek) — `declareNode`
 *  already updates `lastEntityId` since a note node never sets
 *  `declaredAsGroup`. */
function emitNoteLeaf(
  state: ParseState,
  id: string,
  text: string,
  decor?: NoteDecor,
  options?: LeafOptions,
): Entity | undefined {
  // A note's text is a Display like any other, so `\n`/`\r`/`\l` escapes
  // split it into lines (`Display.getWithNewlines`, which every note command
  // routes its text through). Without this a `note left: a\nb\nc` measured
  // as ONE very wide line — berufi-69-dara369's note came out 447.24×23
  // against the jar's 194.39×49 (S1L-e).
  // CommandFactoryNoteOnEntity.java:331-336: `note.setStereotype(stereotype)`,
  // `note.setColors(colors)`.
  const labels = decor?.stereotype === undefined ? [] : (extractNodeStereotype(decor.stereotype)?.stereotypes ?? []);
  return declareNode(
    state,
    makeNode(
      id,
      resolveNewlineEscapes(text),
      'note',
      labels.length > 0 ? labels : undefined,
      decor?.color,
      undefined,
      undefined,
      { url: decor?.url },
    ),
    options,
  );
}

/** A free note's code must be new: `CommandFactoryNote.java:206-209` refuses `Note already created: <name>`. */
const FREE_NOTE: LeafOptions = { existsError: 'Note already created: ' };

/** Upstream's own wording, verbatim — `CommandFactoryNoteOnEntity.java:301`. */
const NOTHING_TO_NOTE_TO = 'Nothing to note to';
const NO_SUCH_COLOR = 'No such color';
/** @see CommandFactoryNoteOnEntity.java:303 */
const NOT_KNOWN = 'Not known: ';

/** `CommandFactoryNoteOnEntity.java:327`: `diagram.getUniqueSequence("GMN")`
 *  draws one value from the shared `cpt1` counter (the quark name
 *  `GMN<n>`) BEFORE `reallyCreateLeaf` (:329) assigns the leaf's own uid. */
function emitGeneratedNoteLeaf(state: ParseState, text: string, decor: NoteDecor): [string, Entity | undefined] {
  const id = state.diagram.getUniqueSequence('GMN');
  return [id, emitNoteLeaf(state, id, text, decor)];
}

/** A note's host: the entity and the record the AST keeps for it. */
interface NoteHost {
  readonly record: DescriptiveNode;
  readonly entity: Entity;
}

/** The note's host: the named entity (`quarkInContext(true, id)`), else the last leaf created. */
function noteHost(state: ParseState, targetId: string | undefined): NoteHost | undefined {
  const d = state.diagram;
  const entity = targetId === undefined ? d.getLastEntity() : hostEntityOf(state, targetId);
  if (entity === undefined) return undefined;
  const record = d.getNode(entity);
  return record === undefined ? undefined : { record, entity };
}

function hostEntityOf(state: ParseState, targetId: string): Entity | undefined {
  const quark = state.diagram.quarkInContextSafe(true, targetId);
  return quark.isFail() ? undefined : quark.get().getData();
}

/**
 * The written colours, then the stereotype's `skinparam note...Color<<x>>`. @see
 * CommandFactoryNoteOnEntity.java:327-335
 */
function groupNoteColors(state: ParseState, decor: NoteDecor): Colors {
  const colors = writtenColors(decor.color, ColorType.BACK);
  if (decor.stereotype === undefined) return colors;
  const { noteBackground, noteBorder } = NoteColorParam;
  const skinParam = state.diagram.getSkinParam();
  return colors.applyStereotypeForNote(Stereotype.build(decor.stereotype, true), skinParam, noteBackground, noteBorder);
}

/**
 * `!pragma kermor on`, a note on a GROUP: `cl1.addNote(display, position, colors)`, no leaf and no link
 * (`CommandFactoryNoteOnEntity.java:337-340`). `Cluster#getCucaNote` reads only the first TOP and BOTTOM note.
 */
function attachKermorGroupNote(
  state: ParseState,
  host: Entity,
  note: NoteText,
  decor: NoteDecor,
  position: NotePosition,
): void {
  const colors = colorsOrRefusal(state, () => groupNoteColors(state, decor));
  if (colors === undefined) return;
  host.addNote(note.display, entityNotePosition(position, state.diagram.getSkinParam().getRankdir()), colors);
}

/**
 * `Position.valueOf(POSITION).withRankdir(rankdir)` (`CommandFactoryNoteOnEntity.java:325-326`); the entity form
 * always writes its position.
 */
function entityNotePosition(position: NotePosition, rankdir: Rankdir): Position {
  return withRankdir(fromString(position), rankdir);
}

/**
 * CommandFactoryNoteOnEntity.executeInternal (:295-323): resolves cl1 (the `of X` target, or `getLastEntity()` when
 * CODE is omitted) BEFORE creating the note leaf. The "Nothing to note to" refusal is `executeNoteOpen`'s, before this
 * runs (`PSystemCommandFactory.java:169-175`). An explicit `of X` that does not resolve is "Not known: X"
 * (:301-303).
 */
function attachNoteToEntity(
  state: ParseState,
  position: NotePosition,
  targetId: string | undefined,
  note: NoteText,
  decor: NoteDecor,
): void {
  const target = noteHost(state, targetId);
  if (target === undefined) {
    // CommandFactoryNoteOnEntity.java:301-303: a named host whose quark holds no entity.
    if (targetId !== undefined) state.executionError = NOT_KNOWN + targetId;
    return;
  }
  const { record, entity: host } = target;
  if (state.diagram.getPragma().isTrue(PragmaKey.KERMOR) && record.declaredAsGroup === true) {
    attachKermorGroupNote(state, host, note, decor, position);
    return;
  }
  const pos = resolvePosition(position, state.ast.rankdir);
  // `CommandFactoryNoteOnEntity.java:327`: the note's quark name is `GMN<n>`, `n` being the
  // `getUniqueSequence("GMN")` value `emitGeneratedNoteLeaf` draws next from the shared counter.
  const [noteId, leaf] = emitGeneratedNoteLeaf(state, note.text, decor);
  if (leaf === undefined) return;
  const ends = noteAttachment(pos, targetId ?? record.id, noteId);
  // CommandFactoryNoteOnEntity.java:342-360: a real `new Link(...)` (goDashed
  // LinkType), consuming its own `lnkN` uid from the shared counter -- see
  // DescriptiveLink.creationIndex's doc comment.
  const fromNote = ends.from === noteId;
  const link = newNoteLink(state, fromNote ? leaf : host, fromNote ? host : leaf, ends.length);
  // The note link's record never carried `styleGeneration` (layout reads the note's own); kept as it was.
  addDescriptionLink(state, { ...ends, style: 'dashed', arrowHead: 'none' }, link, false);
}

/** `Position.valueOf(POSITION)`, BOTTOM when absent (`CommandFactoryNoteOnLink.java:196-199`). */
function noteLinkPosition(position: NotePosition | undefined): Position {
  return position === undefined ? Position.BOTTOM : fromString(position);
}

/** A link note's written text, for the AST record layout reads, and the display its core `CucaNote` holds. */
interface NoteText {
  readonly text: string;
  readonly display: Display;
}

/**
 * `CommandFactoryNoteOnLink#executeInternal`: `diagram.getLastLink()`, error
 * out when there is none, then `link.addNote(CucaNote.build(display,
 * position, colors))`.
 *
 * The note is a FIELD, never appended to `link.label` (mission
 * `edge-label-box-followups` D1): upstream keeps `Link#getNote()` separate
 * and `SvekEdge.java:307-326` merges a note IMAGE into the label block --
 * `EntityImageNoteLink`'s own padding is ~31x20 larger than the raw text, so
 * folding the text in under-reserved every `note on link` box in the corpus
 * (`fogiku-22-gone205` 51x15 against the jar's 80x33).
 *
 * `Link#addNote` is a plain `this.note = note` (`abel/Link.java:332-334`) --
 * NOT an append -- so a second `note on link` targeting the same last link
 * REPLACES the first, including its position. Mirrored by assignment.
 *
 * `position ?? 'bottom'` is upstream's own default, applied here (the
 * executor) rather than in the grammar: `Position position = Position.BOTTOM;
 * if (arg.get("POSITION", 0) != null) position = Position.valueOf(...)`.
 */
function attachNoteToLastLink(
  state: ParseState,
  { text, display }: NoteText,
  position: NotePosition | undefined,
  color: string | undefined,
): void {
  const last = state.diagram.getLastLink();
  if (last === undefined) {
    state.executionError = NO_LINK_DEFINED;
    return;
  }
  const colors = commandColors(state, color, ColorType.BACK);
  if (colors === undefined) return;

  last.addNote(CucaNote.build(display, noteLinkPosition(position), colors));
  const link = state.diagram.getLinkRecord(last);
  if (link === undefined) return;
  link.linkNote = text;
  link.linkNotePosition = position ?? 'bottom';
  // `Link#addNote` replaces the whole `CucaNote`, colours included.
  if (color === undefined) delete link.linkNoteColor;
  else link.linkNoteColor = color;
}

/**
 * T8b (unknown-bucket-routing-repair): upstream's shared `executeInternal`
 * (`CommandFactoryNoteOnEntity.java:295-303`) resolves cl1 BEFORE the note
 * (or its pending block) is ever created — CODE omitted AND no
 * `lastEntity` returns `CommandExecutionResult.error("Nothing to note to")`.
 * Checked HERE, at the OPEN line, for both the single-line and multi-line
 * forms — the multi-line form's actual upstream check runs at `end note`/
 * `}` once the body is known, but the body plays no part in this
 * condition, and the refusal's line number is not otherwise observable
 * through the routing/refusal gates (D3; mirrors the identical choice in
 * `class/class-command-notes.ts`'s `refuseNothingToNoteTo`, T7).
 */
function needsNothingToNoteTo(state: ParseState, targetId: string | undefined): boolean {
  return targetId === undefined && state.diagram.getLastEntity() === undefined;
}

/** The `on-entity-single` and `on-entity-open` arms of `executeNoteOpen`,
 *  split out to keep that function under the project's NLOC cap. Both share
 *  the same "Nothing to note to" guard — see `needsNothingToNoteTo`'s doc. */
function executeNoteOnEntityOpen(
  state: ParseState,
  m: Extract<NoteOpenMatch, { kind: 'on-entity-single' | 'on-entity-open' }>,
): void {
  if (needsNothingToNoteTo(state, m.targetId)) {
    state.executionError = NOTHING_TO_NOTE_TO;
    return;
  }
  if (m.kind === 'on-entity-single') {
    const display = Display.getWithNewlines(state.diagram.getPragma(), m.text);
    attachNoteToEntity(state, m.position, m.targetId, { text: m.text, display }, m.decor);
    return;
  }
  state.pendingNote = {
    kind: 'on-entity',
    terminator: m.terminator,
    lines: [],
    position: m.position,
    targetId: m.targetId,
    decor: m.decor,
  };
}

const NO_LINK_DEFINED = 'No link defined';

export function executeNoteOpen(state: ParseState, m: NoteOpenMatch): void {
  if (m.kind === 'on-link-single') {
    // `CommandFactoryNoteOnLink.java:204-206`: `getLastLink() == null` -> error("No link defined").
    if (state.diagram.getLastLink() === undefined) {
      state.executionError = NO_LINK_DEFINED;
      return;
    }
    const display = Display.getWithNewlines(state.diagram.getPragma(), m.text);
    attachNoteToLastLink(state, { text: m.text, display }, m.position, m.color);
    return;
  }
  if (m.kind === 'on-link-open') {
    state.pendingNote = {
      kind: 'on-link',
      terminator: 'endnote',
      lines: [],
      position: m.position,
      color: m.color,
    };
    return;
  }
  // `getIHtmlColorSet().getColor(s)` takes one colour, not the attribute form (`CommandFactoryNote.java:201-203`).
  if ((m.kind === 'floating-single' || m.kind === 'floating-open') && /[;:]/.test(m.decor.color ?? '')) {
    state.executionError = NO_SUCH_COLOR;
    return;
  }
  if (m.kind === 'floating-single') {
    emitNoteLeaf(state, m.id, m.text, m.decor, FREE_NOTE);
    return;
  }
  if (m.kind === 'floating-open') {
    state.pendingNote = { kind: 'floating', terminator: 'endnote', lines: [], id: m.id, decor: m.decor };
    return;
  }
  executeNoteOnEntityOpen(state, m);
}

/** CommandMultilines2.executeNow: fires once the terminator line is seen,
 *  joining the accumulated body lines into the note's Display text. */
export function closePendingNote(state: ParseState): void {
  const pending = state.pendingNote;
  if (pending === undefined) return;
  state.pendingNote = undefined;
  if (pending.kind === 'on-link') {
    // `lines.subExtract(1, 1).expandsNewline(false).removeEmptyColumns().toDisplay()`: one element per line
    // (`CommandFactoryNoteOnLink.java:148-152`).
    const display = BlocLines.fromArray(pending.lines).removeEmptyColumns().toDisplay();
    const text = removeEmptyColumns(pending.lines).join('\n');
    attachNoteToLastLink(state, { text, display }, pending.position, pending.color);
    return;
  }
  const text = removeEmptyColumns(pending.lines).join('\n');
  if (pending.kind === 'floating') {
    emitNoteLeaf(state, pending.id, text, pending.decor, FREE_NOTE);
    return;
  }
  // `lines.subExtract(1, 1).expandsNewline(false).removeEmptyColumns().toDisplay()`, which a kermor group's note keeps
  // (`CommandFactoryNoteOnEntity.java:251-253`).
  const display = BlocLines.fromArray(pending.lines).removeEmptyColumns().toDisplay();
  attachNoteToEntity(state, pending.position, pending.targetId, { text, display }, pending.decor);
}
