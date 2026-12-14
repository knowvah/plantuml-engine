/**
 * swk (#231): the two lane commands share `ActivityDiagram3#swimlane` (`ActivityDiagram3.java:88-97`), ported once in
 * `swimlane-dispatch.ts`. The pipe form is `CommandSwimlane.java:64-102`, the keyword form
 * `CommandSwimlane2.java:65-109`.
 */
import { describe, expect, it } from 'vitest';

import { UNKNOWN_COLOR_NEUTRAL } from '../../../src/core/klimt/color/HColorSet.js';
import type { ParseRefusal } from '../../../src/core/parse-refusal.js';
import type { ActivityDiagramAST } from '../../../src/diagrams/activity/ast.js';
import { parseActivity } from '../../../src/diagrams/activity/parser.js';
import { matchSwimlane2, type SwimlaneArgs } from '../../../src/diagrams/activity/swimlane-dispatch.js';
import { SWIMLANE_AT_START_MESSAGE } from '../../../src/diagrams/activity/swimlane-strategy.js';

const parse = (...lines: string[]): ActivityDiagramAST | ParseRefusal => parseActivity({ lines, type: 'activity' });

interface Lanes {
  readonly names: readonly string[];
  readonly colors: Readonly<Record<string, string>>;
  readonly displays: Readonly<Record<string, string>>;
}

/** The lanes of a document that parses. */
function lanesOf(...lines: string[]): Lanes {
  const ast = parse(...lines);
  if ('refused' in ast) throw new Error(`refused: ${JSON.stringify(ast)}`);
  return { names: ast.swimlanes, colors: ast.swimlaneColors ?? {}, displays: ast.swimlaneDisplays ?? {} };
}

/** What an unknown line gets. A lane line is refused as one, at its own line: an earlier lane stays accepted. */
const syntaxErrorAt = (line: number): object => ({ refused: true, kind: 'syntax', line, message: 'Syntax Error?' });

describe('|...| colour (ColorParser.exp6, ColorParser.java:100-102)', () => {
  it('takes a two-colour gradient', () => {
    expect(lanesOf('|#red|blue|L1|', ':a;')).toEqual({ names: ['L1'], colors: { L1: '#red|blue' }, displays: {} });
  });

  it('takes a one-colour prefix, with or without a title', () => {
    expect(lanesOf('|#pink|L1|First', ':a;')).toEqual({
      names: ['L1'],
      colors: { L1: '#pink' },
      displays: { L1: 'First' },
    });
  });

  it.each(['|#a|L1|', '|#light blue|L1|', '|#line:red|L1|'])('refuses %s, as no colour matches', (line) => {
    expect(parse('|L0|', line, ':a;')).toMatchObject(syntaxErrorAt(1));
  });
});

it('refuses a `|...|` line with a long unclosed colour at once', () => {
  const start = performance.now();
  expect(parse(`|#${'a'.repeat(100_000)}`)).toMatchObject(syntaxErrorAt(0));
  expect(performance.now() - start).toBeLessThan(1_000);
});

describe('a lane line keeps its `;`', () => {
  it.each([
    ['|L1|lab;', { L1: 'lab;' }],
    ['|L1|;', { L1: ';' }],
  ])('%s', (line, displays) => {
    expect(lanesOf(line, ':a;')).toEqual({ names: ['L1'], colors: {}, displays });
  });

  it.each(['|a|b|c|;', 'swimlane L1|x;'])('and %s, which no lane pattern takes, is refused', (line) => {
    expect(parse('|L0|', line, ':a;')).toMatchObject(syntaxErrorAt(1));
  });

  it('in its name too', () => {
    expect(lanesOf('|L1;|', ':a;').names).toEqual(['L1;']);
  });

  it('while a bare keyword still loses it', () => {
    const ast = parse('start;', ':a;');
    if ('refused' in ast) throw new Error('refused');
    expect(ast.nodes.map((n) => n.kind)).toEqual(['start', 'action']);
  });
});

