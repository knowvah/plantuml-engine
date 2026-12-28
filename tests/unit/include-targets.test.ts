/** What a text scan sees in a text, and what it knows it cannot tell (decision D7 of `plans/include-resolution`). */
import { describe, expect, it } from 'vitest';

import { isComputed, networkUrlOf, scanText } from '../../src/core/include-targets.js';
import { EMPTY_INCLUDE_STORE } from '../../src/core/tim/IncludeStore.js';
import { ARCHIVE, ZZ_THEME_FILE } from '../helpers/include-literals.js';

const NO_NAMES: ReadonlySet<string> = new Set();

const scan = (...lines: string[]): ReturnType<typeof scanText> => scanText(lines.join('\n'), EMPTY_INCLUDE_STORE);

describe('isComputed', () => {
  it.each([
    ['$p', true],
    ['lib/$p.iuml', true],
    ['%string("x")', true],
    ['lib/%upper ("x")', true],
    ['a$b.iuml', true],
    ['https://h.example/a%20b.iuml', false],
    ['cost$.iuml', false],
    ['LIB/a.iuml', false],
  ])('%s: %s', (target, expected) => {
    expect(isComputed(target, NO_NAMES)).toBe(expected);
  });

  it('takes a defined name only as a whole word', () => {
    const names = new Set(['LIB']);
    expect(['LIB/a.iuml', 'x/LIB.iuml', 'LIBS/a.iuml', 'lib/a.iuml'].map((t) => isComputed(t, names))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});

describe('scanText', () => {
  it.each([
    ['!define LIB lib', 'LIB'],
    ['!define LIB(x) lib', 'LIB'],
    ['!definelong LIB', 'LIB'],
    ['  !lib = "x"', 'lib'],
    ['!global $lib = "x"', '$lib'],
    ['!local lib ?= "x"', 'lib'],
    ['!foreach item in $list', 'item'],
    ['!define Été x', 'Été'],
  ])('reads the name that %s defines', (line, name) => {
    expect(scan(line).names).toEqual([name]);
  });

  it.each([['!if x == 1'], ['lib = "x"'], ['!include a=b'], ['!procedure $p(file)']])('reads no name in %s', (line) => {
    expect(scan(line).names).toEqual([]);
  });

  it('knows the line of each target, from 0, whatever stands between them', () => {
    const { targets } = scan('@startuml', '!include a.iuml', '', "' !include no.iuml", 'rectangle x', '!theme zz');
    expect(targets.map(({ url, line }) => [url, line])).toEqual([
      ['a.iuml', 1],
      [ZZ_THEME_FILE, 5],
    ]);
  });

  it('knows a target by its parameter, inside the body only', () => {
    const { targets } = scan(
      '!unquoted procedure INC(file, $ext = "iuml")',
      '!include file',
      '!include other.iuml',
      '!endprocedure',
      '!include file',
    );
    expect(targets.map(({ url, inBody, takesParameter }) => [url, inBody, takesParameter])).toEqual([
      ['file', true, true],
      ['other.iuml', true, false],
      ['file', false, false],
    ]);
  });

  /** Whether each `!include f` of `lines` stands in a body. */
  const inBodies = (...lines: string[]): boolean[] => scan(...lines).targets.map(({ inBody }) => inBody);

  it.each([
    ['!procedure $p()', '!endprocedure'],
    ['!unquoted function $f()', '!endfunction'],
    ['!definelong D(x)', '!enddefinelong'],
    ['!startsub S', '!endsub'],
  ])('opens a body at %s and ends it at %s', (start, end) => {
    expect(inBodies('!include f', start, '!include f', end, '!include f')).toEqual([false, true, false]);
  });

  it('opens none for a function of one line', () => {
    expect(inBodies('!function $f($x) !return $x', '!include f')).toEqual([false]);
  });

  // A default is read up to the next comma or parenthesis, so a word after one is taken for a parameter. It only costs
  // an error that the interpreter reports in place of the walk.
  it('splits the parameters at every comma and stops at the first parenthesis', () => {
    const taken = (signature: string, ...urls: string[]): boolean[] =>
      scan(signature, ...urls.map((url) => `!include ${url}`)).targets.map(({ takesParameter }) => takesParameter);

    expect(taken('!procedure $p($a = "x,lib", $b)', '$a', 'x', 'lib/f', '$b')).toEqual([true, false, true, true]);
    expect(taken('!procedure $p($a = f(1), $b)', '$a', '$b')).toEqual([true, false]);
    expect(taken('!procedure $p($a = "x, lib", $b)', 'lib/f', '$b')).toEqual([true, true]);
  });

  it('asks for no file for the form that upstream never finished', () => {
    expect(scan('!include [x]', '!include [x]!0', '!include [x').targets.map(({ url }) => url)).toEqual(['[x']);
  });

  it('knows a target that names one block', () => {
    const { targets } = scan('!include a!0', '!include a', '!includesub a!X', '!includesub X', '!theme zz');
    expect(targets.map(({ url, selected, directive }) => [url, selected, directive])).toEqual([
      ['a', true, '!include'],
      ['a', false, '!include'],
      ['a', true, '!includesub'],
      [ZZ_THEME_FILE, false, '!theme'],
    ]);
  });

  it('reads the argument of an !import', () => {
    expect(scan(`!import ${ARCHIVE}  `, '  !import $zip', '!imports x').imports).toEqual([ARCHIVE, '$zip']);
  });
});

describe('networkUrlOf', () => {
  it.each([
    ['lib/a.iuml', undefined],
    ['repo:x', undefined],
    ['//host.example/x', 'https://host.example/x'],
    ['HTTPS://h.example/x', 'HTTPS://h.example/x'],
  ])('%s: %s', (target, expected) => {
    expect(networkUrlOf(target)).toBe(expected);
  });
});
