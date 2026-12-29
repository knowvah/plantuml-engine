/**
 * snl T3 (#235): node style is decided in the transition command and builds one `STATE_TRANSITION_LABEL` leaf and two
 * links (`CommandLinkStateCommon.java:190-196`, `:292-395`). The ids read the injected clock plus a per-diagram leaf
 * count (decisions.md D1).
 */
import { describe, expect, it } from 'vitest';

import type { Clock } from '../../../src/core/clock.js';
import type { State, StateDiagramAST, Transition } from '../../../src/diagrams/state/ast.js';
import { Display } from '../../../src/core/klimt/creole/Display.js';
import { Pragma } from '../../../src/core/skin/Pragma.js';
import { generateTransitionNodeId } from '../../../src/diagrams/state/command/CommandLinkStateCommon.js';
import {
  containsStyleKeyword,
  filterNodeKeyword,
  shouldUseNodeStyle,
} from '../../../src/diagrams/state/command/state-link-style-keywords.js';
import { NODE_SKINPARAM, parseStyledState } from '../../helpers/state-style-source.js';
import { transitionView } from '../../helpers/state-view.js';

function parse(lines: readonly string[], opts: { node?: boolean; clock?: Clock } = {}): StateDiagramAST {
  const skinparam = opts.node === true ? [NODE_SKINPARAM] : [];
  const source = ['@startuml', ...skinparam, ...lines, '@enduml'].join('\n');
  return parseStyledState(source, opts.clock === undefined ? undefined : { clock: opts.clock });
}

function allStates(states: readonly State[], out: State[] = []): State[] {
  for (const s of states) {
    out.push(s);
    allStates(s.children, out);
  }
  return out;
}

function labels(ast: StateDiagramAST): State[] {
  return allStates(ast.states).filter((s) => s.kind === 'transitionLabel');
}

/** The fields the node-style branch decides: the record's ends, and what its core link holds. */
function shape(t: Transition): unknown[] {
  const { length, decorsNone, label, creationIndex } = transitionView(t);
  return [t.from, t.to, length, decorsNone ?? false, label, creationIndex];
}

/** The line style and colour `applyStyle` left on the link. */
function styleOf(t: Transition): [string, string | undefined] {
  const { lineStyle, lineColor } = transitionView(t);
  return [lineStyle, lineColor];
}

describe('snl T3: shouldUseNodeStyle / containsStyleKeyword', () => {
  it('matches whole tokens only, case-insensitively, over , and ;', () => {
    expect(containsStyleKeyword('#red,NODE', 'node')).toBe(true);
    expect(containsStyleKeyword('#red;node', 'node')).toBe(true);
    expect(containsStyleKeyword('nonode', 'node')).toBe(false);
    expect(containsStyleKeyword(undefined, 'node')).toBe(false);
  });

  it('nonode wins, then node, then the skinparam (equalsIgnoreCase)', () => {
    expect(shouldUseNodeStyle('nonode', 'node')).toBe(false);
    expect(shouldUseNodeStyle('node', undefined)).toBe(true);
    expect(shouldUseNodeStyle(undefined, 'NODE')).toBe(true);
    expect(shouldUseNodeStyle(undefined, 'normal')).toBe(false);
    expect(shouldUseNodeStyle(undefined, undefined)).toBe(false);
  });

  it('reads the last skinparam assignment under any cleanForKey form', () => {
    const line = 'A --> B : go';
    expect(labels(parse([line]))).toHaveLength(0);
    expect(labels(parse([line, 'skinparam state_diagram_edge_label_style normal'], { node: true }))).toHaveLength(0);
    expect(labels(parse([line, 'skinparam state_diagram_edge_label_style node']))).toHaveLength(1);
  });
});

/** The id of the label `raw` between two entities of those names. */
function idOf(source: string, target: string, raw: string, millis: number): string {
  const named = (name: string) => ({ getName: () => name });
  return generateTransitionNodeId(
    named(source),
    named(target),
    Display.getWithNewlines(Pragma.createEmpty(), raw),
    millis,
  );
}

describe('snl T3: generateTransitionNodeId / filterNodeKeyword', () => {
  it('sanitises Display#toString ([a, b]) and appends the millis', () => {
    expect(idOf('A', 'B', 'go', 0)).toBe('transition_A_B__go__0');
    expect(idOf('A', 'B', 'go\\nnow', 7)).toBe('transition_A_B__go__now__7');
    expect(idOf('*start*', 'A', '**go** (now)', 3)).toBe('transition_*start*_A____go____now___3');
  });

  it("applies upstream's three regexes verbatim", () => {
    expect(filterNodeKeyword('#red,dashed,node')).toBe('#red,dashed');
    expect(filterNodeKeyword('node,dotted')).toBe('dotted');
    expect(filterNodeKeyword('node')).toBe('');
    expect(filterNodeKeyword('#red,node,dashed')).toBe('#reddashed');
  });
});

