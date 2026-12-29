/**
 * cms T7b: body lines go to the entity's bodier (`Bodier#addFieldOrMethod`) and a json leaf is a `LeafType.JSON` entity
 * whose `BodierJSon` holds the parsed value (`CommandCreateJson.java:154`, `:204-226`).
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { BodierJSon } from '../../../src/core/cucadiagram/BodierJSon.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { stateView } from '../../helpers/state-view.js';

function parseLines(...lines: string[]): ReturnType<typeof parseState> {
  return parseState({ lines } as unknown as Parameters<typeof parseState>[0]);
}

function parse(...lines: string[]): StateDiagramAST {
  const result = parseLines(...lines);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

describe('state bodier and json leaves (cms T7b)', () => {
  it('adds the inline and the standalone description lines to the bodier, in order', () => {
    const [a] = parse('state A : one', 'A : two').states;

    expect(a!.entity!.getBodier().getRawBody()).toEqual(['one', 'two']);
    expect(a!.description).toEqual(['one', 'two']);
  });

  it('splits a description line at its newline in the bodier, as BodierSimple does', () => {
    const [a] = parse('state A : one\\ntwo').states;

    expect(a!.entity!.getBodier().getRawBody()).toEqual(['one', 'two']);
    expect(a!.description).toEqual(['one\\ntwo']);
  });

  it('makes `json J { }` inside a composite a JSON leaf under it, its value on the BodierJSon', () => {
    const [c] = parse('state C {', 'json J {', '"a": 1', '}', '}').states;
    const j = c!.children[0]!;

    expect(j.entity!.getLeafType()).toBe(LeafType.JSON);
    expect(j.entity!.getParentContainer()).toBe(c!.entity);
    expect(j.entity!.getBodier()).toBeInstanceOf(BodierJSon);
    expect(stateView(j).jsonValue).toEqual({
      kind: 'object',
      entries: [{ key: 'a', value: { kind: 'scalar', value: 1 } }],
    });
  });

  it('refuses a json name an entity already holds ("JSON already exists")', () => {
    expect(parseLines('state J', 'json J {', '"a": 1', '}')).toMatchObject({
      refused: true,
      message: 'JSON already exists: J',
    });
  });
});
