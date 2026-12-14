/**
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/text/Guillemet.java:51-68, 78-88
 */
import { describe, expect, it } from 'vitest';
import { GUILLEMET_DEFAULT, guillemetFromDescription, manageGuillemet } from '../../../../src/core/text/Guillemet.js';
import { GUILLEMET_DOUBLE_COMPARATOR, GUILLEMET_NONE } from '../../../../src/core/stereo/StereotypeDecoration.js';

describe('guillemetFromDescription', () => {
  it.each([['false'], ['FALSE'], ['<< >>']])('%s is the one <<-pair', (value) => {
    expect(guillemetFromDescription(value)).toBe(GUILLEMET_DOUBLE_COMPARATOR);
  });

  it('none is the one empty pair', () => {
    expect(guillemetFromDescription('NONE')).toBe(GUILLEMET_NONE);
  });

  it('takes the first two space-separated tokens, however many spaces part them', () => {
    expect(guillemetFromDescription('[[  ]]')).toEqual({ start: '[[', end: ']]' });
    expect(guillemetFromDescription('( ) x')).toEqual({ start: '(', end: ')' });
  });

  it.each([[null], ['one'], ['tab\tseparated'], ['  ']])('%j is the default pair', (value) => {
    expect(guillemetFromDescription(value)).toBe(GUILLEMET_DEFAULT);
  });
});

describe('manageGuillemet', () => {
  it('rewrites each run to the pair', () => {
    expect(manageGuillemet('<<a>> and << b >>')).toBe('«a» and «b»');
  });

  it('writes a replacement pattern in the pair as text', () => {
    const pair = { start: '$&', end: '$`' };
    expect(manageGuillemet('<<x>> <<y>>', pair)).toBe('$&x$` $&y$`');
  });

  it('is the identity for the <<-pair and for a line with no <', () => {
    expect(manageGuillemet('<<a>>', GUILLEMET_DOUBLE_COMPARATOR)).toBe('<<a>>');
    expect(manageGuillemet('a >> b')).toBe('a >> b');
  });
});
