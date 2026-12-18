/** `CommandFactoryNote` and `CommandFactoryNoteOnEntity` on a real `StateDiagram`. @see StateDiagramFactory.java:97-112 */
import { describe, expect, it } from 'vitest';

import { ColorType } from '../../../../../src/core/abel/ColorType.js';
import type { Entity } from '../../../../../src/core/abel/Entity.js';
import { GroupType } from '../../../../../src/core/abel/GroupType.js';
import { LeafType } from '../../../../../src/core/abel/LeafType.js';
import { Position } from '../../../../../src/core/abel/Position.js';
import { CommandFactoryNote } from '../../../../../src/core/command/note/CommandFactoryNote.js';
import { CommandFactoryNoteOnEntity } from '../../../../../src/core/command/note/CommandFactoryNoteOnEntity.js';
import type {
  NoteCommandHooks,
  NoteDiagram,
  NoteRecord,
} from '../../../../../src/core/command/note/note-command-support.js';
import type { SingleMultiFactoryCommand } from '../../../../../src/core/command/note/SingleMultiFactoryCommand.js';
import { ParserPass } from '../../../../../src/core/command/ParserPass.js';
import { Display } from '../../../../../src/core/klimt/creole/Display.js';
import { Rankdir } from '../../../../../src/core/klimt/geom/Rankdir.js';
import { RegexLeaf } from '../../../../../src/core/regex/RegexLeaf.js';
import { PragmaKey } from '../../../../../src/core/skin/PragmaKey.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../../../../src/core/stereo/StereotypeDecoration.js';
import { StringLocated } from '../../../../../src/core/tim/StringLocated.js';
import { BlocLines } from '../../../../../src/core/utils/BlocLines.js';
import type { StateDiagram } from '../../../../../src/diagrams/state/StateDiagram.js';
import { diagramWith, linesOf, runBlock, runLine } from '../../../../helpers/state-commands.js';

/** State's `partialPattern`. @see StateDiagramFactory.java:98-99 */
const CODE = new RegexLeaf(1, 'CODE', '([%pLN_.]+|[%g][^%g]+[%g])');

function onEntity(hooks?: NoteCommandHooks): CommandFactoryNoteOnEntity {
  return new CommandFactoryNoteOnEntity('state', CODE, ParserPass.THREE, hooks);
}

/** Runs the source through the flavour that takes it: one line, braces, or `end note`. */
function run(factory: SingleMultiFactoryCommand<NoteDiagram>, diagram: StateDiagram, ...lines: string[]): string {
  if (lines.length === 1) return runLine(factory.createSingleLine(), diagram, lines[0]!, ParserPass.THREE);
  return runBlock(factory.createMultiLine(lines.at(-1) === '}'), diagram, lines, ParserPass.THREE);
}

function notes(diagram: StateDiagram): Entity[] {
  return diagram.leafs().filter((e) => e.getLeafType() === LeafType.NOTE);
}

const BAD_COLOR = 'No such color';

