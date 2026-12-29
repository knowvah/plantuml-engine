/**
 * cms T4: every transition is a core `Link` added through `CucaDiagram#addLink`: its uid is the
 * link constructor's `cpt1` tick, `left`/`up` are `Link#getInv` (a second constructor), `-[single]->` is core's add-time
 * dedup, and the concurrent-region refusal is `StateDiagram#checkFinalError` over the diagram's links.
 */
import { describe, expect, it } from 'vitest';
import { buildBlockUmls } from '../../../src/core/BlockUmlBuilder.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { transitionView } from '../../helpers/state-view.js';

function parseLines(...lines: string[]): ReturnType<typeof parseState> {
  return parseState({ lines } as unknown as Parameters<typeof parseState>[0]);
}

function parse(...lines: string[]): StateDiagramAST {
  const result = parseLines(...lines);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

describe('state transitions through core Link (cms T4)', () => {
  // Pass TWO: [*] 1, test 2, lnk3; a 4, lnk5; b 6, lnk7 + getInv lnk8; c 9, lnk10 + getInv lnk11; d 12, lnk13.
  it('gives susena-02-gusa448 the jar link uids, a left/up link burning its getInv constructor', () => {
    const ast = parse(
      '[*] --> test',
      'test -> a : +OK',
      'test -left-> b : +marche pas',
      'a -up-> c : -marche pas',
      'a --> d : -ok',
    );

    expect(ast.transitions.map((t) => t.link?.getUid())).toEqual(['lnk3', 'lnk5', 'lnk8', 'lnk11', 'lnk13']);
    expect(ast.transitions.map((t) => transitionView(t).creationIndex)).toEqual([3, 5, 8, 11, 13]);
    expect(ast.transitions.map((t) => t.link?.isInverted())).toEqual([false, false, true, true, false]);
    expect(ast.transitions[2]!.link?.getEntity1().getName()).toBe('b');
  });

  it('keeps one -[single]-> link and still burns the dropped constructor tick', () => {
    const ast = parse('A -[single]-> B', 'A -[single]-> B', 'A --> C');

    expect(ast.transitions.map((t) => [t.from, t.to, transitionView(t).creationIndex])).toEqual([
      ['A', 'B', 3],
      ['A', 'C', 6],
    ]);
    expect(ast.states.map((s) => [s.id, s.creationIndex])).toEqual([
      ['A', 1],
      ['B', 2],
      ['C', 5],
    ]);
  });

  it('refuses a link out of a concurrent region at finalize (StateDiagram#checkFinalError)', () => {
    const result = parseLines('state S {', 'state a', '--', 'state b {', 'state c', '}', '}', 'S --> c');

    expect(result).toMatchObject({
      refused: true,
      kind: 'final',
      message: 'State within concurrent state cannot be linked out of this concurrent state (between S and c)',
    });
  });

  // No page can show it: an earlier factory refuses line 1 or later, so `mergeV2` never keeps this one.
  it('places that refusal at the line after the start line', () => {
    const body = ['state S {', 'state a', '--', 'state b {', 'state c', '}', '}', 'S --> c'];
    const block = buildBlockUmls(['@startuml', "' gone", ...body, '@enduml'].join('\n'))[0]!;
    if (!block.ok) throw new Error('the block did not preprocess');
    expect(parseState(block.source)).toMatchObject({ kind: 'final', line: 2, traceIndex: 1 });
  });

  it('files a transition under the composite whose scope was open (the D5 link scope)', () => {
    const ast = parse('state C {', 'state x', '--', 'state y', 'y --> y', '}', 'C --> D');

    expect(ast.transitions.map((t) => [t.from, t.to])).toEqual([['C', 'D']]);
    expect(ast.states[0]!.transitions.map((t) => [t.from, t.to])).toEqual([['y', 'y']]);
  });
});
