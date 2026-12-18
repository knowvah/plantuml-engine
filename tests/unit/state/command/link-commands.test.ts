/** `CommandLinkState` and `CommandLinkStateReverse` on a real `StateDiagram`. @see CommandLinkStateCommon.java:62-397 */
import { describe, expect, it } from 'vitest';

import type { Link } from '../../../../src/core/abel/Link.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { DEFAULT_CLOCK } from '../../../../src/core/clock.js';
import { CommandControl } from '../../../../src/core/command/CommandControl.js';
import { ParserPass } from '../../../../src/core/command/ParserPass.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { Display } from '../../../../src/core/klimt/creole/Display.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../../../src/core/stereo/StereotypeDecoration.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { CommandConcurrentState } from '../../../../src/diagrams/state/command/CommandConcurrentState.js';
import { CommandCreatePackageState } from '../../../../src/diagrams/state/command/CommandCreatePackageState.js';
import { CommandCreateState } from '../../../../src/diagrams/state/command/CommandCreateState.js';
import { CommandEndState } from '../../../../src/diagrams/state/command/CommandEndState.js';
import { CommandLinkState } from '../../../../src/diagrams/state/command/CommandLinkState.js';
import { generateTransitionNodeId } from '../../../../src/diagrams/state/command/CommandLinkStateCommon.js';
import { CommandLinkStateReverse } from '../../../../src/diagrams/state/command/CommandLinkStateReverse.js';
import type { StateDiagram } from '../../../../src/diagrams/state/StateDiagram.js';
import { diagramWith, entityOf, OK, runLine } from '../../../helpers/state-commands.js';

const NODE_STYLE = { stateDiagramEdgeLabelStyle: 'node' };

function claims(line: string): CommandControl[] {
  const located = new StringLocated(line, undefined);
  return [new CommandLinkState().isValid(located), new CommandLinkStateReverse().isValid(located)];
}

function link(line: string, diagram: StateDiagram = diagramWith(['A', 'B'])): StateDiagram {
  const command = claims(line)[0] === CommandControl.OK ? new CommandLinkState() : new CommandLinkStateReverse();
  expect(runLine(command, diagram, line, ParserPass.TWO)).toBe(OK);
  return diagram;
}

function endsOf(l: Link): [string, string] {
  return [l.getEntity1().getName(), l.getEntity2().getName()];
}

function recordsOf(diagram: StateDiagram): object[] {
  return diagram.getLinks().map((l) => {
    const { link: _link, creationIndex: _tick, ...written } = diagram.records.transitionOf.get(l)!;
    return written;
  });
}

describe('the link patterns', () => {
  it.each(['A --> B :', 'A --> B :  ', 'B <-- A :', '"x y" --> XY', 'A => B'])('refuse %j', (line) => {
    expect(claims(line)).toEqual([CommandControl.NOT_OK, CommandControl.NOT_OK]);
  });

  it.each(['A --> B', '[*] --> été', 'A -[#red,dashed]-> S[H*]', '==bar== x-left->o B <<s>> : go'])(
    'the first takes %j',
    (line) => {
      expect(claims(line)).toEqual([CommandControl.OK, CommandControl.NOT_OK]);
    },
  );

  it('run on pass TWO only', () => {
    const passes = [ParserPass.ONE, ParserPass.TWO, ParserPass.THREE];
    expect(passes.map((p) => new CommandLinkState().isEligibleFor(p))).toEqual([false, true, false]);
  });
});

