/**
 * dsq D4: the description caller tier. Without a caller theme a read is the style's; with one, a property still at the
 * untouched default skin keeps the reader's pre-dsq (`legacy`) value, a property the document styled keeps the style,
 * and a caller that replaced `colors.elements` keeps every legacy value (#312, `style-caller-theme.ts`).
 */
import { describe, expect, it } from 'vitest';

import { currentStyleBuilderOf } from '../../../src/core/document-back-color.js';
import { FontStyle, type FontConfiguration } from '../../../src/core/klimt/shape/UText.js';
import { preprocess } from '../../../src/core/preprocessor.js';
import { withCallerTheme } from '../../../src/core/style-caller-theme.js';
import type { Style } from '../../../src/core/style/Style.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import { defaultTheme } from '../../../src/core/theme.js';
import {
  callerFont,
  callerPaint,
  callerValue,
  type CallerRead,
} from '../../../src/diagrams/description/description-caller-tier.js';
import { styleFont, stylePaint } from '../../../src/diagrams/description/description-entity-style.js';

const QUERY = StyleQueries.ELEMENT.add('componentDiagram').add('component');
const LEGACY_PAINT = '#123456';
const LEGACY_FONT: FontConfiguration = {
  family: 'Courier',
  size: 30,
  color: '#654321',
  styles: new Set([FontStyle.BOLD]),
};

function styleOf(...style: string[]): Style {
  const source = ['@startuml', '<style>', ...style, '</style>', '@enduml'].join('\n');
  const merged = currentStyleBuilderOf(preprocess(source)).getMergedStyle(QUERY);
  if (merged === undefined) throw new Error('no style merged');
  return merged;
}

const UNTOUCHED = styleOf();
const STYLED = styleOf('component { LineColor red; FontColor blue; Shadowing 4 }');
const CALLER = withCallerTheme(defaultTheme, 'dark');
const ELEMENTS_REPLACED = withCallerTheme(defaultTheme, { colors: { elements: {} } });

function read(theme: typeof defaultTheme, style: Style): CallerRead {
  return { theme, style, query: QUERY };
}

describe('description caller tier (dsq D4)', () => {
  it('without a caller theme every read is the style value', () => {
    const r = read(defaultTheme, UNTOUCHED);
    expect(callerPaint(r, 'LineColor', LEGACY_PAINT, '#181818')).toBe('#181818');
    expect(callerValue(r, 'Shadowing', 0, 3)).toBe(3);
    expect(callerFont(r, LEGACY_FONT, styleFont(UNTOUCHED))).toEqual(styleFont(UNTOUCHED));
  });

  it('under a caller theme an untouched default keeps the legacy value, a falsy one included', () => {
    const r = read(CALLER, UNTOUCHED);
    expect(callerPaint(r, 'LineColor', LEGACY_PAINT, '#181818')).toBe(LEGACY_PAINT);
    expect(callerValue(r, 'Shadowing', 0, 3)).toBe(0);
  });

  it('under a caller theme a property the document styled keeps the style', () => {
    const r = read(CALLER, STYLED);
    expect(callerPaint(r, 'LineColor', LEGACY_PAINT, stylePaint(STYLED, 'LineColor')!)).toBe('#FF0000');
    expect(callerValue(r, 'Shadowing', 0, STYLED.getShadowing())).toBe(4);
  });

  it('a caller that replaced colors.elements keeps every legacy value (#312)', () => {
    const r = read(ELEMENTS_REPLACED, STYLED);
    expect(callerPaint(r, 'LineColor', LEGACY_PAINT, stylePaint(STYLED, 'LineColor')!)).toBe(LEGACY_PAINT);
    expect(callerValue(r, 'Shadowing', 0, STYLED.getShadowing())).toBe(0);
    const styled = styleFont(STYLED);
    const font = callerFont(r, LEGACY_FONT, styled);
    expect({ family: font.family, size: font.size, color: font.color, styles: [...font.styles] }).toEqual({
      family: LEGACY_FONT.family,
      size: LEGACY_FONT.size,
      color: LEGACY_FONT.color,
      styles: [FontStyle.BOLD],
    });
    expect([styled.color, 'hColor' in font]).toEqual(['#0000FF', false]);
  });

  it('callerFont picks each property on its own and keeps hColor only with the styled colour', () => {
    const styled = styleFont(STYLED);
    const font = callerFont(read(CALLER, STYLED), LEGACY_FONT, styled);
    expect({ family: font.family, size: font.size, color: font.color, styles: [...font.styles] }).toEqual({
      family: LEGACY_FONT.family,
      size: LEGACY_FONT.size,
      color: styled.color,
      styles: [FontStyle.BOLD],
    });
    expect(font.hColor).toBe(styled.hColor);
    const untouched = callerFont(read(CALLER, UNTOUCHED), LEGACY_FONT, styleFont(UNTOUCHED));
    expect({ color: untouched.color, hasHColor: 'hColor' in untouched }).toEqual({
      color: LEGACY_FONT.color,
      hasHColor: false,
    });
  });
});
