/** `CommandCreatePackageState`, `CommandCreatePackage2`, `CommandEndState`, `CommandConcurrentState` on a real diagram. */
import { describe, expect, it } from 'vitest';

import { ColorType } from '../../../../src/core/abel/ColorType.js';
import { GroupType } from '../../../../src/core/abel/GroupType.js';
import { CommandControl } from '../../../../src/core/command/CommandControl.js';
import { ParserPass } from '../../../../src/core/command/ParserPass.js';
import type { SingleLineCommand2 } from '../../../../src/core/command/SingleLineCommand2.js';
import { FRAME } from '../../../../src/core/decoration/symbol/USymbols.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../../../src/core/stereo/StereotypeDecoration.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { CommandConcurrentState } from '../../../../src/diagrams/state/command/CommandConcurrentState.js';
import { CommandCreatePackage2 } from '../../../../src/diagrams/state/command/CommandCreatePackage2.js';
import { CommandCreatePackageState } from '../../../../src/diagrams/state/command/CommandCreatePackageState.js';
import { CommandCreateState } from '../../../../src/diagrams/state/command/CommandCreateState.js';
import { CommandEndState } from '../../../../src/diagrams/state/command/CommandEndState.js';
import type { StateDiagram } from '../../../../src/diagrams/state/StateDiagram.js';
import { diagramWith, entityOf, linesOf, OK, runLine } from '../../../helpers/state-commands.js';

const PASSES = [ParserPass.ONE, ParserPass.TWO, ParserPass.THREE];

const COMMANDS: readonly SingleLineCommand2<StateDiagram>[] = [
  new CommandCreateState(),
  new CommandCreatePackageState(),
  new CommandCreatePackage2(),
  new CommandEndState(),
  new CommandConcurrentState(),
];

/** Runs each line through the first command that takes it. */
function run(diagram: StateDiagram, lines: readonly string[], pass: ParserPass = ParserPass.ONE): void {
  for (const line of lines) {
    const command = COMMANDS.find((c) => c.isValid(new StringLocated(line, undefined)) === CommandControl.OK);
    if (command === undefined) throw new Error(`no command takes ${line}`);
    expect(runLine(command, diagram, line, pass)).toBe(OK);
  }
}

