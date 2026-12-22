/** `RenderOptions.theme` as config lines (#312, ctc D3 and D6). */
import { describe, expect, it, vi } from 'vitest';
import type { RenderOptions } from '../../../src/index.js';
import { safeGuillemet, safeValue } from '../../../src/core/theme-config-value.js';
import { callerConfigOf, configLinesOf, type ThemeOption } from '../../../src/core/theme-config.js';

describe('configLinesOf: a named theme', () => {
  it.each([
    ['default', []],
    ['sketchy', ['!theme sketchy']],
    ['monochrome', ['skinparam monochrome true']],
    ['dark', ['skinparam mode dark']],
    ['cerulean', ['!theme cerulean']],
    ['toString', ['!theme toString']],
    ['amiga from <C4/themes>', ['!theme amiga from <C4/themes>']],
    ['x FROM  https://h/a%20b;c!d', ['!theme x from https://h/a%20b;c!d']],
    ['x from ../themes', ['!theme x from ../themes']],
  ])('%s', (name, lines) => {
    expect(configLinesOf(name)).toEqual(lines);
  });

  it('no theme is no line', () => {
    expect(configLinesOf(undefined)).toEqual([]);
  });

  it('a name that would leave its line is left out and reported without its text', () => {
    const warn = vi.fn();
    expect(configLinesOf('x\n!include y', warn)).toEqual([]);
    expect(warn.mock.calls).toEqual([["theme: the theme name is ignored, it cannot be written on a '!theme' line"]]);
  });

  it.each([
    'x from y\n!include z',
    'x from y\uE103z',
    'x from %getenv("HOME")',
    'x from $f ()',
    "x from a /' b",
    'x from y\\',
    'x from ',
    ' from y',
    '<x> from y',
    '<x>',
  ])('%j is left out and reported', (name) => {
    const warn = vi.fn();
    expect(configLinesOf(name, warn)).toEqual([]);
    expect(warn.mock.calls).toEqual([["theme: the theme name is ignored, it cannot be written on a '!theme' line"]]);
  });

  it('an empty name is left out and reported', () => {
    const warn = vi.fn();
    expect(configLinesOf('', warn)).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it.each([5, true, ['dark']])('%j is neither a name nor an object', (theme) => {
    const warn = vi.fn();
    expect(configLinesOf(theme as unknown as ThemeOption, warn)).toEqual([]);
    expect(warn.mock.calls).toEqual([['theme: the theme is ignored, it is neither a name nor an object']]);
  });

  it('null is no theme', () => {
    expect(configLinesOf(null as unknown as ThemeOption)).toEqual([]);
  });
});

describe('callerConfigOf', () => {
  it('reads theme and onWarning off the options', () => {
    const onWarning = vi.fn();
    expect(callerConfigOf(undefined)).toEqual([]);
    expect(callerConfigOf({ theme: 'dark', onWarning })).toEqual(['skinparam mode dark']);
    expect(callerConfigOf({ theme: '%x()', onWarning } as unknown as RenderOptions)).toEqual([]);
    expect(onWarning).toHaveBeenCalledTimes(1);
  });

  it.each([null, 'warn'])('an onWarning that is no function (%j) reports to nobody', (onWarning) => {
    expect(callerConfigOf({ theme: '', onWarning } as unknown as RenderOptions)).toEqual([]);
  });
});

describe('safeValue (D6)', () => {
  it.each(['red', '#1B1B1B', '#red|blue', '#red/blue', '#red\\blue', 'Segoe Print', '1.5', '"DejaVu Sans"'])(
    'keeps %s',
    (value) => {
      const warn = vi.fn();
      expect(safeValue('colors.text', ` ${value} `, warn)).toBe(value);
      expect(warn).not.toHaveBeenCalled();
    },
  );

  it.each([
    '',
    'a\nb',
    'a\rb',
    '{',
    '}',
    '<b>',
    'a;b',
    '%x',
    '$x',
    '!x',
    "/' x",
    '/* x',
    'red\\',
    '"open',
    'a\uE100b',
    'a\uE103b',
    'a\uE123b',
  ])('leaves out %j, naming the field and not the value', (value) => {
    const warn = vi.fn();
    expect(safeValue('colors.text', value, warn)).toBeUndefined();
    expect(warn.mock.calls).toEqual([
      ["theme: 'colors.text' is ignored, its value cannot be written as a skinparam or style value"],
    ]);
  });
});

describe('safeGuillemet', () => {
  it('keeps < and >, and nothing else safeValue refuses', () => {
    const warn = vi.fn();
    expect(safeGuillemet('guillemetStart', '<<', warn)).toBe('<<');
    expect(safeGuillemet('guillemetStart', '<{', warn)).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
