/**
 * Unit tests for embedded `json Name { ... }` / `json Name value` leaves in
 * state diagrams — mission A4 Phase L iteration 20 (maruju-55-soko478).
 *
 * `CommandCreateJson`/`CommandCreateJsonSingleLine` are registered verbatim
 * by `StateDiagramFactory` (shared `objectdiagram.command` package). Covers
 * the full-parser integration path (multiline body, single-line grammar) — this is state's "engine adapter
 * smoke test" per mission shared-seam-extraction T9's quality bar. The
 * hand-rolled JSON parser's own branches (`parseJsonNode`) and
 * `finalizeJsonBody` now live (and are tested) at
 * `tests/unit/core/command/CommandCreateJson.test.ts`, shared with the class
 * engine (D7).
 * @see ~/git/plantuml/.../statediagram/StateDiagramFactory.java:115-116
 */
import { describe, it, expect } from 'vitest';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { parseAst } from '../../helpers/parse-ast.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { StateDiagramAST, State } from '../../../src/diagrams/state/ast.js';
import { stateView } from '../../helpers/state-view.js';

function parse(source: string): StateDiagramAST {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'state' };
  return parseAst(statePlugin, block);
}

/** No block was found, so the opener is a line of no command. @see PSystemCommandFactory.java:206-211, :254-259 */
const OPENER_REFUSED = { kind: 'syntax', line: 1, message: 'Syntax Error?', commandScore: 0 };

function findState(ast: StateDiagramAST, id: string): State | undefined {
  return ast.states.find((s) => s.id === id);
}

describe('json multiline declaration (CommandCreateJson)', () => {
  it('parses a one-entry object body into jsonValue, kind json (maruju-55-soko478 shape)', () => {
    const ast = parse(`
      json foo1 {
        "foo2": "foo3"
      }
    `);
    const foo1 = findState(ast, 'foo1');
    expect(foo1?.kind).toBe('json');
    expect(stateView(foo1)?.jsonValue).toEqual({
      kind: 'object',
      entries: [{ key: 'foo2', value: { kind: 'scalar', value: 'foo3' } }],
    });
  });

  it('preserves member key order exactly (no numeric-key reordering)', () => {
    const ast = parse(`
      json ordered {
        "10": "ten",
        "2": "two",
        "z": "letter"
      }
    `);
    const entries = stateView(findState(ast, 'ordered'))?.jsonValue;
    expect(entries).toEqual({
      kind: 'object',
      entries: [
        { key: '10', value: { kind: 'scalar', value: 'ten' } },
        { key: '2', value: { kind: 'scalar', value: 'two' } },
        { key: 'z', value: { kind: 'scalar', value: 'letter' } },
      ],
    });
  });

  it('nested object and array values recurse correctly', () => {
    const ast = parse(`
      json nested {
        "a": { "b": 1, "c": [1, 2, 3] },
        "d": true,
        "e": null
      }
    `);
    expect(stateView(findState(ast, 'nested'))?.jsonValue).toEqual({
      kind: 'object',
      entries: [
        {
          key: 'a',
          value: {
            kind: 'object',
            entries: [
              { key: 'b', value: { kind: 'scalar', value: 1 } },
              {
                key: 'c',
                value: {
                  kind: 'array',
                  items: [
                    { kind: 'scalar', value: 1 },
                    { kind: 'scalar', value: 2 },
                    { kind: 'scalar', value: 3 },
                  ],
                },
              },
            ],
          },
        },
        { key: 'd', value: { kind: 'scalar', value: true } },
        { key: 'e', value: { kind: 'scalar', value: null } },
      ],
    });
  });

  it('captures stereotype and color from the opener line', () => {
    const ast = parse(`
      json styled <<mystereo>> #red {
        "k": "v"
      }
    `);
    const s = findState(ast, 'styled');
    expect(s?.stereotype).toBe('mystereo');
    expect(s?.color).toBe('#red');
  });

  it('quoted display name with as-alias resolves id/display independently', () => {
    const ast = parse(`
      json "My Json" as jid {
        "k": "v"
      }
    `);
    const s = findState(ast, 'jid');
    expect(s).toBeDefined();
    expect(s?.display).toBe('My Json');
  });

  it('refuses a body that never parses, at its opener, as the jar does (CommandCreateJson.java:159-166)', () => {
    const block: UmlSource = { type: 'state', lines: ['state A', 'json broken {', 'not valid json at all', '}'] };
    expect(parseRefusalOf(statePlugin.parse(block))).toMatchObject(OPENER_REFUSED);
  });

  it('body that already supplies its own outer braces falls back to the unwrapped parse', () => {
    // Wrapping the body ('[1,2,3]') in an extra pair of braces produces
    // invalid JSON ('{[1,2,3]}'); finalizeJsonBody must retry unwrapped.
    const ast = parse(`
      json arr {
        [1,2,3]
      }
    `);
    expect(stateView(findState(ast, 'arr'))?.jsonValue).toEqual({
      kind: 'array',
      items: [
        { kind: 'scalar', value: 1 },
        { kind: 'scalar', value: 2 },
        { kind: 'scalar', value: 3 },
      ],
    });
  });

  it('empty body measures/parses as an empty object (no entries)', () => {
    const ast = parse('json empty {\n}');
    const s = findState(ast, 'empty');
    expect(s?.kind).toBe('json');
    expect(stateView(s)?.jsonValue).toEqual({ kind: 'object', entries: [] });
  });

  it('a json body line matching the generic CODE : text grammar is swallowed, not auto-created as a bogus state', () => {
    const ast = parse(`
      json foo1 {
        "foo2": "foo3"
      }
    `);
    expect(findState(ast, 'foo2')).toBeUndefined();
    expect(ast.states.map((s) => s.id)).toEqual(['foo1']);
  });

  it('a duplicate json id refuses the parse with "JSON already exists: <id>" (kokofa-47-deni140 shape, D6/T1c)', () => {
    const block: UmlSource = {
      type: 'state',
      lines: ['json J {', '"a":42', '}', 'json J {', '"a":43', '}'],
    };
    const parsed = statePlugin.parse(block);
    const refusal = parseRefusalOf(parsed);
    expect(refusal).toBeDefined();
    expect(refusal?.kind).toBe('execution');
    expect(refusal?.message).toBe('JSON already exists: J');
  });

  it('pass-two replay does not duplicate the json leaf or its parsed value', () => {
    const ast = parse(`
      json once {
        "a": 1
      }
      once --> once
    `);
    const matches = ast.states.filter((s) => s.id === 'once');
    expect(matches).toHaveLength(1);
    expect(stateView(matches[0])?.jsonValue).toEqual({
      kind: 'object',
      entries: [{ key: 'a', value: { kind: 'scalar', value: 1 } }],
    });
  });
});

