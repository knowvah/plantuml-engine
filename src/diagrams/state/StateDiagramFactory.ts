/**
 * `StateDiagramFactory`: the commands of a state diagram, in upstream's registration order, which decides the command
 * that claims a line (clst D3). The commands act on the {@link StateDiagram}; `parser.ts#parseState` then projects it onto
 * the AST layout reads.
 *
 * The note, map and json commands are core's and know no AST: the hooks below keep what they wrote in
 * `StateDiagram#records` (clst D4). PORT-ONLY, they retire with the projection (#303/#304).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/StateDiagramFactory.java:71-122
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Position } from '../../core/abel/Position.js';
import { CommandHideShow2 } from '../../core/classdiagram/command/CommandHideShow2.js';
import { CommandRemoveRestore } from '../../core/classdiagram/command/CommandRemoveRestore.js';
import { CommandUrl } from '../../core/classdiagram/command/CommandUrl.js';
import { addCommonCommands1 } from '../../core/command/CommonCommands.js';
import { CommandFootboxIgnored } from '../../core/command/CommandFootboxIgnored.js';
import { CommandRankDir } from '../../core/command/CommandRankDir.js';
import { CommandFactoryNote } from '../../core/command/note/CommandFactoryNote.js';
import { CommandFactoryNoteOnEntity } from '../../core/command/note/CommandFactoryNoteOnEntity.js';
import { CommandFactoryNoteOnLink } from '../../core/command/note/CommandFactoryNoteOnLink.js';
import type { NoteRecord } from '../../core/command/note/note-command-support.js';
import { ParserPass } from '../../core/command/ParserPass.js';
import {
  type FactoryCommand,
  multiLine,
  PSystemCommandFactory,
  singleLine,
} from '../../core/command/PSystemCommandFactory.js';
import { BodierJSon } from '../../core/cucadiagram/BodierJSon.js';
import { CommandCreateJson } from '../../core/objectdiagram/command/CommandCreateJson.js';
import { CommandCreateJsonSingleLine } from '../../core/objectdiagram/command/CommandCreateJsonSingleLine.js';
import { CommandCreateMap } from '../../core/objectdiagram/command/CommandCreateMap.js';
import { RegexLeaf } from '../../core/regex/RegexLeaf.js';
import { RegexOr } from '../../core/regex/RegexOr.js';
import type { RegexResult } from '../../core/regex/RegexResult.js';
import type { NotePosition, State, StateNote } from './ast.js';
import { CommandAddField } from './command/CommandAddField.js';
import { CommandConcurrentState } from './command/CommandConcurrentState.js';
import { CommandCreatePackage2 } from './command/CommandCreatePackage2.js';
import { CommandCreatePackageState } from './command/CommandCreatePackageState.js';
import { CommandCreateState } from './command/CommandCreateState.js';
import { CommandEndState } from './command/CommandEndState.js';
import { CommandLinkState } from './command/CommandLinkState.js';
import { CommandLinkStateReverse } from './command/CommandLinkStateReverse.js';
import { recordLeaf } from './command/state-declaration.js';
import { entityTick, scopeIdOf } from './state-scopes.js';
import type { StateDiagram } from './StateDiagram.js';

/** The AST's name of each side. */
const POSITION_NAMES: Readonly<Record<Position, NotePosition>> = {
  [Position.RIGHT]: 'right',
  [Position.LEFT]: 'left',
  [Position.BOTTOM]: 'bottom',
  [Position.TOP]: 'top',
};

/** A state's id or a note's: what the layout calls an entity a note can be on. */
function recordIdOf(diagram: StateDiagram, entity: Entity): string {
  return diagram.records.noteOf.get(entity)?.id ?? entity.getName();
}

