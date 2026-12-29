/**
 * cms T3: the parser builds its model through `StateDiagram` (quarks, entities, the group stack, `cpt1`/`cpt2`), and
 * the AST is projected from it (`state-ast-from-diagram.ts`). These pin the projection's structure for the paths the
 * move rewired: by-name reuse, the separator, concurrent regions, `[*]` ticks, and one diagram per parse.
 */
import { describe, expect, it } from 'vitest';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { stateView } from '../../helpers/state-view.js';

function parse(...lines: string[]): StateDiagramAST {
  const result = parseState({ lines } as unknown as Parameters<typeof parseState>[0]);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

describe('state model through StateDiagram (cms T3)', () => {
  it('nests a dotted state and reuses it by its sole name (countByName == 1)', () => {
    const ast = parse('state A.B', 'B --> C');

    expect(ast.states.map((s) => s.id)).toEqual(['A', 'C']);
    const b = ast.states[0]!.children[0]!;
    expect(b.id).toBe('B');
    expect(b.entity?.getQuark().getQualifiedName()).toBe('A.B');
    expect(ast.transitions).toEqual([expect.objectContaining({ from: 'B', to: 'C' })]);
    expect(ast.states.map((s) => s.creationIndex)).toEqual([2, 3]);
    expect(b.creationIndex).toBe(1);
  });

  it('keeps a dotted name whole under `set separator none`', () => {
    const ast = parse('set separator none', 'state A.B');

    expect(ast.states.map((s) => [s.id, s.children.length])).toEqual([['A.B', 0]]);
  });

  it('makes a data-less dotted ancestor of a composite a phantom package at export', () => {
    const ast = parse('state P.Q {', 'state R', '}');

    const p = ast.states[0]!;
    expect([p.id, stateView(p).autoPhantom, p.creationIndex]).toEqual(['P', true, 3]);
    expect(p.children.map((s) => [s.id, s.creationIndex])).toEqual([['Q', 1]]);
    expect(p.children[0]!.children.map((s) => s.id)).toEqual(['R']);
  });

  it('projects each separator region from its CONCURRENT_STATE group, ticks and global numbers included', () => {
    const ast = parse(
      'state S {',
      'state a',
      '--',
      'state b',
      '||',
      'state c',
      '}',
      'state T {',
      'state d',
      '--',
      'state e',
      '}',
    );
    const [s, t] = ast.states;

    expect(s!.children.map((x) => x.id)).toEqual(['a']);
    expect(s!.concurrentRegions.map((r) => r.map((x) => x.id))).toEqual([['b'], ['c']]);
    expect(s!.concurrentRegionCreationIndexes).toEqual([3, 5]);
    expect(s!.concurrentSeparator).toBe('VERTICAL');
    expect(t!.concurrentRegions.map((r) => r.map((x) => x.id))).toEqual([['e']]);
    expect([...(ast.concurrentGlobalIds ?? new Map())]).toEqual([
      ['S::CONC1', 1],
      ['S::CONC2', 2],
      ['T::CONC1', 3],
    ]);
  });

  // Pass ONE: C 1, CONC1 2. Pass TWO: start 3, x 4, link 5, y 6, link 7, CONC1's start 8, z 9, link 10, root start
  // 11, link 12, root end 13 (each `getStart`/`getEnd` leaf once per scope, `StateDiagram.java:92-123`).
  it('ticks a [*] once per scope, keyed by its region-aware scope id', () => {
    const ast = parse('state C {', '[*] --> x', '[*] --> y', '--', '[*] --> z', '}', '[*] --> C', 'C --> [*]');

    expect([...(ast.pseudoCreationIndex ?? new Map())]).toEqual([
      ['C::start', 3],
      ['C::CONC1::start', 8],
      ['::start', 11],
      ['::end', 13],
    ]);
  });

  it('refuses a state reused from another concurrent region', () => {
    expect(() => parse('state S {', 'state a', '--', 'a --> b', '}')).toThrow('The state a cannot be used here.');
  });

  it('gives a {{ }} state embedded in a state note its own diagram and uid sequence', () => {
    const svg = renderSync(
      [
        '@startuml',
        'state A',
        'state B',
        'A --> B',
        'note right of A',
        '{{',
        'state X',
        'state Y',
        'X --> Y',
        '}}',
        'end note',
        '@enduml',
      ].join('\n'),
      { measurer: new DeterministicMeasurer() },
    );
    const outerIds = [...svg.matchAll(/ id="((?:ent|lnk)\d+)"/g)].map((m) => m[1]);
    const embedded = /xlink:href="data:image\/svg\+xml;base64,([^"]+)"/.exec(svg)![1]!;
    const inner = Buffer.from(embedded, 'base64').toString('utf8');
    const innerIds = [...inner.matchAll(/ id="((?:ent|lnk)\d+)"/g)].map((m) => m[1]);

    expect(outerIds).toEqual(['ent0001', 'ent0002', 'ent0005', 'lnk3']);
    expect(innerIds).toEqual(['ent0001', 'ent0002', 'lnk3']);
  });
});
