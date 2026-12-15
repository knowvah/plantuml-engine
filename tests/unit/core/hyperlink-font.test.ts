/** @see src/core/hyperlink-font.ts */
import { describe, expect, it } from 'vitest';
import { hyperlinkFontFields, resolveHyperlinkSpec } from '../../../src/core/hyperlink-font.js';
import { UStroke } from '../../../src/core/klimt/UStroke.js';
import { defaultTheme } from '../../../src/core/theme.js';

const rootColor = { ...defaultTheme.colors, elements: { root: { hyperlinkColor: '#00FF00' } } };

describe('resolveHyperlinkSpec (FontConfiguration.java:212-217)', () => {
  it('is empty when neither the style nor a skinparam says anything', () => {
    expect(resolveHyperlinkSpec({ colors: { ...defaultTheme.colors, elements: {} } }, undefined, undefined)).toEqual(
      {},
    );
  });

  it('completes the cascade with the root skinparams', () => {
    expect(resolveHyperlinkSpec({ colors: rootColor, hyperlinkUnderline: false }, undefined, 2)).toEqual({
      hyperlinkColor: '#00FF00',
      hyperlinkUnderlineThickness: 0,
    });
  });

  it('prefers the cascade', () => {
    expect(resolveHyperlinkSpec({ colors: rootColor }, '#FF0000', 2)).toEqual({
      hyperlinkColor: '#FF0000',
      hyperlinkUnderlineThickness: 2,
    });
  });
});

describe('hyperlinkFontFields', () => {
  it('carries only what is set', () => {
    expect(hyperlinkFontFields({})).toEqual({});
    expect(hyperlinkFontFields({ hyperlinkColor: null })).toEqual({});
    expect(hyperlinkFontFields({ hyperlinkColor: '#FF0000', hyperlinkUnderlineThickness: 0 })).toEqual({
      hyperlinkColor: '#FF0000',
      hyperlinkUnderlineStroke: UStroke.withThickness(0),
    });
  });
});
