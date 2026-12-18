/**
 * ssd T12 (#329): under `!pragma kermor`, a note on a group goes on the group (`CommandFactoryNoteOnEntity.java:337-340`
 * at the pin): `Entity#addNote` keeps TOP and BOTTOM and drops any other side (`Entity.java:139-144`); no `GMN` leaf,
 * no link and no note record are created.
 */
import { describe, expect, it } from 'vitest';

import { LeafType } from '../../../src/core/abel/LeafType.js';
import { Position } from '../../../src/core/abel/Position.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { parseStyledState, stateBlockOf } from '../../helpers/state-style-source.js';

const HEADER = ['@startuml', 'state P {', '  state A', '}', 'A --> B'];

function parse(pragma: boolean, notes: readonly string[]) {
  const lines = [HEADER[0]!, ...(pragma ? ['!pragma kermor true'] : []), ...HEADER.slice(1), ...notes, '@enduml'];
  const ast = parseStyledState(lines.join('\n'));
  const diagram = ast.diagram!;
  const group = [...diagram.quarks()].map((q) => q.getData()).find((e) => e?.getName() === 'P')!;
  return {
    noteLeaves: diagram.leafs().filter((e) => e.getLeafType() === LeafType.NOTE).length,
    links: diagram.getLinks().length,
    records: ast.notes?.length ?? 0,
    top: group.getNotes(Position.TOP).map((n) => n.getDisplay().asList().join('|')),
    bottom: group.getNotes(Position.BOTTOM).map((n) => n.getDisplay().asList().join('|')),
  };
}

describe('state kermor note on a group', () => {
  it('keeps a TOP and a BOTTOM note on the group, with no leaf, link or record', () => {
    expect(parse(true, ['note top of P : above', 'note bottom of P', '  one', '  two', 'end note'])).toEqual({
      noteLeaves: 0,
      links: 1,
      records: 0,
      top: ['above'],
      bottom: ['one|two'],
    });
  });

  it('drops a RIGHT note on the group', () => {
    expect(parse(true, ['note right of P : gone'])).toMatchObject({ noteLeaves: 0, links: 1, records: 0, top: [] });
  });

  it('still makes a note on a leaf its own NOTE leaf and link', () => {
    expect(parse(true, ['note left of A : leaf'])).toMatchObject({ noteLeaves: 1, links: 2, records: 1 });
  });

  it('without the pragma, a note on the group is a NOTE leaf and its link', () => {
    expect(parse(false, ['note top of P : above'])).toEqual({
      noteLeaves: 1,
      links: 2,
      records: 1,
      top: [],
      bottom: [],
    });
  });

  // The colours are built before the kermor branch (`CommandFactoryNoteOnEntity.java:327`), so a colour that names none
  // is `badColor()` (`SingleLineCommand2.java:178-180`, `CommandMultilines2.java:121-122`) on the note's last line.
  it.each([
    ['one-line', ['note bottom of P #notacolour : x'], 6, 6],
    ['multi-line', ['note bottom of P #notacolour', 'x', 'end note'], 6, 8],
  ])('refuses an unknown colour on a %s group note ("No such color", score 10)', (_form, notes, line, traceIndex) => {
    const lines = [HEADER[0]!, '!pragma kermor true', ...HEADER.slice(1), ...notes, '@enduml'];
    const result = parseState(stateBlockOf(lines.join('\n')).source);

    expect(result).toMatchObject({ refused: true, line, traceIndex, message: 'No such color', commandScore: 10 });
  });
});
