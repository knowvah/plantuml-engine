/** `CommandCreateMap`, `CommandCreateJson` and `CommandCreateJsonSingleLine` on a real `StateDiagram`. */
import { describe, expect, it } from 'vitest';

import { ColorType } from '../../../../src/core/abel/ColorType.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { CommandControl } from '../../../../src/core/command/CommandControl.js';
import type { BodierJSon } from '../../../../src/core/cucadiagram/BodierJSon.js';
import type { BodierMap } from '../../../../src/core/cucadiagram/BodierMap.js';
import { CommandCreateJson } from '../../../../src/core/objectdiagram/command/CommandCreateJson.js';
import { CommandCreateJsonSingleLine } from '../../../../src/core/objectdiagram/command/CommandCreateJsonSingleLine.js';
import { CommandCreateMap } from '../../../../src/core/objectdiagram/command/CommandCreateMap.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../../../src/core/stereo/StereotypeDecoration.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { BlocLines } from '../../../../src/core/utils/BlocLines.js';
import type { StateDiagram } from '../../../../src/diagrams/state/StateDiagram.js';
import { diagramWith, entityOf, runBlock, runLine } from '../../../helpers/state-commands.js';

const NUL = String.fromCharCode(0);

function single(diagram: StateDiagram, line: string): string {
  return runLine(new CommandCreateJsonSingleLine(), diagram, line);
}

function rows(diagram: StateDiagram, name: string): [string, string][] {
  return [...(entityOf(diagram, name).getBodier() as BodierMap).getMap()];
}

function json(diagram: StateDiagram, name: string): unknown {
  return (entityOf(diagram, name).getBodier() as BodierJSon).getJson();
}

