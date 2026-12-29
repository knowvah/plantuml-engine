/**
 * csq T9: an `object`, `map` or `json` leaf reads its box, its header and its body from its own merged styles on the
 * diagram's builder (`EntityImageObject.java:123-190`, `EntityImageMap.java:137-190`, `EntityImageJson.java:139-190`),
 * and an enhanced body wraps at the style's `MaximumWidth` (`MethodsOrFieldsArea.java:255,264`). Each expected value is
 * the jar's, from the `tests/fixtures/class-style/` oracles named in the titles.
 */
import { describe, expect, it } from 'vitest';
import { partialTheme, render, style, uml } from '../../helpers/class-style.js';
import { attrsOf, rawTagsOf as tags, rawAttr as attr, rawAttrs as attrs } from '../../helpers/svg-tags.js';

describe('sizes', () => {
  it("p_object_header_ink: a large name's ink rises above its box and moves the drawing down", () => {
    const css = style('header {', ' FontSize 30', '}');
    const boxes = tags(render(uml(...css, 'map M {', ' a => b', '}', 'json J {', ' "k": "v"', '}', 'class K')), 'rect');
    expect(attrs(boxes[0], 'y', 'width', 'height')).toEqual(['9.167', '38.938', '52']);
  });

  it("p_object_padding: the object's Padding is the margin around its name", () => {
    const css = style('object {', ' Padding 3 10 6 1', ' header {', ' FontSize 30', ' }', '}');
    const svg = render(uml(...css, 'object c {', ' y = 2', ' --', ' z = 3', '}'));
    expect(attrs(tags(svg, 'rect')[0], 'width', 'height')).toEqual(['42.712', '83']);
    expect(attr(tags(svg, 'text')[0], 'x')).toBe('16.356');
  });

  it('p_object_widths: MinimumWidth, MaximumWidth and LineStyle come from the kind', () => {
    const css = style(
      'objectDiagram {',
      ' MaximumWidth 60',
      ' object {',
      ' MinimumWidth 150',
      ' LineStyle 5',
      ' }',
      ' map {',
      ' MinimumWidth 170',
      ' }',
      '}',
    );
    const body = ' aa => some long text to wrap here';
    const [object, map] = tags(
      render(uml(...css, 'object a {', ' xxx = some long text to wrap here', '}', 'map M {', body, '}')),
      'rect',
    );
    expect(attrs(object, 'width', 'height')).toEqual(['150', '96']);
    expect(attrsOf(object!)['stroke-dasharray']).toBe('5,5');
    expect(attrs(map, 'width', 'height', 'stroke-dasharray')).toEqual(['170', '78', undefined]);
  });

  it.each(['object', 'class'])('p_enhanced_wrap_%s: a body with a separator wraps too', (kind) => {
    const css = style(`${kind} {`, ' MaximumWidth 60', '}');
    const body = [' +xxx = some long text to wrap here', ' --', ' -yyy = another long text to wrap'];
    const svg = render(uml(...css, 'skinparam classAttributeIconSize 12', `${kind} a {`, ...body, '}'));
    const rows = tags(svg, 'text').filter((t) => attr(t, 'x') === '27');
    const first = Number(attr(rows[0], 'y'));
    expect(rows.map((t) => Math.round(Number(attr(t, 'y')) - first))).toEqual([0, 14, 28, 42, 56, 78, 92, 106, 120]);
  });
});

describe('colours', () => {
  it('p_map_inline_colors: a map takes its inline header, line and back colours, but no dash and no text colour', () => {
    const inline = '#back:pink;line:blue;header:red;line.dashed;text:green';
    const svg = render(uml(`map M ${inline} {`, ' a => b', '}'));
    const box = attrsOf(tags(svg, 'rect')[0]!);
    expect(['fill', 'stroke', 'stroke-width', 'stroke-dasharray'].map((name) => box[name])).toEqual([
      '#FFC0CB',
      '#00F',
      '0.5',
      undefined,
    ]);
    expect(attr(tags(svg, 'path')[0], 'fill')).toBe('#F00');
    expect(tags(svg, 'text').map((t) => attr(t, 'fill'))).toEqual(['#000', '#000', '#000']);
  });

  it('p_object_order: the last declaration wins, whichever form it has', () => {
    const skin = 'skinparam objectBackgroundColor yellow';
    const css = style('object {', ' BackGroundColor pink', '}');
    const fill = (...lines: string[]): string | undefined =>
      attr(tags(render(uml(...lines, 'object a')), 'rect')[0], 'fill');
    expect([fill(skin, ...css), fill(...css, skin)]).toEqual(['#FFC0CB', '#FF0']);
  });

  it("a caller theme reaches an object only where the document's style says nothing", () => {
    const theme = partialTheme({ colors: { border: '#123456' } });
    const stroke = (...lines: string[]): string | undefined =>
      attrsOf(tags(render(uml(...lines, 'object a'), theme), 'rect')[0]!)['stroke'];
    expect([stroke(), stroke(...style('object {', ' LineColor red', '}'))]).toEqual(['#123456', '#F00']);
  });
});