describe('json single-line declaration (CommandCreateJsonSingleLine)', () => {
  it.each([
    ['boolTrue', 'true', { kind: 'scalar', value: true }],
    ['boolFalse', 'false', { kind: 'scalar', value: false }],
    ['numberVal', '42', { kind: 'scalar', value: 42 }],
    ['negativeNumber', '-7', { kind: 'scalar', value: -7 }],
    ['nullLit', 'null', { kind: 'scalar', value: null }],
    ['stringVal', '"hello"', { kind: 'scalar', value: 'hello' }],
    [
      'arrayVal',
      '[1,2,3]',
      {
        kind: 'array',
        items: [
          { kind: 'scalar', value: 1 },
          { kind: 'scalar', value: 2 },
          { kind: 'scalar', value: 3 },
        ],
      },
    ],
    ['objectVal', '{"k": "v"}', { kind: 'object', entries: [{ key: 'k', value: { kind: 'scalar', value: 'v' } }] }],
  ] as const)('json %s value %s parses to %j', (name, literal, expected) => {
    const ast = parse(`json ${name} ${literal}`);
    expect(stateView(findState(ast, name))?.jsonValue).toEqual(expected);
  });

  it('quoted display + as-alias form resolves id/display', () => {
    const ast = parse('json "Display Text" as sid 42');
    const s = findState(ast, 'sid');
    expect(s?.display).toBe('Display Text');
    expect(stateView(s)?.jsonValue).toEqual({ kind: 'scalar', value: 42 });
  });

  it('captures stereotype and color', () => {
    const ast = parse('json styled <<st>> #blue 1');
    const s = findState(ast, 'styled');
    expect(s?.stereotype).toBe('st');
    expect(s?.color).toBe('#blue');
  });

  it('does not consume subsequent lines (single-line, no pending body)', () => {
    const ast = parse(`
      json single 1
      state Next
    `);
    expect(stateView(findState(ast, 'single'))?.jsonValue).toEqual({ kind: 'scalar', value: 1 });
    expect(findState(ast, 'Next')).toBeDefined();
  });
});

describe('the closing line of a json body', () => {
  it('is a bare brace, with or without surrounding whitespace', () => {
    for (const closer of ['}', '  }  ']) {
      const block: UmlSource = { lines: ['json J {', '"a": 1', closer, 'state T'], type: 'state' };
      expect(
        parseAst(statePlugin, block).states.map((s) => s.id),
        closer,
      ).toEqual(['J', 'T']);
    }
  });

  it('is nothing else: the body never ends, so the opener is refused', () => {
    for (const last of ['"b": 1', '} extra']) {
      const block: UmlSource = { lines: ['json J {', '"a": 1', last], type: 'state' };
      expect(parseRefusalOf(statePlugin.parse(block)), last).toMatchObject({ ...OPENER_REFUSED, line: 0 });
    }
  });
});