/** PORT-ONLY (D4): the `StateNote` of a note leaf the two note commands made. */
function onNote(written: NoteRecord, diagram: StateDiagram): void {
  const { note, host, position, implicitHost, lines, color } = written;
  const { noteOf } = diagram.records;
  const record: StateNote = {
    id: host === undefined ? note.getName() : `__note_${noteOf.size}`,
    ...(host === undefined ? {} : { target: recordIdOf(diagram, host) }),
    ...(implicitHost === true ? { implicitTarget: true as const } : {}),
    ...(position === undefined ? {} : { position: POSITION_NAMES[position] }),
    text: lines.join('\n'),
    scopeId: scopeIdOf(diagram.getCurrentGroup()),
    creationIndex: entityTick(note),
    ...(color === undefined ? {} : { color }),
    entity: note,
  };
  noteOf.set(note, record);
}

/** PORT-ONLY (D4): the record of a map or json leaf, with the value a json leaf holds. */
function onLeaf(entity: Entity, arg: RegexResult, diagram: StateDiagram): void {
  const record: State = recordLeaf(diagram.records, entity, arg);
  const bodier = entity.getBodier();
  const json = bodier instanceof BodierJSon ? bodier.getJson() : undefined;
  if (json !== undefined) record.jsonValue = json;
}

/** @see StateDiagramFactory.java:71-122 */
export class StateDiagramFactory extends PSystemCommandFactory<StateDiagram> {
  /** @see StateDiagramFactory.java:83-120 */
  protected override initCommandsList(cmds: FactoryCommand<StateDiagram>[]): void {
    cmds.push(
      singleLine('CommandFootboxIgnored', new CommandFootboxIgnored<StateDiagram>()),
      singleLine('CommandRankDir', new CommandRankDir<StateDiagram>()),
      singleLine('CommandRemoveRestore', new CommandRemoveRestore()),
      singleLine('CommandCreateState', new CommandCreateState()),
      singleLine('CommandLinkState', new CommandLinkState()),
      singleLine('CommandLinkStateReverse', new CommandLinkStateReverse()),
      singleLine('CommandCreatePackageState', new CommandCreatePackageState()),
      singleLine('CommandCreatePackage2', new CommandCreatePackage2()),
      singleLine('CommandEndState', new CommandEndState()),
      singleLine('CommandAddField', new CommandAddField()),
      singleLine('CommandConcurrentState', new CommandConcurrentState()),
    );
    addNoteCommands(cmds);
    cmds.push(
      multiLine('CommandCreateMap', new CommandCreateMap({ onLeaf })),
      multiLine('CommandCreateJson', new CommandCreateJson({ onLeaf })),
      singleLine('CommandCreateJsonSingleLine', new CommandCreateJsonSingleLine({ onLeaf })),
    );
    addCommonCommands1(cmds);
    cmds.push(singleLine('CommandHideShow2', new CommandHideShow2()));
  }
}

/** @see StateDiagramFactory.java:97-112 */
function addNoteCommands(cmds: FactoryCommand<StateDiagram>[]): void {
  const factoryNoteOnEntityCommand = new CommandFactoryNoteOnEntity(
    'state',
    new RegexOr('CODE', new RegexLeaf('[%pLN_.]+'), new RegexLeaf('[%g][^%g]+[%g]')),
    ParserPass.THREE,
    { onNote },
  );
  const factoryNoteOnLinkCommand = new CommandFactoryNoteOnLink(ParserPass.TWO);
  const factoryNoteCommand = new CommandFactoryNote({ onNote });
  cmds.push(
    multiLine('CommandFactoryNoteOnEntity', factoryNoteOnEntityCommand.createMultiLine(true)),
    multiLine('CommandFactoryNoteOnEntity', factoryNoteOnEntityCommand.createMultiLine(false)),
    singleLine('CommandFactoryNoteOnEntity', factoryNoteOnEntityCommand.createSingleLine()),
    singleLine('CommandFactoryNoteOnLink', factoryNoteOnLinkCommand.createSingleLine()),
    multiLine('CommandFactoryNoteOnLink', factoryNoteOnLinkCommand.createMultiLine(false)),
    singleLine('CommandUrl', new CommandUrl()),
    singleLine('CommandFactoryNote', factoryNoteCommand.createSingleLine()),
    multiLine('CommandFactoryNote', factoryNoteCommand.createMultiLine(false)),
  );
}
