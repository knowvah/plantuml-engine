/**
 * csq T6: a class-like leaf's box reads `EntityImageClass#getStyle` and `#getStyleHeader` on the entity's builder, its own
 * colours first (`svek/image/EntityImageClass.java:88-104,166-245`).
 */
import { describe, expect, it } from 'vitest';
import type { RenderOptions } from '../../../src/index.js';
import { partialTheme, render as renderSource, style, uml } from '../../helpers/class-style.js';

const render = (lines: readonly string[], theme?: RenderOptions['theme']): string =>
  renderSource(uml(...lines), theme === undefined ? {} : { theme });

const ATTRIBUTES = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'rx'];

/** The rectangles of entity `name`, each as `fill|stroke|stroke-width|stroke-dasharray|rx`. */
function rects(svg: string, name: string): string[] {
  const group = new RegExp(`data-qualified-name="${name}"[^>]*>(.*?)</g>`, 's').exec(svg)?.[1] ?? '';
  return [...group.matchAll(/<rect ([^>]*)>/g)].map(([, tag]) =>
    ATTRIBUTES.map((name) => new RegExp(`(?:^|[ ;"])${name}(?:="|:)([^";]+)`).exec(tag!)?.[1] ?? '-').join('|'),
  );
}

describe('the box style', () => {
  it('takes a tag rule over the class rule, on the header and the body apart', () => {
    const svg = render([
      ...style('class {', 'BackgroundColor #111111', 'header { BackgroundColor #222222 }', '}'),
      ...style('.t { BackgroundColor #333333 }'),
      'class A',
      'class B <<t>>',
    ]);
    expect(rects(svg, 'A').map((r) => r.split('|')[0])).toEqual(['#111', '#222', '#222', 'none']);
    expect(rects(svg, 'B').map((r) => r.split('|')[0])).toEqual(['#333']);
  });

  it('puts an inline colour before a tagged style', () => {
    const svg = render([...style('.t { BackgroundColor #333333', 'LineColor #444444 }'), 'class A <<t>> #ff0000']);
    expect(rects(svg, 'A')).toEqual(['#F00|#444|0.5|-|2.5']);
  });

  it('reads the dash with the thickness, and an inline line style replaces both', () => {
    const svg = render([
      ...style('class {', 'LineStyle 4-2', 'LineThickness 2', '}'),
      'class A',
      'class B ##[dotted]red',
    ]);
    expect(rects(svg, 'A')).toEqual(['#F1F1F1|#181818|2|4,2|2.5']);
    expect(rects(svg, 'B')).toEqual(['#F1F1F1|#F00|1|1,3|2.5']);
  });

  it('draws one header rectangle under the border colour when RoundCorner is 0 (`:219-224`)', () => {
    const svg = render([
      ...style('class {', 'RoundCorner 0', 'LineColor #0000ff', 'header { BackgroundColor #ffff00 }', '}'),
      'class A',
    ]);
    expect(rects(svg, 'A')).toEqual(['#F1F1F1|#00F|0.5|-|-', '#FF0|#00F|0.5|-|-']);
  });

  it('gives each entity the style of its own line', () => {
    const svg = render(['class A', ...style('class { BackgroundColor #111111 }'), 'class B']);
    expect(rects(svg, 'A')).toEqual(['#F1F1F1|#181818|0.5|-|2.5']);
    expect(rects(svg, 'B')).toEqual(['#111|#181818|0.5|-|2.5']);
  });
});

describe('the caller tier (csq D4)', () => {
  const CALLER = partialTheme({ colors: { graph: { classBackground: '#ABCDEF' } } }).theme;

  it('keeps the caller value for a property the document leaves at the skin default', () => {
    expect(rects(render(['class A'], CALLER), 'A')).toEqual(['#ABCDEF|#181818|0.5|-|2.5']);
  });

  it('yields to a document style', () => {
    const svg = render([...style('class { BackgroundColor #111111 }'), 'class A'], CALLER);
    expect(rects(svg, 'A').map((r) => r.split('|')[0])[0]).toBe('#111');
  });
});

describe('a stereotype named after an Object.prototype member', () => {
  it('finds no entry in a `<<stereo>>` map', () => {
    const svg = render(['skinparam classBackgroundColor<<x>> red', 'class A <<constructor>>', 'class B <<x>>']);
    const fill = (name: string): string | undefined => rects(svg, name)[0]?.split('|')[0];
    expect([fill('A'), fill('B')]).toEqual(['#F1F1F1', '#F00']);
  });
});
