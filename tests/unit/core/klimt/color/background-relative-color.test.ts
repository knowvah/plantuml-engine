/** @see src/core/klimt/color/background-relative-color.ts */
import { describe, expect, it } from 'vitest';
import {
  adjustColorForBackground,
  asDrawable,
  documentBackground,
  isBackgroundRelativeColor,
  resolveBackgroundRelativeColor,
  resolveDocumentColors,
  resolveOnDefaultBackground,
} from '../../../../../src/core/klimt/color/background-relative-color.js';
import { HColorAutomagic } from '../../../../../src/core/klimt/color/HColorAutomagic.js';
import { HColorGradient } from '../../../../../src/core/klimt/color/HColorGradient.js';
import { HColorSet } from '../../../../../src/core/klimt/color/HColorSet.js';
import { HColors } from '../../../../../src/core/klimt/color/HColors.js';

const { BLACK, WHITE } = HColors;

describe('asDrawable', () => {
  it('passes a drawn colour through and spells a background-relative one', () => {
    const gradient = new HColorGradient(BLACK, WHITE, '|');
    expect(asDrawable(BLACK)).toBe(BLACK);
    expect(asDrawable(gradient)).toBe(gradient);
    expect(asDrawable('#123456')).toBe('#123456');
    expect(asDrawable(new HColorAutomagic())).toBe('automatic');
  });

  it('refuses any other class, as the Java cast does', () => {
    expect(() => asDrawable({})).toThrow('ClassCastException: a drawn colour is not an HColorSimple');
    expect(() => asDrawable(undefined)).toThrow('ClassCastException: a drawn colour is not an HColorSimple');
  });
});

describe('documentBackground (TitledDiagram.java:280-291)', () => {
  it('keeps a colour with a value of its own', () => {
    expect(documentBackground(BLACK)).toBe(BLACK);
  });

  it('resolves the others on a transparent background', () => {
    const scheme = HColorSet.instance().getColor('?red:blue');
    expect((documentBackground(new HColorAutomagic()) as typeof WHITE).asString()).toBe('#FFFFFF');
    expect((documentBackground(scheme) as typeof WHITE).asString()).toBe('#FF0000');
  });
});

describe('isBackgroundRelativeColor', () => {
  it.each([
    ['automatic', true],
    ['#AUTOMATIC', true],
    ['?red:blue', true],
    ['#?red:blue:green', true],
    ['?red', false],
    ['red', false],
  ])('%s: %s', (raw, expected) => {
    expect(isBackgroundRelativeColor(raw)).toBe(expected);
  });
});

describe('resolveBackgroundRelativeColor', () => {
  it.each([
    ['automatic', '#FFFFFF', '#000000'],
    ['automatic', '#000000', '#FFFFFF'],
    ['#?red:blue', '#FFFFFF', '#FF0000'],
    ['?red:blue', '#000000', '#0000FF'],
    ['?red:blue:lime', 'transparent', '#00FF00'],
  ])('%s on %s is %s', (raw, back, expected) => {
    expect(resolveBackgroundRelativeColor(raw, back)).toBe(expected);
  });

  it('answers undefined for a colour with a value of its own', () => {
    expect(resolveBackgroundRelativeColor('red', '#FFFFFF')).toBeUndefined();
  });
});

describe('resolveOnDefaultBackground (AbstractCommonUGraphic.java:121-140)', () => {
  it('leaves a colour with a value of its own', () => {
    expect(resolveOnDefaultBackground(BLACK, WHITE)).toBe(BLACK);
    expect(resolveOnDefaultBackground('#123456', WHITE)).toBe('#123456');
  });

  it('takes the opposite of a simple background', () => {
    expect((resolveOnDefaultBackground('automatic', WHITE) as typeof WHITE).asString()).toBe('#000000');
  });

  it('reads a gradient background by its first colour', () => {
    const gradient = new HColorGradient(BLACK, WHITE, '|');
    expect(resolveOnDefaultBackground('?red:blue', gradient)).toBe('#0000FF');
    expect(resolveOnDefaultBackground('?red:blue', '#FFFFFF')).toBe('#FF0000');
  });
});

describe('adjustColorForBackground (`FontConfiguration.java:361-368`)', () => {
  it('resolves on the fill, and on the document background where the fill is transparent', () => {
    expect(adjustColorForBackground('?red:blue', '#FFFFFF', '#000000')).toBe('#FF0000');
    expect(adjustColorForBackground('?red:blue', 'none', '#000000')).toBe('#0000FF');
  });

  it('answers a colour of its own, and one no scheme reads, as spelled', () => {
    expect(adjustColorForBackground('#123456', '#FFFFFF', '#000000')).toBe('#123456');
    expect(adjustColorForBackground('?red:', '#FFFFFF', '#000000')).toBe('?red:');
  });
});

describe('resolveDocumentColors', () => {
  it('resolves paints of attributes and of style, and leaves the text alone', () => {
    const svg = '<rect fill="automatic" style="stroke:#?red:blue;stroke-width:1;"/><text>fill="automatic"</text>';
    expect(resolveDocumentColors(svg, WHITE)).toBe(
      '<rect fill="#000" style="stroke:#F00;stroke-width:1;"/><text>fill="automatic"</text>',
    );
  });

  it('returns a document without such a colour as it is', () => {
    const svg = '<rect fill="#F00"/>';
    expect(resolveDocumentColors(svg, WHITE)).toBe(svg);
  });

  // CodeQL js/polynomial-redos: a tag scan that may cross `<` re-scans the rest of the input from every `<`.
  it('reads a long run of unclosed tags in linear time', () => {
    const svg = `${'<A'.repeat(200_000)}automatic`;
    const start = performance.now();
    expect(resolveDocumentColors(svg, WHITE)).toBe(svg);
    expect(performance.now() - start).toBeLessThan(1_000);
  });
});
