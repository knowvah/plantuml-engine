/**
 * The class note commands' entities through `ClassDiagram` (cmc T4, D6): an attached note is a `NOTE` leaf on a
 * `GMN` quark, a member tip shares one `TIPS` leaf per (host, side), a free note is a `NOTE` leaf on its alias's
 * quark. Each creates in the order its command does, so the `cpt1` ticks are the jar's; the `ClassNote` record the
 * renderer reads is bound beside the entity (D6) until the projection retires (#301/#303).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:308-375
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryTipOnEntity.java:206-232
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNote.java:205-213
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { fromString, withRankdir, type Position } from '../../core/abel/Position.js';
import { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { Quark } from '../../core/plasma/Quark.js';
import type { ClassNote, NotePosition } from './ast.js';
import { parentOf } from './ClassDiagram.js';
import type { UrlInfo } from './class-url.js';
import { fileUnder, groupIdOfQuark, idOfQuark, parentIdOfQuark, recordIdOf } from './class-parse-entities.js';
import { refuseExecution, type ParseState } from './class-parse-state.js';
import { existingEntityOf } from './class-ensure-classifier.js';
import { newNoteLink, newTipLink } from './class-link-entities.js';
import { splitEndpointPort, stripQuotes } from './class-relationship-parser.js';

/** The decorations an attached note or tip carries onto its record. */
export interface NoteDecorations {
  readonly implicitTarget: boolean;
  readonly color?: string | undefined;
  readonly stereotype?: string | undefined;
  readonly url?: UrlInfo | undefined;
}

/** The decorations a free note carries onto its record. */
interface FreeNoteDecorations {
  readonly color?: string | undefined;
  readonly stereotype?: string | undefined;
}

/** The fields every attached record sets, whatever its entity. */
function attachedRecord(
  state: ParseState,
  host: Entity,
  position: NotePosition,
  text: string,
  deco: NoteDecorations,
): ClassNote {
  const d = state.diagram;
  const namespace = d.getCurrentGroup().getQuark().isRoot() ? null : groupIdOfQuark(d.getCurrentGroup().getQuark());
  return {
    id: `__note_${d.getNoteRecords().length}`,
    target: recordIdOf(d, host) ?? idOfQuark(host.getQuark()),
    ...(deco.implicitTarget ? { implicitTarget: true } : {}),
    position,
    text,
    ...(namespace !== null ? { namespace } : {}),
    ...(deco.color !== undefined ? { color: deco.color } : {}),
    ...(deco.stereotype !== undefined ? { stereotype: deco.stereotype } : {}),
    ...(deco.url !== undefined ? { url: deco.url } : {}),
  };
}

/** `Position.valueOf(pos).withRankdir(getRankdir())`: `left to right direction` turns every side a quarter. */
function rotated(state: ParseState, position: NotePosition): Position {
  return withRankdir(fromString(position), state.ast.rankdir === 'LR' ? Rankdir.LEFT_TO_RIGHT : Rankdir.TOP_TO_BOTTOM);
}

/**
 * Binds `record` (to `entity` when it owns one) and files it under `group` (D6): the current group for an attached
 * note or tip, the note quark's parent for a free note.
 */
function bindAndFile(
  state: ParseState,
  entity: Entity | undefined,
  record: ClassNote,
  group = state.diagram.getCurrentGroup().getQuark(),
): void {
  state.diagram.bindNote(entity, record);
  fileUnder(state.diagram, group, record.id);
}

/**
 * `note <pos> of X`: one phantom `getUniqueSequence("GMN")` tick, the `NOTE` leaf on that quark in the current group,
 * then the dashed `Link` to the host. The link is built and added; its tick stays a `phantomSlot` rank because the
 * record, not the link, draws the connector (D6).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:339-375
 */
export function addAttachedNote(
  state: ParseState,
  host: Entity,
  position: NotePosition,
  text: string,
  deco: NoteDecorations,
): string {
  const d = state.diagram;
  const record = attachedRecord(state, host, position, text, deco);
  const quark = d.quarkInContext(true, d.getUniqueSequence('GMN'));
  const note = d.reallyCreateLeaf(
    undefined,
    quark,
    Display.getWithNewlines(d.getPragma(), text),
    LeafType.NOTE,
    undefined,
  );
  // The dashed link goes through `addLink`; its uid tick stays a phantom rank, as the record draws the connector (D6).
  const link = newNoteLink(d, host, note, rotated(state, position));
  d.addLink(link);
  record.link = link;
  record.phantomSlot = true;
  bindAndFile(state, note, record);
  return record.id;
}