describe('CommandCreatePackageState', () => {
  it.each(['state S {', 'state S{', 'state S begin', 'state "S" as S {'])('%s opens S', (line) => {
    const diagram = diagramWith();
    run(diagram, [line]);
    expect([diagram.getCurrentGroup().getName(), diagram.getCurrentGroup().getGroupType()]).toEqual([
      'S',
      GroupType.STATE,
    ]);
  });

  it('opens the same entity on the three passes', () => {
    const diagram = diagramWith();
    const opened = PASSES.map((pass) => {
      diagram.startingPass(pass);
      run(diagram, ['state S {'], pass);
      return diagram.getCurrentGroup();
    });
    expect(opened.map((g) => g === entityOf(diagram, 'S'))).toEqual([true, true, true]);
    expect(diagram.groups()).toHaveLength(1);
  });

  it('keeps the display of an earlier declaration unless it writes one', () => {
    const diagram = diagramWith();
    run(diagram, ['state "X" as A', 'state A {', '}']);
    expect([linesOf(entityOf(diagram, 'A')), recordOf(diagram, 'A').display]).toEqual([['X'], 'X']);
    run(diagram, ['state "Y" as A {', '}']);
    expect([linesOf(entityOf(diagram, 'A')), recordOf(diagram, 'A').display]).toEqual([['Y'], 'Y']);
  });

  it('sets the stereotype, url, colours and tags, and records them', () => {
    const diagram = diagramWith();
    run(diagram, ['state "s s" as S <<b>>$t [[http://x.com]] #red ##[dashed]green {']);
    const s = entityOf(diagram, 'S');
    expect(s.getStereotype()!.getLabel(GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<b>>');
    expect([s.getUrl99()!.getUrl(), s.stereotags().map((t) => t.getName())]).toEqual(['http://x.com', ['t']]);
    const set = diagram.getSkinParam().getIHtmlColorSet();
    expect(s.getColors().getColor(ColorType.BACK)).toEqual(set.getColor('red'));
    expect(s.getColors().getColor(ColorType.LINE)).toEqual(set.getColor('green'));
    expect(recordOf(diagram, 'S')).toMatchObject({
      id: 'S',
      display: 's s',
      kind: 'normal',
      explicitComposite: true,
      stereogroup: '<<b>>',
      color: '#red',
      lineColor: '##[dashed]green',
    });
  });

  it('explains itself', () => {
    const line = new StringLocated('state "s s" as S <<b>>$t #red {', undefined);
    expect(new CommandCreatePackageState().explain(line)).toBe(
      `Starting the composite state 'S' displayed as "s s", stereotyped <<b>>, tagged $t, background color #red`,
    );
  });
});

describe('CommandCreatePackage2', () => {
  it.each([
    ['frame "G g" as G begin', 'end state'],
    ['frame "G g" as G {', '}'],
  ])('%s opens a frame that %s closes', (open, close) => {
    const diagram = diagramWith();
    run(diagram, [open]);
    const g = diagram.getCurrentGroup();
    expect([g.getName(), g.getGroupType(), g.getUSymbol(), linesOf(g)]).toEqual([
      'G',
      GroupType.PACKAGE,
      FRAME,
      ['G g'],
    ]);
    expect(recordOf(diagram, 'G')).toMatchObject({ display: 'G g', explicitComposite: true });
    run(diagram, [close]);
    expect(diagram.getCurrentGroup().isRoot()).toBe(true);
  });

  it('keeps the stereotype unless it writes one', () => {
    const diagram = diagramWith();
    run(diagram, ['frame G <<b>> #red {', '}', 'frame G {', '}']);
    const g = entityOf(diagram, 'G');
    expect(g.getStereotype()!.getLabel(GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<b>>');
    expect(g.getColors().getColor(ColorType.BACK)).toBeUndefined();
  });

  it('explains itself', () => {
    const line = new StringLocated('frame "g g" as G <<b>> [[http://x.com]] ##[bold]red {', undefined);
    expect(new CommandCreatePackage2().explain(line)).toBe(
      `Starting the frame 'G' displayed as "g g", stereotype <<b>>, with a URL link, line color red, line style bold`,
    );
  });
});

describe('CommandEndState', () => {
  it.each(['}', 'end state', 'endstate', 'End State'])('%s closes the group, and refuses at root', (line) => {
    const diagram = diagramWith();
    run(diagram, ['state S {', line]);
    expect(diagram.getCurrentGroup().isRoot()).toBe(true);
    expect(runLine(new CommandEndState(), diagram, line)).toBe('No inner state defined');
  });

  it('closes a region with its composite', () => {
    const diagram = diagramWith();
    run(diagram, ['state S {', '--', '}']);
    expect(diagram.getCurrentGroup().isRoot()).toBe(true);
  });

  it('explains itself', () => {
    expect(new CommandEndState().explain(new StringLocated('}', undefined))).toBe(
      'Closing the current composite state',
    );
  });
});

describe('CommandConcurrentState', () => {
  it.each([
    ['--', 'HORIZONTAL'],
    ['||', 'VERTICAL'],
  ])('%s starts a region, separated by a %s line', (line, separator) => {
    const diagram = diagramWith();
    run(diagram, ['state S {', 'state B', line, 'state C']);
    const region = diagram.getCurrentGroup();
    expect([region.getName(), region.getGroupType(), region.getParentContainer()]).toEqual([
      'CONC1',
      GroupType.CONCURRENT_STATE,
      entityOf(diagram, 'S'),
    ]);
    expect(recordOf(diagram, 'S').concurrentSeparator).toBe(separator);
  });

  it('runs on the three passes', () => {
    expect(COMMANDS.map((c) => PASSES.map((p) => c.isEligibleFor(p)))).toEqual(COMMANDS.map(() => [true, true, true]));
  });

  it.each([
    ['--', 'Starting a new concurrent region, separated by a horizontal line'],
    ['||', 'Starting a new concurrent region, separated by a vertical line'],
  ])('explains %s', (line, text) => {
    expect(new CommandConcurrentState().explain(new StringLocated(line, undefined))).toBe(text);
  });
});

function recordOf(diagram: StateDiagram, name: string): object & { display: string; concurrentSeparator?: string } {
  return diagram.records.stateOf.get(entityOf(diagram, name))!;
}
