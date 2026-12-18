/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreateState.java:71-253 */
import { describe, expect, it } from 'vitest';

import { ColorType } from '../../../../src/core/abel/ColorType.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { CommandControl } from '../../../../src/core/command/CommandControl.js';
import { ParserPass } from '../../../../src/core/command/ParserPass.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../../../src/core/stereo/StereotypeDecoration.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { CommandConcurrentState } from '../../../../src/diagrams/state/command/CommandConcurrentState.js';
import { CommandCreatePackageState } from '../../../../src/diagrams/state/command/CommandCreatePackageState.js';
import { CommandCreateState } from '../../../../src/diagrams/state/command/CommandCreateState.js';
import { CommandEndState } from '../../../../src/diagrams/state/command/CommandEndState.js';
import type { StateDiagram } from '../../../../src/diagrams/state/StateDiagram.js';
import { diagramWith, entityOf, linesOf, OK, runLine } from '../../../helpers/state-commands.js';

const FULL = 'state "a" as A <<b>>$t1 [[http://x.com{tip} l]] #red;line:blue ##[bold]green : body';

function declare(line: string, diagram: StateDiagram = diagramWith()): StateDiagram {
  expect(runLine(new CommandCreateState(), diagram, line)).toBe(OK);
  return diagram;
}

function bodyOf(diagram: StateDiagram, name: string): string[] {
  return [...entityOf(diagram, name).getBodier().getRawBody()].map(String);
}

describe('CommandCreateState', () => {
  it('reads every part of a declaration', () => {
    const diagram = declare(FULL);
    const a = entityOf(diagram, 'A');
    expect([a.getLeafType(), linesOf(a), bodyOf(diagram, 'A')]).toEqual([LeafType.STATE, ['a'], ['body']]);
    expect(a.getStereotype()!.getLabel(GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<b>>');
    expect(a.stereotags().map((t) => t.getName())).toEqual(['t1']);
    expect([a.getUrl99()!.getUrl(), a.getUrl99()!.getTooltip()]).toEqual(['http://x.com', 'tip']);
    const set = diagram.getSkinParam().getIHtmlColorSet();
    expect(a.getColors().getColor(ColorType.BACK)).toEqual(set.getColor('red'));
    expect(a.getColors().getColor(ColorType.LINE)).toEqual(set.getColor('green'));
    expect(a.getColors().getSpecificLineStroke()!.getThickness()).toBe(2);
  });

  it('records what was written', () => {
    const diagram = declare(FULL);
    const a = entityOf(diagram, 'A');
    expect(diagram.records.stateOf.get(a)).toEqual({
      id: 'A',
      display: 'a',
      kind: 'normal',
      children: [],
      concurrentRegions: [],
      transitions: [],
      entity: a,
      stereogroup: '<<b>>',
      stereotype: 'b',
      color: '#red;line:blue',
      lineColor: '##[bold]green',
      description: ['body'],
    });
  });

  it.each([
    ['state été', 'été', 'été'],
    ['state A as "the a"', 'A', 'the a'],
    ['state "the a"', 'the a', 'the a'],
  ])('%s names %s', (line, name, display) => {
    expect(linesOf(entityOf(declare(line), name))).toEqual([display]);
  });

  it.each([
    ['choice', LeafType.STATE_CHOICE, 'choice'],
    ['fork', LeafType.STATE_FORK_JOIN, 'fork'],
    ['join', LeafType.STATE_FORK_JOIN, 'join'],
    ['start', LeafType.CIRCLE_START, 'initial'],
    ['history*', LeafType.DEEP_HISTORY, 'deepHistory'],
  ])('<<%s>> picks the leaf type', (label, type, kind) => {
    const diagram = declare(`state A <<${label}>>`);
    const a = entityOf(diagram, 'A');
    expect([a.getLeafType(), diagram.records.stateOf.get(a)!.kind]).toEqual([type, kind]);
  });

  it.each(['state A $t1 <<b>>', 'state A <<b>> $t1'])('does not read %s: no blank joins the two', (line) => {
    expect(new CommandCreateState().isValid(new StringLocated(line, undefined))).toBe(CommandControl.NOT_OK);
  });

  it('replaces the stereotype and the colours on a second declaration, as setStereotype and setColors do', () => {
    const diagram = declare('state A <<b>> #red');
    declare('state A', diagram);
    const a = entityOf(diagram, 'A');
    expect([a.getStereotype(), a.getColors().getColor(ColorType.BACK)]).toEqual([undefined, undefined]);
    const { color, stereogroup } = diagram.records.stateOf.get(a)!;
    expect([color, stereogroup]).toEqual([undefined, undefined]);
  });

  it('writes the attributes on pass ONE only, and runs on the three', () => {
    const diagram = declare(FULL);
    expect(runLine(new CommandCreateState(), diagram, FULL, ParserPass.TWO)).toBe(OK);
    expect(bodyOf(diagram, 'A')).toEqual(['body']);
    const passes = [ParserPass.ONE, ParserPass.TWO, ParserPass.THREE];
    expect(passes.map((p) => new CommandCreateState().isEligibleFor(p))).toEqual([true, true, true]);
  });

  it('makes the parent a group for a dotted name', () => {
    const diagram = declare('state S.A');
    expect([entityOf(diagram, 'S').isGroup(), entityOf(diagram, 'A').getParentContainer()]).toEqual([
      true,
      entityOf(diagram, 'S'),
    ]);
  });

  it.each([
    ['state A <<entryPoint>>', 'You cannot use this stereotype here'],
    ['state A #badcol', 'No such color'],
  ])('refuses %s', (line, message) => {
    expect(runLine(new CommandCreateState(), diagramWith(), line)).toBe(message);
  });

  it('refuses a state of a concurrent region outside it', () => {
    const diagram = diagramWith();
    runLine(new CommandCreatePackageState(), diagram, 'state A {');
    runLine(new CommandConcurrentState(), diagram, '--');
    declare('state C', diagram);
    runLine(new CommandEndState(), diagram, '}');
    expect(runLine(new CommandCreateState(), diagram, 'state C')).toBe(
      'The state C has been created in a concurrent state : it cannot be used here.',
    );
  });

  it.each([
    [
      FULL,
      `Declaring the state 'A' displayed as "a", stereotyped <<b>>, tagged $t1, with a URL link, background color ` +
        `#red;line:blue, line color green, line style bold, with the description line "body"`,
    ],
    ['state F <<fork>>', `Declaring the state 'F', stereotyped <<fork>> (pseudo-state type: state fork join)`],
  ])('explains %s', (line, text) => {
    expect(new CommandCreateState().explain(new StringLocated(line, undefined))).toBe(text);
  });
});