describe('lane display (Swimlane.java:58-61, Swimlanes.java:164-165)', () => {
  it('splits the name into lines, and keeps the raw name as the identity', () => {
    expect(lanesOf(String.raw`|A\nB|`, ':a;', '|C|', ':b;', String.raw`|A\nB|`, ':c;')).toEqual({
      names: [String.raw`A\nB`, 'C'],
      colors: {},
      displays: { [String.raw`A\nB`]: 'A\nB' },
    });
  });

  it('splits the label into lines', () => {
    expect(lanesOf(String.raw`|L1|one\ntwo`, ':a;').displays).toEqual({ L1: 'one\ntwo' });
  });

  it('a later line without a label leaves the display, and one with a label replaces it', () => {
    expect(lanesOf('|L1|First', ':a;', '|L1|', ':b;').displays).toEqual({ L1: 'First' });
    expect(lanesOf('|L1|First', ':a;', '|L1|', ':b;', '|L1|Third', ':c;').displays).toEqual({ L1: 'Third' });
  });

  it('a label replaces a name that breaks, and a later bare line does not bring the name back', () => {
    const name = String.raw`A\nB`;
    expect(lanesOf(`|${name}|First`, ':a;', `|${name}|`, ':b;').displays).toEqual({ [name]: 'First' });
  });
});

describe('a lane may be named after a member of `Object.prototype`', () => {
  it.each(['constructor', 'toString', '__proto__'])('%s has no display or colour of its own', (name) => {
    const { names, colors, displays } = lanesOf('|#red|A|First', ':a;', `swimlane ${name}`, ':b;');
    expect(names).toEqual(['A', name]);
    expect([colors[name], displays[name]]).toEqual([undefined, undefined]);
  });

  it('and keeps the ones it is given', () => {
    const { colors, displays } = lanesOf('swimlane #red __proto__ as First', ':a;');
    expect([colors['__proto__'], displays['__proto__']]).toEqual(['#red', 'First']);
  });
});

/** A keyword line's lane, as `[colour, name, title]`. */
function keyword(line: string): readonly [string | undefined, string, string | undefined] | undefined {
  const ast = parse(line, ':a;');
  if ('refused' in ast) return undefined;
  const name = ast.swimlanes[0]!;
  return [ast.swimlaneColors?.[name], name, ast.swimlaneDisplays?.[name]];
}

describe('swimlane NAME (CommandSwimlane2.java:65-80)', () => {
  it.each([
    ['swimlane L1', [undefined, 'L1', undefined]],
    ['SWIMLANE L1', [undefined, 'L1', undefined]],
    ['swimlane #pink L1 as First', ['#pink', 'L1', 'First']],
    ['swimlane L1 AS First', [undefined, 'L1', 'First']],
    ['swimlane L1 as a as b', [undefined, 'L1', 'a as b']],
    // The colour comes before the name only.
    ['swimlane L1 #red', [undefined, 'L1 #red', undefined]],
    // `as` needs a title after it.
    ['swimlane L1 as', [undefined, 'L1 as', undefined]],
    // The name needs one character, so the colour gives its last one up.
    ['swimlane #FFF0', ['#FFF', '0', undefined]],
    ['swimlane #red-b', ['#red', '-b', undefined]],
    ['swimlane L1;', [undefined, 'L1;', undefined]],
    ['swimlane\tL1;', [undefined, 'L1;', undefined]],
    // Every blank around `as` goes with it.
    ['swimlane L1   as   First', [undefined, 'L1', 'First']],
    ['swimlane L1 \tas\t First', [undefined, 'L1', 'First']],
    // `[%s]` is ASCII blanks and U+00A0 (`Pattern2.java:56`). Any other space is text.
    ['swimlane\u00A0#pink\u00A0L1\u00A0as\u00A0First', ['#pink', 'L1', 'First']],
    ['swimlane L1\u2003as\u2003First', [undefined, 'L1\u2003as\u2003First', undefined]],
    ['swimlane #pink\u3000L1', ['#pink', '\u3000L1', undefined]],
    [String.raw`swimlane L1 as one\ntwo`, [undefined, 'L1', 'one\ntwo']],
  ])('%s', (line, lane) => {
    expect(keyword(line)).toEqual(lane);
  });

  it.each(['swimlane', 'swimlaneL1', 'swimlane L1|x', 'swimlane\u2003L1'])('refuses %s', (line) => {
    expect(parse('swimlane L0', line, ':a;')).toMatchObject(syntaxErrorAt(1));
  });

  it('stores the neutral for an unknown colour (#143)', () => {
    expect(keyword('swimlane #zzblue L1')).toEqual([UNKNOWN_COLOR_NEUTRAL, 'L1', undefined]);
  });

  it('is refused after an instruction, at its own line', () => {
    expect(parse('start', 'swimlane L1')).toMatchObject({
      refused: true,
      kind: 'execution',
      message: SWIMLANE_AT_START_MESSAGE,
    });
  });

  it('reaches the lane the other spelling made', () => {
    expect(lanesOf('|L1|First', ':a;', 'swimlane #pink L1', ':b;')).toEqual({
      names: ['L1'],
      colors: { L1: '#pink' },
      displays: { L1: 'First' },
    });
  });
});