describe('CommandFactoryNoteOnEntity', () => {
  it.each([
    [['note left of A #badcol : hi']],
    [['note left of A #badcol', 'hi', 'end note']],
    [['note left of A #badcol {', 'hi', '}']],
  ])('%j names no colour', (lines) => {
    expect(run(onEntity(), diagramWith(['A']), ...lines)).toBe(BAD_COLOR);
  });

  it('puts tag, stereotype and colour on the GMN leaf and links it to A', () => {
    const diagram = diagramWith(['A']);
    expect(run(onEntity(), diagram, 'note left of A $t1 <<foo>> #pink : hi')).toBe('ok');
    const [note] = notes(diagram);
    expect([note!.getName(), linesOf(note!)]).toEqual(['GMN2', ['hi']]);
    expect([...note!.stereotags()].map((t) => t.getName())).toEqual(['t1']);
    expect(note!.getStereotype()!.getLabel(GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<foo>>');
    expect(note!.getColors().getColor(ColorType.BACK)).toEqual(
      diagram.getSkinParam().getIHtmlColorSet().getColor('pink'),
    );
    const [link] = diagram.getLinks();
    expect([link!.getEntity1(), link!.getEntity2().getName()]).toEqual([note, 'A']);
  });

  it('reads a tag after the stereotype too', () => {
    const diagram = diagramWith(['A']);
    expect(run(onEntity(), diagram, 'note left of A <<foo>> $t1 $t2 : hi')).toBe('ok');
    expect([...notes(diagram)[0]!.stereotags()].map((t) => t.getName())).toEqual(['t1', 't2']);
  });

  it.each([
    ['left', ['GMN2', 'A'], 1, true],
    ['right', ['A', 'GMN2'], 1, true],
    ['top', ['GMN2', 'A'], 2, false],
    ['bottom', ['A', 'GMN2'], 2, false],
  ])('%s decides the link ends and length', (side, ends, length, solitary) => {
    const diagram = diagramWith(['A']);
    expect(run(onEntity(), diagram, `note ${side} of A : hi`)).toBe('ok');
    const link = diagram.getLinks()[0]!;
    expect([link.getEntity1().getName(), link.getEntity2().getName()]).toEqual(ends);
    expect([link.getLength(), link.isHorizontalSolitary()]).toEqual([length, solitary]);
  });

  it('turns the side with the rankdir', () => {
    const diagram = diagramWith(['A']);
    diagram.getSkinParam().setRankdir(Rankdir.LEFT_TO_RIGHT);
    run(onEntity(), diagram, 'note left of A : hi');
    expect(diagram.getLinks()[0]!.getLength()).toBe(2);
  });

  it('goes on the last entity without of, and refuses when there is none or the name is unknown', () => {
    const diagram = diagramWith(['A', 'B']);
    expect(run(onEntity(), diagram, 'note left : hi')).toBe('ok');
    expect(diagram.getLinks()[0]!.getEntity2().getName()).toBe('B');
    expect(run(onEntity(), diagramWith([]), 'note left : hi')).toBe('Nothing to note to');
    expect(run(onEntity(), diagramWith([]), 'note left of Z : hi')).toBe('Not known: Z');
  });

  it('reads the braces and end note blocks, and the url of a block only', () => {
    const diagram = diagramWith(['A']);
    expect(run(onEntity(), diagram, 'note right of A {', '  hi', '  there', '}')).toBe('ok');
    expect(run(onEntity(), diagram, 'note right of "A" [[http://x.com]]', 'hi', 'endnote')).toBe('ok');
    expect(run(onEntity(), diagram, 'note right of A [[http://x.com]] : hi')).toBe('ok');
    const [brace, block, line] = notes(diagram);
    expect(linesOf(brace!)).toEqual(['hi', 'there']);
    expect(block!.getUrl99()!.getUrl()).toBe('http://x.com');
    expect(line!.getUrl99()).toBeUndefined();
  });

  it('keeps the note on a group under !pragma kermor', () => {
    const diagram = diagramWith([]);
    const quark = diagram.quarkInContext(true, 'G');
    diagram.gotoGroup(undefined, quark, Display.getWithNewlines(diagram.getPragma(), 'G'), GroupType.STATE);
    diagram.endGroup();
    diagram.getPragma().define(PragmaKey.KERMOR, 'true');
    expect(run(onEntity(), diagram, 'note top of G : hi')).toBe('ok');
    expect(notes(diagram)).toEqual([]);
    expect(diagram.getLinks()).toEqual([]);
    expect(quark.getData()!.getNotes(Position.TOP)).toHaveLength(1);
  });

  it('lays the stereotype skin parameters under the colours', () => {
    const diagram = diagramWith(['A'], { 'noteBackgroundColor<<foo>>': 'lime' });
    expect(run(onEntity(), diagram, 'note left of A <<foo>> : hi')).toBe('ok');
    expect(notes(diagram)[0]!.getColors().getColor(ColorType.BACK)).toEqual(
      diagram.getSkinParam().getIHtmlColorSet().getColor('lime'),
    );
  });

  it('runs on its own pass', () => {
    const passes = [ParserPass.ONE, ParserPass.TWO, ParserPass.THREE];
    const commands = [onEntity().createSingleLine(), onEntity().createMultiLine(true)];
    for (const c of commands) expect(passes.map((p) => c.isEligibleFor(p))).toEqual([false, false, true]);
  });

  it('records what was written', () => {
    const seen: NoteRecord[] = [];
    const diagram = diagramWith(['A']);
    const factory = onEntity({ onNote: (r) => seen.push(r) });
    run(factory, diagram, 'note left #pink [[http://x.com]]', 'a', '', 'b', 'end note');
    expect(seen).toEqual([
      {
        note: notes(diagram)[0],
        host: diagram.quarkInContext(true, 'A').getData(),
        position: Position.LEFT,
        implicitHost: true,
        lines: ['a', '', 'b'],
        color: '#pink',
        url: '[[http://x.com]]',
      },
    ]);
  });

  it('explains both flavours', () => {
    const line = new StringLocated('note left of "A" $t <<s>> #pink [[http://x.com]] : hi', undefined);
    expect(onEntity().createSingleLine().explain(line)).toBe(
      'Adding a note on the left of \'A\' labelled "hi", stereotype <<s>>, tagged $t, background color #pink' +
        ' (the URL is currently ignored)',
    );
    const block = BlocLines.fromArray(['note top [[http://x.com]]', 'hi', 'end note']);
    expect(onEntity().createMultiLine(false).explain(block)).toBe(
      'Adding a note on the top of the last entity with 1 line of text, with a URL link',
    );
  });
});

describe('CommandFactoryNote', () => {
  it('makes a named note once', () => {
    const diagram = diagramWith(['A']);
    expect(run(new CommandFactoryNote(), diagram, 'note "x" as N $t1 <<foo>> #pink')).toBe('ok');
    expect(run(new CommandFactoryNote(), diagram, 'note "x" as N')).toBe('Note already created: N');
    const [note] = notes(diagram);
    expect([note!.getName(), linesOf(note!)]).toEqual(['N', ['x']]);
    expect([...note!.stereotags()].map((t) => t.getName())).toEqual(['t1']);
    expect(note!.getStereotype()!.getLabel(GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<foo>>');
    expect(diagram.getLinks()).toEqual([]);
  });

  it.each([[['note "x" as N2 #badcol']], [['note as N2 #badcol', 'x', 'end note']]])('%j names no colour', (lines) => {
    expect(run(new CommandFactoryNote(), diagramWith([]), ...lines)).toBe(BAD_COLOR);
  });

  it('reads the block form and records it', () => {
    const seen: NoteRecord[] = [];
    const diagram = diagramWith([]);
    const factory = new CommandFactoryNote({ onNote: (r) => seen.push(r) });
    expect(run(factory, diagram, 'note as N #pink', '  a', '   b', 'end note')).toBe('ok');
    expect(seen).toEqual([{ note: notes(diagram)[0], lines: ['a', ' b'], color: '#pink' }]);
  });

  it('explains both flavours', () => {
    const line = new StringLocated('note "x" as N $t', undefined);
    expect(new CommandFactoryNote().createSingleLine().explain(line)).toBe(
      'Creating the named note \'N\' labelled "x", tagged $t',
    );
    const block = BlocLines.fromArray(['note as N', 'a', 'b', 'end note']);
    expect(new CommandFactoryNote().createMultiLine(false).explain(block)).toBe(
      "Creating the named note 'N' with 2 lines of text",
    );
  });
});
