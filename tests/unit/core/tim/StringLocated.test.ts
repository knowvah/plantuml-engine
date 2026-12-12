import { describe, expect, it } from 'vitest';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { LineLocationImpl } from '../../../../src/core/tim/LineLocationImpl.js';

/** A real location -- SI6 replaced `LineLocation`'s `unknown` stand-in with the
 *  upstream interface (position / description / parent), so a bare string no
 *  longer types. */
const LOC_1 = new LineLocationImpl('string', undefined).oneLineRead();

describe('StringLocated', () => {
  it('exposes the wrapped string and location', () => {
    const sl = new StringLocated('!return 3', LOC_1);
    expect(sl.getString()).toBe('!return 3');
    expect(sl.getLocation()).toBe(LOC_1);
  });

  it('length() and charAt() delegate to the wrapped string', () => {
    const sl = new StringLocated('abc', undefined);
    expect(sl.length()).toBe(3);
    expect(sl.charAt(1)).toBe('b');
  });

  it('getType() defaults to PLAIN when no type was supplied at construction', () => {
    const sl = new StringLocated('some line', undefined);
    expect(sl.getType()).toBe('PLAIN');
  });

  it('getType() returns the explicitly-supplied classification', () => {
    const sl = new StringLocated('!return 3', undefined, 'RETURN');
    expect(sl.getType()).toBe('RETURN');
  });
});
describe('StringLocated#getTrimmed (batch 2b addition)', () => {
  it('returns the same instance when already trimmed', () => {
    const sl = new StringLocated('no-padding', undefined);
    expect(sl.getTrimmed()).toBe(sl);
  });

  it('returns the same instance for an empty string', () => {
    const sl = new StringLocated('', undefined);
    expect(sl.getTrimmed()).toBe(sl);
  });

  it('strips leading whitespace', () => {
    const sl = new StringLocated('   leading', undefined);
    expect(sl.getTrimmed().getString()).toBe('leading');
  });

  it('strips trailing whitespace', () => {
    const sl = new StringLocated('trailing   ', undefined);
    expect(sl.getTrimmed().getString()).toBe('trailing');
  });

  it('strips both leading and trailing whitespace, preserving interior spaces', () => {
    const sl = new StringLocated('  a b c  ', undefined);
    expect(sl.getTrimmed().getString()).toBe('a b c');
  });

  it('a string of only whitespace trims to empty', () => {
    const sl = new StringLocated('   ', undefined);
    expect(sl.getTrimmed().getString()).toBe('');
  });

  it('strips U+00A0 too, StringUtils.trin since 0c54c010cdf (StringLocated.java:194)', () => {
    expect(new StringLocated('\u00A0class A\u00A0 ', undefined).getTrimmed().getString()).toBe('class A');
    expect(new StringLocated('\u2003x', undefined).getTrimmed().getString()).toBe('\u2003x');
  });
});

describe('StringLocated#append (batch 2b addition)', () => {
  it('concatenates and preserves the location', () => {
    const sl = new StringLocated('abc', LOC_1);
    const appended = sl.append('def');
    expect(appended.getString()).toBe('abcdef');
    expect(appended.getLocation()).toBe(LOC_1);
  });
});

describe('StringLocated#removeInnerComment (batch 2b addition)', () => {
  it("strips a leading /'...'/ comment", () => {
    const sl = new StringLocated("/' hidden '/ rest", undefined);
    expect(sl.removeInnerComment().getString()).toBe(' rest');
  });

  it("strips a trailing /'...'/ comment", () => {
    const sl = new StringLocated("rest /' hidden '/", undefined);
    expect(sl.removeInnerComment().getString()).toBe('rest ');
  });

  it("strips a triple-quoted /'''...'''/ fenced comment", () => {
    const sl = new StringLocated("before /'''note'''/ after", undefined);
    expect(sl.removeInnerComment().getString()).toBe('before  after');
  });

  it('returns the same instance when there is no inner comment', () => {
    const sl = new StringLocated('plain content', undefined);
    expect(sl.removeInnerComment()).toBe(sl);
  });
});

describe('StringLocated#toString (StringLocated.java:155-160 at b066ee08c)', () => {
  it('writes the line after a "(SL) " prefix', () => {
    expect(new StringLocated('@startuml foo', undefined).toString()).toBe('(SL) @startuml foo');
  });

  it('writes a marker for the empty string', () => {
    expect(new StringLocated('', undefined).toString()).toBe('<<<EMPTY STRING>>>');
  });
});

describe('StringLocated#mayContainInterpolation (StringLocated.java:278-287 at b066ee08c)', () => {
  it.each([
    ['title !{x}', true],
    ['a } b { c !', true],
    ['title ${x}', false],
    ['title {x}', false],
    ['!x', false],
    ['{}', false],
  ])('%s -> %s', (text, expected) => {
    expect(new StringLocated(text, undefined).mayContainInterpolation()).toBe(expected);
  });
});