describe('snl T3: the issue repro builds one leaf and two links', () => {
  it('skinparam node / A --> B : go', () => {
    const ast = parse(['state A', 'state B', 'A --> B : go'], { node: true });
    expect(labels(ast).map((s) => [s.id, s.display, s.stereotype, s.creationIndex])).toEqual([
      ['transition_A_B__go__0', 'go', 'transition', 3],
    ]);
    expect(ast.transitions.map(shape)).toEqual([
      ['A', 'transition_A_B__go__0', 2, true, undefined, 4],
      ['transition_A_B__go__0', 'B', 2, false, undefined, 5],
    ]);
  });

  it('a clock that reads 1000 and the line twice: two leaves, …__1000 and …__1001 (D1)', () => {
    const clock: Clock = { nowMillis: () => 1000, zone: 'UTC' };
    const ast = parse(['A --> B : go', 'A --> B : go'], { node: true, clock });
    expect(labels(ast).map((s) => s.id)).toEqual(['transition_A_B__go__1000', 'transition_A_B__go__1001']);
    expect(ast.transitions).toHaveLength(4);
  });
});

describe('snl T3: which transitions take the node path', () => {
  it('-[node]-> without the skinparam does; -[nonode]-> with it does not', () => {
    expect(labels(parse(['A -[node]-> B : go']))).toHaveLength(1);
    const plain = parse(['A -[nonode]-> B : go'], { node: true });
    expect(labels(plain)).toHaveLength(0);
    expect(plain.transitions.map((t) => [t.from, t.to, transitionView(t).label])).toEqual([['A', 'B', 'go']]);
    expect(plain.transitions[0]!.link!.useNodeStyle()).toBe(false);
  });

  it('an unlabelled transition under the skinparam stays one plain link (`:193`)', () => {
    const ast = parse(['A --> B'], { node: true });
    expect(labels(ast)).toHaveLength(0);
    expect(ast.transitions.map((t) => [t.from, t.to, transitionView(t).decorsNone])).toEqual([['A', 'B', undefined]]);
  });
});

describe('snl T3: direction, style and stereotype', () => {
  it('-left-> inverts both links, each getInv burning a tick after both ctors (`:361-364`)', () => {
    const ast = parse(['state A', 'state B', 'A -left-> B : go'], { node: true });
    expect(ast.transitions.map((t) => [t.from, t.to, t.direction, transitionView(t).creationIndex])).toEqual([
      ['A', 'transition_A_B__go__0', 'left', 6],
      ['transition_A_B__go__0', 'B', 'left', 7],
    ]);
  });

  it('the style without node reaches both links; neither takes the stereotype', () => {
    const ast = parse(['A -[#red,dashed,node]-> B <<hot>> : go']);
    expect(ast.transitions.map((t) => [...styleOf(t), transitionView(t).stereotype])).toEqual([
      ['DASHED(null)', '#FF0000', undefined],
      ['DASHED(null)', '#FF0000', undefined],
    ]);
    expect(parse(['A -[node,dotted]-> B : go']).transitions.map(styleOf)).toEqual([
      ['DOTTED(null)', undefined],
      ['DOTTED(null)', undefined],
    ]);
    expect(parse(['A -[node]-> B : go']).transitions.map(styleOf)).toEqual([
      ['NORMAL(null)', undefined],
      ['NORMAL(null)', undefined],
    ]);
  });

  it('the second link keeps the original decors (x--> and -->o)', () => {
    const ast = parse(['A x-[node]->o B : go']);
    expect(
      ast.transitions.map((t) => [
        transitionView(t).decorsNone,
        transitionView(t).crossStart,
        transitionView(t).circleEnd,
      ]),
    ).toEqual([
      [true, undefined, undefined],
      [undefined, true, true],
    ]);
  });
});

describe('snl T3: endpoint names and the current group', () => {
  it('[*] --> A : init names the start entity *start*', () => {
    const ast = parse(['[*] --> A : init'], { node: true });
    expect(labels(ast).map((s) => s.id)).toEqual(['transition_*start*_A__init__0']);
    expect(ast.transitions.map((t) => [t.from, t.to])).toEqual([
      ['[*]', 'transition_*start*_A__init__0'],
      ['transition_*start*_A__init__0', 'A'],
    ]);
  });

  it('inside state C, the start is *start*C and the leaf is a child of C', () => {
    const ast = parse(['state C {', '[*] --> X : enter', 'X --> Y : inner', '}'], { node: true });
    const c = ast.states.find((s) => s.id === 'C')!;
    expect(c.children.filter((s) => s.kind === 'transitionLabel').map((s) => s.id)).toEqual([
      'transition_*start*C_X__enter__0',
      'transition_X_Y__inner__1',
    ]);
    expect(ast.states.filter((s) => s.kind === 'transitionLabel')).toEqual([]);
  });
});
