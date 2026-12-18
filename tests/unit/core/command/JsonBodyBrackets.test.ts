/** Which json bodies `JsonBodyBrackets` spares the parser. */
import { describe, expect, it } from 'vitest';

import { parseJsonNode } from '../../../../src/core/command/CommandCreateJson.js';
import { JsonBodyBrackets } from '../../../../src/core/command/JsonBodyBrackets.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';

function canParse(...lines: string[]): boolean {
  const brackets = new JsonBodyBrackets();
  for (const line of lines) brackets.add(new StringLocated(line, undefined));
  return brackets.canParse();
}

function parses(body: string): boolean {
  return [`{${body}}`, body].some((text) => parseJsonNode(text) !== null);
}

describe('JsonBodyBrackets', () => {
  it.each([
    [true, ['"a": 1']],
    [true, ['"a": {', '"b": [1]', '}']],
    [false, ['"a": {', '"b": 1']],
    [false, ['}', '{']],
    [false, ['"a']],
    [true, ['"a}": "{["']],
    [true, [String.raw`"a\"{": 1`]],
    [true, [String.raw`"a\\": 1`]],
    [true, [String.raw`"\u007b": 1`]],
  ])('%s for %j', (expected, lines) => {
    expect(canParse(...lines)).toBe(expected);
  });

  it.each([
    ['after the backslash', ['"a\\', '"{": 1']],
    ['inside the four hex digits', ['"a\\u00', '7b": 1']],
  ])('reads an escape cut over two lines %s', (_where, lines) => {
    expect(canParse(...lines)).toBe(true);
    expect(parses(lines.join(''))).toBe(true);
  });

  it('never refuses a body that parses', () => {
    const alphabet = ['"', 'a', '\\', '{', '}', ':', '1', '[', ']'];
    let bodies = [''];
    const wrong: string[] = [];
    for (let i = 0; i < 5; i++) {
      bodies = bodies.flatMap((body) => alphabet.map((c) => body + c));
      wrong.push(...bodies.filter((body) => !canParse(body) && parses(body)));
    }
    expect(wrong).toEqual([]);
  });
});