/**
 * `note <pos> of X::member`: the (host, side) `TIPS` leaf on quark `X$$$SIDE`, created with its invisible link on
 * the first tip only; every tip is a member entry of that one entity (`putTip`), so a later tip ticks nothing.
 * The quark takes the side after `Position#withRankdir`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryTipOnEntity.java:212-232
 */
export function addMemberTip(
  state: ParseState,
  tip: { readonly host: Entity; readonly hostRaw: string; readonly port: string },
  position: NotePosition,
  text: string,
  deco: NoteDecorations,
): string {
  const d = state.diagram;
  const record = attachedRecord(state, tip.host, position, text, deco);
  const port = stripQuotes(tip.port);
  record.targetPort = port;
  const tips = tipsOf(state, tip, rotated(state, position), record);
  tips.putTip(port, Display.getWithNewlines(d.getPragma(), text));
  return record.id;
}

/** The (host, side) `TIPS` leaf: found, or created with its invisible link; `record` is bound and filed either way. */
function tipsOf(
  state: ParseState,
  tip: { readonly host: Entity; readonly hostRaw: string },
  side: Position,
  record: ClassNote,
): Entity {
  const d = state.diagram;
  const identTip = d.quarkInContext(true, stripQuotes(`${tip.hostRaw}$$$${side}`));
  const found = identTip.getData();
  if (found !== undefined) {
    bindAndFile(state, undefined, record);
    d.bindTipMember(record, found);
    return found;
  }
  const tips = d.reallyCreateLeaf(
    undefined,
    identTip,
    Display.getWithNewlines(d.getPragma(), ''),
    LeafType.TIPS,
    undefined,
  );
  d.addLink(newTipLink(d, tip.host, tips, side));
  bindAndFile(state, tips, record);
  return tips;
}

/**
 * `note "text" as N` / `note as N ... end note`: `quarkInContext(false, cleanId(N))`, refused when it already holds
 * an entity, else a `NOTE` leaf there.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNote.java:205-213
 */
export function addFreeNote(
  state: ParseState,
  alias: string,
  text: string,
  deco: FreeNoteDecorations,
): string | undefined {
  const d = state.diagram;
  const quark = d.quarkInContext(false, d.cleanId(alias) ?? alias); // `CommandFactoryNote.java:207`, throwing
  if (quark.getData() !== undefined) {
    refuseExecution(state, `Note already created: ${quark.getName()}`);
    return undefined;
  }
  const note = d.reallyCreateLeaf(
    undefined,
    quark,
    Display.getWithNewlines(d.getPragma(), text),
    LeafType.NOTE,
    undefined,
  );
  const record = freeNoteRecord(quark, text, deco);
  bindAndFile(state, note, record, parentOf(quark));
  return record.id;
}

/** A free note's record: the quark's id, its parent group's id, the colour and stereotype written. */
function freeNoteRecord(quark: Quark<Entity>, text: string, deco: FreeNoteDecorations): ClassNote {
  const nsId = parentIdOfQuark(quark);
  return {
    id: idOfQuark(quark),
    text,
    ...(nsId !== null ? { namespace: nsId } : {}),
    ...(deco.color !== undefined ? { color: deco.color } : {}),
    ...(deco.stereotype !== undefined ? { stereotype: deco.stereotype } : {}),
  };
}

/**
 * A `note <pos> [of X]` at execution: the host is `getLastEntity()` without `of`, else what `X` names
 * (`quarkInContext(true, cleanId(X)).getData()`); a `X::member` target is a tip. Undefined when there is no host
 * (the caller's `refuseUnknownNoteTarget`/"Nothing to note to" has already answered).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:310-323
 */
export function addNoteOn(
  state: ParseState,
  target: string | undefined,
  position: NotePosition,
  text: string,
  deco: NoteDecorations,
): string | undefined {
  if (deco.implicitTarget || target === undefined) {
    const last = state.diagram.getLastEntity();
    return last === undefined ? undefined : addAttachedNote(state, last, position, text, deco);
  }
  const { id: hostRaw, port } = splitEndpointPort(target);
  const host = existingEntityOf(state, hostRaw);
  if (host === undefined) return undefined;
  if (port === undefined) return addAttachedNote(state, host, position, text, deco);
  return addMemberTip(state, { host, hostRaw, port }, position, text, deco);
}
