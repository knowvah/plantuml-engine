/** `FontConfiguration#adjustColorForBackground` (`FontConfiguration.java:361-368`). */
import { describe, expect, it } from 'vitest';
import { adjustColorForBackground } from '../../../src/core/klimt/color/background-relative-color.js';

const SCHEME = '#?navy:lime';

describe('adjustColorForBackground', () => {
  it('leaves a colour with a value of its own', () => {
    expect(adjustColorForBackground('#123456', '#000000', '#FFFFFF')).toBe('#123456');
  });

  it.each([
    ['a light fill', '#FFFFFF', '#000000', '#000080'],
    ['a dark fill', '#400000', '#FFFFFF', '#00FF00'],
    ['a transparent fill: the diagram background', 'transparent', '#000000', '#00FF00'],
    ['no fill: the diagram background', 'none', '#FFFFFF', '#000080'],
    ['a fill that is itself relative', '#?white:black', '#000000', '#00FF00'],
  ])('%s', (_name, fill, background, expected) => {
    expect(adjustColorForBackground(SCHEME, fill, background)).toBe(expected);
  });

  it('a gradient fill answers for its first colour (HColorGradient.java:108-110)', () => {
    const fill = { color1: '#000000', color2: '#FFFFFF', policy: '-' } as const;
    expect(adjustColorForBackground(SCHEME, fill, '#FFFFFF')).toBe('#00FF00');
  });

  it('automatic is the opposite of the fill', () => {
    expect(adjustColorForBackground('automatic', '#000000', '#FFFFFF')).toBe('#FFFFFF');
  });
});
