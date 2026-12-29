/**
 * ssq T4 (#243): `CommandCreateState` and `CommandCreatePackageState` read the whole `<<…>>` group through the core
 * `Stereogroup` (`Stereogroup.optionalStereogroup`, `Stereogroup.java:76-79`): the entity's stereotype is every label
 * (`buildStereotype`, java:97-101), its colours are the command's merged with the group's inner colours
 * (`CommandCreateState.java:230`, `CommandCreatePackageState.java:202`), and the leaf type is the first label's
 * (`getLeafType`, java:113-138).
 */
import { describe, expect, it } from 'vitest';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import type { State, StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { hcolorToPaint } from '../../../src/diagrams/state/state-colors.js';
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

function colorOf(state: State, type: ColorType): string | undefined {
  const color = state.entity!.getColors().getColor(type);
  return color === undefined ? undefined : (hcolorToPaint(color) as string);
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

  it('merges a history state inline colours and keeps its pseudo kind', () => {
    const h = find(parse('state h1 <<history>> #gold;line:red;text:blue').states, 'h1');

    expect(h.kind).toBe('history');
    expect(h.entity!.getLeafType()).toBe(LeafType.PSEUDO_STATE);
    expect(colorOf(h, ColorType.BACK)).toBe('#FFD700');
    expect(colorOf(h, ColorType.LINE)).toBe('#FF0000');
    expect(colorOf(h, ColorType.TEXT)).toBe('#0000FF');
  });

  it('merges each group colour after the command colours (#back, ##line, ###text)', () => {
    const hi = find(parse('state hi <<history>> <<#gold>> <<##[dotted]blue>> <<###red>>').states, 'hi');

    expect(hi.kind).toBe('history');
    expect(colorOf(hi, ColorType.BACK)).toBe('#FFD700');
    expect(colorOf(hi, ColorType.LINE)).toBe('#0000FF');
    expect(colorOf(hi, ColorType.TEXT)).toBe('#FF0000');
    expect(hi.entity!.getColors().getLineStyle()).toMatchObject({ type: 'DOTTED' });
  });

  it('reads the leaf type from the first label only', () => {
    const states = parse('state c <<choice>> <<#gold;line:red>>', 'state x <<foo>> <<choice>>').states;

    expect(find(states, 'c').kind).toBe('choice');
    expect(colorOf(find(states, 'c'), ColorType.BACK)).toBe('#FFD700');
    expect(find(states, 'x').kind).toBe('normal');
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
