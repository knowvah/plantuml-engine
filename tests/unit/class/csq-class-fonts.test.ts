/**
 * csq T7: a class box's name reads `EntityImageClassHeader`'s `styleHeader` on the diagram's builder, its members read
 * `EntityImageClass#getStyle` on the entity's, and the renderer draws the face the sizer measured.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClassHeader.java:99-116
 */
import { describe, expect, it } from 'vitest';
import type { RenderOptions } from '../../../src/index.js';
import { partialTheme, render as renderSource, uml } from '../../helpers/class-style.js';

const render = (lines: readonly string[], theme?: RenderOptions['theme']): string =>
  renderSource(uml(...lines), theme === undefined ? {} : { theme });

/** `content`'s `<text>` as `family|size|weight|style|fill`. */
function face(svg: string, content: string): string {
  const tag = new RegExp(`<text ([^>]*)>${content}</text>`).exec(svg)?.[1] ?? '';
  return ['font-family', 'font-size', 'font-weight', 'font-style', 'fill']
    .map((name) => new RegExp(`(?:^| )${name}="([^"]*)"`).exec(tag)?.[1] ?? '-')
    .join('|');
}

const CLASS_A = ['class Name {', 'member', '}'];

describe('the later declaration wins, whichever family names it', () => {
  it('classFontName, then defaultFontName: the name draws in the default family (jar `m255_font_name`)', () => {
    const svg = render(['skinparam classFontName Arial', 'skinparam defaultFontName Courier', ...CLASS_A]);
    expect(face(svg, 'Name')).toBe('Courier|14|-|-|#000');
    expect(face(svg, 'member')).toBe('Courier|14|-|-|#000');
  });

  it('classAttributeFontSize reaches the members, and the box is sized with the drawn font', () => {
    const svg = render(['skinparam classAttributeFontSize 28', ...CLASS_A]);
    expect(face(svg, 'member')).toBe('-|28|-|-|#000');
    const width = Number(/<rect [^>]* width="([\d.]+)"/.exec(svg)![1]);
    const drawn = Number(new RegExp('textLength="([\\d.]+)"[^>]*>member').exec(svg)![1]);
    expect(width).toBeCloseTo(drawn + 12, 2);
  });
});

describe('the builders', () => {
  it('a name takes a <style> placed after its class, a member does not', () => {
    const svg = render([...CLASS_A, '<style>', 'class { FontSize 20 }', '</style>']);
    expect(face(svg, 'Name')).toBe('-|20|-|-|#000');
    expect(face(svg, 'member')).toBe('-|14|-|-|#000');
  });
});

describe('an enhanced body', () => {
  it('draws a block title in the members font and the entity colour (`BodyEnhanced1.java:80`)', () => {
    const lines = ['class A #text:blue {', 'x', '== Title ==', 'y', '}'];
    const svg = render(['skinparam classAttributeFontSize 20', 'skinparam classAttributeFontStyle bold', ...lines]);
    expect(face(svg, 'Title')).toBe('-|20|700|-|#00F');
  });

  it('sets a sprite of a block title on the baseline of the title`s own font', () => {
    const sprite = ['sprite $s [2x2/16] {', 'FF', 'FF', '}'];
    const css = ['<style>', 'class { FontSize 30 }', '</style>'];
    const svg = render([...sprite, ...css, 'class A {', 'x', '== <$s> T ==', 'y', '}']);
    expect(/<image [^>]* y="([^"]*)"/.exec(svg)?.[1]).toBe('109.885');
    expect(/<text [^>]* y="([^"]*)"[^>]*>T</.exec(svg)?.[1]).toBe('107.833');
  });
});

describe('the circled character', () => {
  const glyph = (svg: string): string => /<path [^>]*d="([^"]*)"/.exec(svg)![1]!;

  it('takes defaultFontStyle unless it has a style of its own (`SkinParam#getFontFace`)', () => {
    const plain = glyph(render(['class A']));
    const styled = glyph(render(['skinparam defaultFontStyle italic', 'class A']));
    const own = glyph(
      render(['skinparam defaultFontStyle italic', 'skinparam circledCharacterFontStyle bold', 'class A']),
    );
    expect(styled).not.toBe(plain);
    expect(styled.startsWith('M23.836,29.06')).toBe(true);
    expect(own).toBe(plain);
  });
});

describe('a caller theme (#312)', () => {
  const CALLER = partialTheme({ colors: { graph: { classCascadeFontColor: '#5500AA' } } }).theme;

  it('colours the members and a block title, which share the box style`s font (`BodyEnhanced1.java:80`)', () => {
    const svg = render(['class A {', 'x', '== Title ==', 'y', '}'], CALLER);
    expect(face(svg, 'x')).toBe('-|14|-|-|#50A');
    expect(face(svg, 'Title')).toBe('-|14|-|-|#50A');
  });
});