describe('CommandCreateMap', () => {
  it('makes a MAP leaf with its rows, and a link from a linked row', () => {
    const diagram = diagramWith(['A']);
    expect(runBlock(new CommandCreateMap(), diagram, ['map M {', 'a => b', '', 'c *-> A', '}'])).toBe('ok');
    expect(entityOf(diagram, 'M').getLeafType()).toBe(LeafType.MAP);
    expect(rows(diagram, 'M')).toEqual([
      ['a', 'b'],
      ['c', NUL],
    ]);
    const [link, ...others] = diagram.getLinks();
    expect(others).toEqual([]);
    expect([link!.getEntity1().getName(), link!.getEntity2().getName(), link!.getPortName1()]).toEqual(['M', 'A', 'c']);
    expect(link!.getLength()).toBe(1);
  });

  it('counts the arrow dashes as the link length', () => {
    const diagram = diagramWith(['A']);
    expect(runBlock(new CommandCreateMap(), diagram, ['map M {', 'c *---> A', '}'])).toBe('ok');
    expect(diagram.getLinks()[0]!.getLength()).toBe(3);
  });

  it.each([
    [['map A {', 'a => b', '}'], 'Map already exists: A'],
    [['map M {', 'nothing', '}'], 'Map definition should contains key => value'],
    [['map M {', 'a *-> Z', '}'], 'No such entity Z'],
    [['map M #badcol {', '}'], 'No such color'],
  ])('refuses %j', (lines, message) => {
    expect(runBlock(new CommandCreateMap(), diagramWith(['A']), lines)).toBe(message);
  });

  it('reads the display, stereotype and colours', () => {
    const diagram = diagramWith();
    const header = 'map "The map" as M <<foo>> #pink ##[dashed]red {';
    expect(runBlock(new CommandCreateMap(), diagram, [header, 'a => b', '}'])).toBe('ok');
    const m = entityOf(diagram, 'M');
    expect(m.getDisplay().toString()).toBe('[The map]');
    expect(m.getStereotype()!.getLabel(GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<foo>>');
    const set = diagram.getSkinParam().getIHtmlColorSet();
    expect(m.getColors().getColor(ColorType.BACK)).toEqual(set.getColor('pink'));
    expect(m.getColors().getColor(ColorType.LINE)).toEqual(set.getColor('red'));
    expect(m.getColors().getSpecificLineStroke()!.getDashVisible()).toBe(7);
  });

  it('hands the leaf and the header to onLeaf, only when it succeeded', () => {
    const seen: [string, string | undefined][] = [];
    const command = new CommandCreateMap({ onLeaf: (e, arg) => seen.push([e.getName(), arg.get('COLOR', 0)]) });
    const diagram = diagramWith(['A']);
    runBlock(command, diagram, ['map M #pink {', '}']);
    runBlock(command, diagram, ['map N {', 'bad', '}']);
    expect(seen).toEqual([['M', '#pink']]);
  });

  it('explains itself', () => {
    const lines = ['map "x" as M <<s>> [[http://a.b]] #pink ##[bold]red {', 'a => b', 'c *-> A', '}'];
    expect(new CommandCreateMap().explain(BlocLines.fromArray(lines))).toBe(
      'Creating the map \'M\' displayed as "x" with 2 entries, of which 1 is a link to other entities, ' +
        'stereotype <<s>>, background color #pink, line color red, line style bold (the URL is currently ignored)',
    );
  });
});

describe('CommandCreateJson', () => {
  it('keeps the parsed object', () => {
    const diagram = diagramWith();
    expect(runBlock(new CommandCreateJson(), diagram, ['json J {', '"a":1,', '"b":"x"', '}'])).toBe('ok');
    expect(entityOf(diagram, 'J').getLeafType()).toBe(LeafType.JSON);
    expect(json(diagram, 'J')).toEqual({
      kind: 'object',
      entries: [
        { key: 'a', value: { kind: 'scalar', value: 1 } },
        { key: 'b', value: { kind: 'scalar', value: 'x' } },
      ],
    });
  });

  it('does not end on an inner brace, and never ends on data that does not parse', () => {
    const inner = ['json J {', '"a": {', '"b":1', '}'];
    expect(new CommandCreateJson().isValid(BlocLines.fromArray(inner))).toBe(CommandControl.OK_PARTIAL);
    expect(new CommandCreateJson().isValid(BlocLines.fromArray([...inner, '}']))).toBe(CommandControl.OK);
    const open = BlocLines.fromArray(['json J {', '"a":', '}']);
    expect(new CommandCreateJson().isValid(open)).toBe(CommandControl.OK_PARTIAL);
  });

  it('never ends on a name that opens with no quote', () => {
    const lines = BlocLines.fromArray(['json J {', 'ab":1', '}']);
    expect(new CommandCreateJson().isValid(lines)).toBe(CommandControl.OK_PARTIAL);
  });

  it('passes over every line before the one that completes the data', () => {
    const staysOpen = new CommandCreateJson().openBlockReader();
    const read = (line: string) => staysOpen([new StringLocated(line, undefined)]);
    expect(['"a": {', '"b": 1', '}', '}'].map(read)).toEqual([true, true, true, false]);
  });

  it('takes data with its own outer brackets', () => {
    const diagram = diagramWith();
    expect(runBlock(new CommandCreateJson(), diagram, ['json J {', '[1]', '}'])).toBe('ok');
    expect(json(diagram, 'J')).toEqual({ kind: 'array', items: [{ kind: 'scalar', value: 1 }] });
  });

  it.each([
    [['json A {', '"a":1', '}'], 'JSON already exists: A'],
    [['json J #badcol {', '"a":1', '}'], 'No such color'],
  ])('refuses %j', (lines, message) => {
    expect(runBlock(new CommandCreateJson(), diagramWith(['A']), lines)).toBe(message);
  });

  it('explains itself', () => {
    const lines = BlocLines.fromArray(['json "the j" as J <<s>> #pink {', '"a":1', '}']);
    expect(new CommandCreateJson().explain(lines)).toBe(
      'Creating the JSON element \'J\' displayed as "the j" with 1 line of JSON data, stereotype <<s>>, ' +
        'background color #pink',
    );
  });
});

describe('CommandCreateJsonSingleLine', () => {
  it.each([
    ['json K 12', { kind: 'scalar', value: 12 }],
    ['json K true', { kind: 'scalar', value: true }],
    ['json K null', { kind: 'scalar', value: null }],
    ['json "d" as K "x"', { kind: 'scalar', value: 'x' }],
    ['json K {"a":1}', { kind: 'object', entries: [{ key: 'a', value: { kind: 'scalar', value: 1 } }] }],
  ])('%s', (line, value) => {
    const diagram = diagramWith();
    expect(single(diagram, line)).toBe('ok');
    expect(json(diagram, 'K')).toEqual(value);
  });

  it.each([
    ['json A 12', 'JSON already exists: A'],
    ['json K [1,]', 'Bad data'],
    ['json K #badcol 12', 'No such color'],
  ])('refuses %s', (line, message) => {
    expect(single(diagramWith(['A']), line)).toBe(message);
  });

  // `SingleLineCommand2.java:67-72`, `:94-99`: the line is trimmed before it is matched.
  it('takes the objects the pattern of upstream takes', () => {
    const upstream = /^json J (\{\s*"(\\"|[^"])+"\s*:.*\})$/;
    const alphabet = ['{', '}', '"', 'a', '\\', ':', ' '];
    const command = new CommandCreateJsonSingleLine();
    const wrong: string[] = [];
    let bodies = ['{"', '{ "a'];
    for (let i = 0; i < 5; i++) {
      bodies = bodies.flatMap((body) => alphabet.map((c) => body + c));
      for (const body of bodies) {
        const line = `json J ${body}`;
        const taken = command.isValid(new StringLocated(line, undefined)) === CommandControl.OK;
        if (taken !== upstream.test(line.trim())) wrong.push(line);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('refuses a long object with no last brace', () => {
    const line = `json J {${String.raw`"\":`.repeat(20_000)}`;
    expect(new CommandCreateJsonSingleLine().isValid(new StringLocated(line, undefined))).toBe(CommandControl.NOT_OK);
  });

  it('explains itself', () => {
    const explain = (line: string) => new CommandCreateJsonSingleLine().explain(new StringLocated(line, undefined));
    expect(explain('json "d" as K <<s>> #pink 12')).toBe(
      'Creating the JSON element \'K\' displayed as "d" with the value 12, stereotype <<s>>, background color #pink',
    );
    expect(explain('json K [1,]')).toBe(
      "Creating the JSON element 'K' with the value [1,] (rejected at execution: bad JSON data)",
    );
  });
});
