/**
 * ssq T4 (#243): `CommandCreateState` and `CommandCreatePackageState` read the whole `<<…>>` group through the core
 * `Stereogroup` (`Stereogroup.optionalStereogroup`, `Stereogroup.java:76-79`): the entity's stereotype is every label
 * (`buildStereotype`, java:97-101), its colours are the command's merged with the group's inner colours
 * (`CommandCreateState.java:230`, `CommandCreatePackageState.java:202`), and the leaf type is the first label's
 * (`getLeafType`, java:113-138).
 */
import { describe, expect, it } from 'vitest';
import type { State, StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { stateView } from '../../helpers/state-view.js';

function parse(...lines: string[]): StateDiagramAST {
  const result = parseState({ lines } as unknown as Parameters<typeof parseState>[0]);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

function find(states: readonly State[], id: string): State {
  for (const s of states) {
    if (s.id === id) return s;
    const inner = s.children.length > 0 ? findOrUndefined(s.children, id) : undefined;
    if (inner !== undefined) return inner;
  }
  throw new Error(`no state ${id}`);
}

function findOrUndefined(states: readonly State[], id: string): State | undefined {
  try {
    return find(states, id);
  } catch {
    return undefined;
  }
}

describe('state commands build a Stereogroup (ssq T4)', () => {
  it('takes several groups on a leaf, labels in source order', () => {
    const a = find(parse('state A <<foo>> <<bar>>').states, 'A');

    expect(a.entity!.getStereotype()?.getMultipleLabels()).toEqual(['foo', 'bar']);
    expect(stateView(a).stereogroup).toBe('<<foo>> <<bar>>');
    expect(a.stereotype).toBe('foo');
    expect(a.kind).toBe('normal');
  });

  it('takes several groups on a composite opener', () => {
    const c = find(parse('state C <<one>><<two>> {', 'state D', '}').states, 'C');

    expect(c.entity!.getStereotype()?.getMultipleLabels()).toEqual(['one', 'two']);
  });

  it('keeps fork and join apart on the shared STATE_FORK_JOIN leaf type', () => {
    const states = parse('state f <<fork>>', 'state j <<join>>').states;

    expect([find(states, 'f').kind, find(states, 'j').kind]).toEqual(['fork', 'join']);
  });
});

describe('a border point at the root (ssq T4)', () => {
  it('is the command error "You cannot use this stereotype here" (CommandCreateState.java:236-238)', () => {
    const result = parseState({ lines: ['state e <<entryPoint>>'] } as unknown as Parameters<typeof parseState>[0]);

    expect(result).toMatchObject({
      refused: true,
      kind: 'execution',
      line: 0,
      message: 'You cannot use this stereotype here',
      commandScore: 0,
    });
  });

  it('is allowed inside a composite', () => {
    const c = find(parse('state C {', 'state e <<entryPoint>>', 'state A', '}').states, 'e');

    expect(c.entity!.getEntityPosition()).toBe('ENTRY_POINT');
  });
});
