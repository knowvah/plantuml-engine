import { describe, it, expect } from 'vitest';
import { defaultTheme } from '../../../src/core/theme.js';
import { legacyTagEntry } from '../../../src/diagrams/class/class-tag-legacy.js';

describe('legacyTagEntry (DarkString.java:50-57)', () => {
  const cascade = { mystyle: { background: '#00FFFF' }, other: { background: '#FF0000' } };

  it('is the entry of the first label that has one', () => {
    const theme = {
      ...defaultTheme,
      colors: { ...defaultTheme.colors, graph: { ...defaultTheme.colors.graph, classTagCascade: cascade } },
    };
    expect(legacyTagEntry(theme, ['mystyle'])?.background).toBe('#00FFFF');
    expect(legacyTagEntry(theme, ['nomatch', 'other'])?.background).toBe('#FF0000');
  });

  it('returns undefined when no cascade exists or labels is undefined', () => {
    expect(legacyTagEntry(defaultTheme, ['mystyle'])).toBeUndefined();
    const theme = {
      ...defaultTheme,
      colors: { ...defaultTheme.colors, graph: { ...defaultTheme.colors.graph, classTagCascade: cascade } },
    };
    expect(legacyTagEntry(theme, undefined)).toBeUndefined();
  });
});