/** `CommandSwimlane2`'s pattern as Java writes it (`CommandSwimlane2.java:65-80`, `ColorParser.java:43`), with `[%s]`
 *  spelled out (`Pattern2.java:56`). Never run it on a long line: it backtracks polynomially, and 10,000 spaces do not
 *  finish in minutes. */
const COLOR = String.raw`#\w+[-\\|/]?\w+`;
const BLANK = String.raw`[\t\n\x0B\f\r \u00A0]`;
const LITERAL = new RegExp(`^swimlane${BLANK}+(?:(${COLOR}))?${BLANK}*([^|]+?)(?:${BLANK}+as${BLANK}+([^|]+))?$`, 'i');
const literal = (line: string): SwimlaneArgs | undefined => {
  const m = LITERAL.exec(line);
  return m === null ? undefined : { name: m[2]!, color: m[1], label: m[3] };
};

/** Every string of up to `depth` tokens, each once. */
function* strings(tokens: readonly string[], depth: number, head = ''): Generator<string> {
  yield head;
  if (depth === 0) return;
  for (const t of tokens) yield* strings(tokens, depth - 1, head + t);
}

describe('matchSwimlane2 answers the literal pattern', () => {
  // `titled`: how many of the lines the literal pattern reads a title from.
  it.each([
    { what: 'names and colours', tokens: ['#', 'a', 'as', ' ', '|', '-', 'b', ';'], depth: 4, count: 4_681, titled: 0 },
    // A title takes five tokens: a name, a blank, `as`, a blank, the title.
    { what: 'titles', tokens: ['#', 'a', 'as', ' ', '|'], depth: 6, count: 19_531, titled: 96 },
    {
      what: 'separators, digits, capitals and blanks',
      tokens: ['#', 'A', 'AS', '1', '_', '/', '\\', '|', ' ', '\t', '\u00A0', '\u2003', '\uFEFF'],
      depth: 4,
      count: 30_941,
      titled: 0,
    },
    {
      what: 'titles between other blanks',
      tokens: ['a', 'as', '\t', '\u00A0', '\u2003'],
      depth: 5,
      count: 3_906,
      titled: 24,
    },
  ])('on every line of $what', ({ tokens, depth, count, titled }) => {
    const lines = [...strings(tokens, depth)].map((s) => `swimlane ${s}`.trim());
    expect(lines.length).toBe(count);
    expect(lines.filter((l) => JSON.stringify(matchSwimlane2(l)) !== JSON.stringify(literal(l)))).toEqual([]);
    expect(lines.filter((l) => literal(l)?.label !== undefined).length).toBe(titled);
  });

  it('at once on a long line', () => {
    const start = performance.now();
    expect(matchSwimlane2(`swimlane ${' '.repeat(10_000)}|`)).toBeUndefined();
    expect(matchSwimlane2(`swimlane #${'a'.repeat(10_000)}|`)).toBeUndefined();
    const as = matchSwimlane2(`swimlane a${' as '.repeat(2_500)}b`);
    expect({ name: as?.name, label: as?.label?.length }).toEqual({ name: 'a', label: 9_996 });
    expect(performance.now() - start).toBeLessThan(1_000);
  });
});
