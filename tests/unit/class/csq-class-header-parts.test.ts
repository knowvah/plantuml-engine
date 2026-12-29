/**
 * csq T8: the generic box, the spot, the stereotype's font and a member's visibility icon read their own merged styles on
 * the diagram's builder (`EntityImageClassHeader.java:82-194`, `MethodsOrFieldsArea.java:340-368`). Each expected value is
 * the jar's, from the `tests/fixtures/class-style/` oracles named in the titles.
 */
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { partialTheme, style, uml } from '../../helpers/class-style.js';
import { rawTagsOf as tags, rawAttr as attr, tagsOf } from '../../helpers/svg-tags.js';

const SPOT_YELLOW = style('spot { spotClass { BackGroundColor yellow } }');
const SPOT_RED = 'skinparam stereotypeCBackgroundColor red';
const spotFill = (...lines: string[]): string | undefined =>
  attr(tags(renderSync(uml(...lines)), 'ellipse')[0], 'fill');

describe('spot', () => {
  it('p_spot_skinparam_then_style: the later <style> wins', () => {
    expect(spotFill(SPOT_RED, ...SPOT_YELLOW, 'class A')).toBe('#FF0');
  });

  it('p_spot_style_then_skinparam: the later skinparam wins', () => {
    expect(spotFill(...SPOT_YELLOW, SPOT_RED, 'class A')).toBe('#F00');
  });

  it("p_spot_own_color: the stereotype's own colour wins over the style", () => {
    expect(spotFill(...SPOT_YELLOW, 'class A << (E,#FF7700) t >>')).toBe('#F70');
  });

  it("a caller theme keeps the flat border, and the document's style still wins over it", () => {
    const { theme } = partialTheme({ colors: { border: '#123456' } });
    const ellipse = tagsOf(renderSync(uml(...SPOT_YELLOW, 'class A'), { theme: theme! }), 'ellipse')[0]!;
    expect([ellipse['fill'], ellipse['stroke']]).toEqual(['#FF0', '#123456']);
  });
});

describe('generic', () => {
  const GENERIC = style('.t { generic {', ' BackGroundColor red', ' LineColor blue', '} }');

  it('p_generic_tag: a stereotype reaches the generic box of its own class only', () => {
    const boxes = tagsOf(renderSync(uml(...GENERIC, 'class A<T> <<t>>', 'class B<T>')), 'rect').filter(
      (r) => r['stroke-dasharray'] !== undefined,
    );
    expect(boxes.map((b) => [b['fill'], b['stroke']])).toEqual([
      ['#F00', '#00F'],
      ['#FFF', '#181818'],
    ]);
  });

  it("p_stereotype_text_color: its text and the label take the stereotype's font, not the entity's #text", () => {
    const green = style('classDiagram { class { stereotype { FontColor green } } }');
    const texts = tags(renderSync(uml(...green, 'class A<T> <<t>> #text:red')), 'text');
    expect(texts.map((t) => attr(t, 'fill'))).toEqual(['#008000', '#F00', '#008000']);
  });

  it("p_stereotype_text_color: a large generic's text reaches above its box and moves the drawing down", () => {
    const large = style('classDiagram { class { stereotype { FontSize 16 } } }');
    const rects = tags(renderSync(uml(...large, 'class A<T>', 'class B')), 'rect');
    expect(rects.map((r) => attr(r, 'y'))).toEqual(['10.056', '7.056', '10.056']);
  });
});

describe('member visibility icon', () => {
  const ICONS = style('visibilityIcon {', ' LineColor purple', ' private {', ' BackGroundColor red', ' }', '}');

  it('p_visibility_members: a field has no fill, a method has, and the header icon ignores the style', () => {
    const svg = renderSync(uml(...ICONS, '-class A {', ' -bb', ' -cc()', '}'));
    const icons = [...svg.matchAll(/data-visibility-modifier="(\w+)"><rect ([^>]*)>/g)].map((m) => [
      m[1],
      attr(` ${m[2]}`, 'fill'),
      / style="stroke:([^;]*);/.exec(` ${m[2]}`)?.[1],
    ]);
    expect(icons).toEqual([
      ['PRIVATE_METHOD', '#F24D5C', '#C82930'],
      ['PRIVATE_FIELD', 'none', '#800080'],
      ['PRIVATE_METHOD', '#F00', '#800080'],
    ]);
  });
});
