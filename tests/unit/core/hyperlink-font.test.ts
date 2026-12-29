/** @see src/core/hyperlink-font.ts */
import { describe, expect, it } from 'vitest';
import { hyperlinkFontFields } from '../../../src/core/hyperlink-font.js';
import { UStroke } from '../../../src/core/klimt/UStroke.js';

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