describe('a direct link', () => {
  it('has the label, the length and the arrow', () => {
    const diagram = link('A --> B : go');
    const [l, ...others] = diagram.getLinks();
    expect(others).toEqual([]);
    expect([endsOf(l!), String(l!.getLabel()), l!.getLength()]).toEqual([['A', 'B'], '[go]', 2]);
    expect([l!.getType().getDecor1(), l!.getType().getDecor2()]).toEqual([LinkDecor.ARROW, LinkDecor.NONE]);
    expect(recordsOf(diagram)).toEqual([{ from: 'A', to: 'B', length: 2, label: 'go' }]);
  });

  it.each([
    ['A <-- B', ['A', 'B'], 1, 'left'],
    ['A <-right- B', ['B', 'A'], 1, 'right'],
    ['A -up--> B', ['B', 'A'], 3, 'up'],
    ['A -d-> B', ['A', 'B'], 2, 'down'],
    ['A -le-> B', ['B', 'A'], 1, 'left'],
  ])('%s is drawn %j, length %d, %s', (line, ends, length, direction) => {
    const diagram = link(line);
    const l = diagram.getLinks()[0]!;
    expect([endsOf(l), l.getLength()]).toEqual([ends, length]);
    expect(recordsOf(diagram)).toMatchObject([{ direction, length }]);
  });

  it('reads the decorations, the style and the stereotype', () => {
    const diagram = link('A x-[bold]->o B <<s>> : [ok] / act');
    const l = diagram.getLinks()[0]!;
    expect([l.getType().getDecor1(), l.getType().getDecor2()]).toEqual([
      LinkDecor.ARROW_AND_CIRCLE,
      LinkDecor.CIRCLE_CROSS,
    ]);
    expect(l.getStereotype()!.getLabel(GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<s>>');
    expect(recordsOf(diagram)).toEqual([
      {
        from: 'A',
        to: 'B',
        length: 2,
        crossStart: true,
        circleEnd: true,
        arrowStyle: 'bold',
        stereotype: 's',
        guard: 'ok',
        action: 'act',
        label: '[ok] / act',
      },
    ]);
  });

  it('records no link the diagram did not keep', () => {
    const diagram = link('A -[single]-> B : one');
    link('A -[single]-> B : two', diagram);
    expect(recordsOf(diagram)).toMatchObject([{ label: 'one' }]);
  });
});

describe('the endpoints', () => {
  it('[*] is the start or the end circle, by its side', () => {
    const diagram = link('[*] --> [*]');
    const l = diagram.getLinks()[0]!;
    expect([l.getEntity1().getLeafType(), l.getEntity2().getLeafType()]).toEqual([
      LeafType.CIRCLE_START,
      LeafType.CIRCLE_END,
    ]);
    expect(recordsOf(diagram)).toMatchObject([{ from: '[*]', to: '[*]' }]);
  });

  it.each([
    ['[h]', LeafType.PSEUDO_STATE, '*historical*'],
    ['[H*]', LeafType.DEEP_HISTORY, '*deephistory*'],
    ['S[H]', LeafType.PSEUDO_STATE, '*historical*S'],
    ['S[H*]', LeafType.DEEP_HISTORY, '*deephistory*S'],
    ['==bar==', LeafType.SYNCHRO_BAR, 'bar'],
    ['C', LeafType.STATE, 'C'],
  ])('%s is a %s', (code, type, name) => {
    const diagram = link(`A --> ${code}`);
    const target = diagram.getLinks()[0]!.getEntity2();
    expect([target.getLeafType(), target.getName()]).toEqual([type, name]);
    if (code.startsWith('S')) expect(target.getParentContainer()).toBe(entityOf(diagram, 'S'));
  });

  it('the open composite is itself, by its name', () => {
    const diagram = diagramWith(['A']);
    runLine(new CommandCreatePackageState(), diagram, 'state S {');
    link('S --> B', diagram);
    expect(diagram.getLinks()[0]!.getEntity1()).toBe(diagram.getCurrentGroup());
  });

  it('refuses a state of a concurrent region outside it', () => {
    const diagram = diagramWith(['A']);
    runLine(new CommandCreatePackageState(), diagram, 'state S {');
    runLine(new CommandConcurrentState(), diagram, '--');
    runLine(new CommandCreateState(), diagram, 'state C');
    runLine(new CommandEndState(), diagram, '}');
    const run = (line: string): string => runLine(new CommandLinkState(), diagram, line, ParserPass.TWO);
    expect(run('A --> C')).toBe('The state C cannot be used here.');
    expect(run('C --> A')).toBe('The state C cannot be used here.');
  });
});

describe('a node-style label', () => {
  it.each([
    ['A -[node]-> B : x y', {}],
    ['A --> B : x y', NODE_STYLE],
  ])('%s is a leaf between two links', (line, skinparam) => {
    const diagram = diagramWith(['A', 'B'], skinparam);
    diagram.records.clock = { ...DEFAULT_CLOCK, nowMillis: () => 5 };
    link(line, diagram);
    const id = 'transition_A_B__x_y__5';
    const leaf = entityOf(diagram, id);
    expect(leaf.getLeafType()).toBe(LeafType.STATE_TRANSITION_LABEL);
    expect(leaf.getStereotype()!.getLabel(GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<transition>>');
    expect(diagram.records.stateOf.get(leaf)).toMatchObject({
      id,
      kind: 'transitionLabel',
      display: 'x y',
      stereotype: 'transition',
    });
    expect(diagram.getLinks().map(endsOf)).toEqual([
      ['A', id],
      [id, 'B'],
    ]);
    expect(diagram.getLinks().map((l) => [l.getLength(), l.getWeight()])).toEqual([
      [2, 10],
      [2, 10],
    ]);
    expect(recordsOf(diagram)).toEqual([
      { from: 'A', to: id, decorsNone: true, length: 2 },
      { from: id, to: 'B', length: 2 },
    ]);
  });

  it('keeps the other styles, and inverts both links of an upward arrow', () => {
    const diagram = link('A x-up[node,#red]-> B : x');
    const id = diagram.getLinks()[0]!.getEntity1().getName();
    expect(diagram.getLinks().map(endsOf)).toEqual([
      [id, 'A'],
      ['B', id],
    ]);
    expect(recordsOf(diagram)).toEqual([
      { from: 'A', to: id, decorsNone: true, length: 2, direction: 'up', arrowStyle: '#red' },
      { from: id, to: 'B', length: 2, direction: 'up', arrowStyle: '#red', crossStart: true },
    ]);
  });

  it.each([
    ['A --> B', NODE_STYLE],
    ['A -[nonode]-> B : x', NODE_STYLE],
    ['A --> B : x', {}],
  ])('%s stays one link', (line, skinparam) => {
    expect(link(line, diagramWith(['A', 'B'], skinparam)).getLinks()).toHaveLength(1);
  });

  it('gives two labels of one parse two ids', () => {
    const diagram = diagramWith(['A', 'B'], NODE_STYLE);
    link('A --> B : x', diagram);
    link('A --> B : x', diagram);
    expect(diagram.getLinks()).toHaveLength(4);
    expect(diagram.records.transitionLabels).toBe(2);
  });

  it('replaces what is not a letter, a digit or an underscore in the id', () => {
    const named = (name: string) => ({ getName: () => name });
    const label = Display.create('é!', 'b_1');
    expect(generateTransitionNodeId(named('A'), named('*start*'), label, 7)).toBe('transition_A_*start*______b_1__7');
  });
});

describe('explain', () => {
  it.each([
    [
      'S[H] x-left[node]->o [*] <<s>> : go',
      `Drawing a transition from the shallow history of 'S' to the final pseudo-state, labelled "go", with a circled ` +
        `cross at the start, with a circle decoration at the end, oriented to the left, with style 'node' (the label ` +
        `is drawn as an intermediate transition node), stereotype <<s>>`,
    ],
    [
      '[*] -r-> [h]',
      'Drawing a transition from the initial pseudo-state to the shallow history of the current state, oriented to the right',
    ],
    [
      '[H*] -u-> S[H*]',
      `Drawing a transition from the deep history of the current state to the deep history of 'S', oriented upwards`,
    ],
    [
      '==b== -[bold]do-> C',
      `Drawing a transition from the synchronization bar 'b' to 'C', oriented downwards, with style 'bold'`,
    ],
  ])('%s', (line, text) => {
    expect(new CommandLinkState().explain(new StringLocated(line, undefined))).toBe(text);
  });
});
