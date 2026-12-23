/**
 * csq T12: a class link reads its line, its head, its label and its quantifiers from its own merged styles, on the
 * builder current at its line (`SvekEdge.java:869-905`, `GraphvizImageBuilder.java:261-275`), its label's wrap width on
 * the diagram's (`SvekEdge.java:289-294`), and a qualifier from the qualified class's (`Kal.java:93-99`). Each expected
 * value is the jar's, from the `tests/fixtures/class-style/` oracles named in the titles.
 */
import { describe, expect, it } from 'vitest';
import { parseClassLines } from '../../helpers/class-parse.js';
import { partialTheme, render, style, uml } from '../../helpers/class-style.js';
import { attrsOf, rawTagsOf as tags, rawAttr as attr, rawAttrs as attrs } from '../../helpers/svg-tags.js';

/** Each link's `<path>`, by its id. */
const line = (svg: string, id: string): string | undefined => tags(svg, 'path').find((t) => attr(t, 'id') === id);
/** A line's stroke properties, which its `style` holds. */
const drawn = (tag: string | undefined, ...names: readonly string[]): (string | undefined)[] =>
  names.map((name) => attrsOf(tag ?? '')[name]);
const textOf = (svg: string, text: string): string | undefined =>
  (svg.match(/<text [^>]*>[^<]*/g) ?? []).find((t) => t.endsWith(`>${text}`));
const CLASSES = ['class A', 'class B', 'class C'];

describe('the line', () => {
  it('p_link_style_between: a link keeps the style current at its line', () => {
    const svg = render(
      uml(
        ...style('arrow {', ' LineColor red', ' FontSize 9', '}'),
        'A "1" --> "2" B : one',
        ...style('arrow {', ' LineColor blue', ' FontSize 18', ' LineThickness 2', '}'),
        'B "3" --> "4" C : two',
      ),
    );
    expect(drawn(line(svg, 'A-to-B'), 'stroke', 'stroke-width')).toEqual(['#F00', '1']);
    expect(drawn(line(svg, 'B-to-C'), 'stroke', 'stroke-width')).toEqual(['#00F', '2']);
    expect(attrs(textOf(svg, 'one'), 'font-size', 'y')).toEqual(['9', '93']);
    expect(attr(textOf(svg, 'two'), 'font-size')).toBe('18');
  });

  it('p_link_line_kinds: a dashed, dotted, bold or sized link does not take the style thickness or dash', () => {
    const css = style('arrow {', ' LineThickness 3', ' LineStyle 2-5', '}');
    const svg = render(
      uml(...css, ...CLASSES, 'class D', 'class E', 'A --> B', 'A ..> C', 'A -[bold]-> D', 'A -[thickness=5]-> E'),
    );
    const strokes = ['A-to-B', 'A-to-C', 'A-to-D', 'A-to-E'].map((id) =>
      drawn(line(svg, id), 'stroke-width', 'stroke-dasharray'),
    );
    expect(strokes).toEqual([
      ['3', '2,5'],
      ['1', '7,7'],
      ['2', undefined],
      ['5', undefined],
    ]);
  });

  it('p_link_head_color: the head takes HeadColor, unless the link has its own colour', () => {
    const css = style('arrow {', ' LineColor blue', ' HeadColor red', '}');
    const svg = render(uml(...css, ...CLASSES, 'A *-- B', 'A -[#green]-> C'));
    const [diamond, arrow] = tags(svg, 'polygon');
    expect(diamond).toContain('fill="#F00" style="stroke:#F00;');
    expect(arrow).toContain('fill="#008000" style="stroke:#008000;');
    expect(drawn(line(svg, 'A-backto-B'), 'stroke')).toEqual(['#00F']);
  });

  it('p_link_head_none: a transparent head leaves only the line of an arrow', () => {
    const css = style('arrow {', ' LineColor blue', ' HeadColor transparent', '}');
    const svg = render(uml(...css, ...CLASSES, 'A --> B', 'A --|> C'));
    expect(tags(svg, 'polygon')).toEqual([]);
    expect(tags(svg, 'line').filter((t) => t.includes('style="stroke:#00F;'))).toHaveLength(1);
  });

  it('p_link_transparent: a transparent line writes no path', () => {
    const css = style('.h {', ' LineColor transparent', '}');
    const svg = render(uml(...css, ...CLASSES, 'A --> B <<h>>', 'A --> C'));
    expect(line(svg, 'A-to-B')).toBeUndefined();
    expect(drawn(line(svg, 'A-to-C'), 'stroke')).toEqual(['#181818']);
  });

  it('p_link_grouped: a grouped link keeps its own colour', () => {
    const css = style('arrow {', ' LineColor red', ' LineThickness 2', '}');
    const lines = ['skinparam groupInheritance 2', ...css, 'class P', ...CLASSES, 'P <|-- A', 'P <|-[#blue]- B'];
    const svg = render(uml(...lines));
    const strokes = tags(svg, 'path').filter((t) => attr(t, 'id') !== undefined);
    expect(strokes.map((t) => drawn(t, 'stroke', 'stroke-width'))).toEqual([
      ['#F00', '2'],
      ['#00F', '2'],
    ]);
  });
});

describe('the labels', () => {
  it('p_link_two_tags: a link carries every label written on it', () => {
    const css = style(
      '.s1 {',
      ' LineColor red',
      ' FontSize 20',
      '}',
      '.s2 {',
      ' LineColor blue',
      ' LineThickness 3',
      '}',
    );
    const svg = render(uml(...css, ...CLASSES, 'A --> B <<s1>> <<s2>> : x'));
    expect(drawn(line(svg, 'A-to-B'), 'stroke', 'stroke-width')).toEqual(['#00F', '3']);
    expect(attr(textOf(svg, 'x'), 'font-size')).toBe('20');
    const [link] = parseClassLines(...CLASSES, 'A --> B <<s1>> <<s2>>').relationships;
    expect(link!.link!.getStereotype()!.getMultipleLabels()).toEqual(['s1', 's2']);
  });

  it('p_link_cardinality: quantifiers read arrow.cardinality, with the link label', () => {
    const css = style('arrow {', ' FontColor green', ' cardinality {', ' FontSize 18', ' FontStyle italic', ' }', '}');
    const svg = render(uml(...css, 'A "1" --> "many" B : lab'));
    expect(attrs(textOf(svg, 'many'), 'font-size', 'font-style', 'fill')).toEqual(['18', 'italic', '#008000']);
    expect(attrs(textOf(svg, 'lab'), 'font-size', 'font-style', 'fill')).toEqual(['13', undefined, '#008000']);
  });

  it('p_link_max_width: a single-line label wraps at the arrow MaximumWidth', () => {
    const css = style('arrow {', ' MaximumWidth 60', '}');
    const svg = render(uml(...css, ...CLASSES, 'A --> B : a rather long label that wraps'));
    const rows = ['a', 'rather', 'long', 'label', 'that', 'wraps'].map((word) => attr(textOf(svg, word), 'y'));
    expect(rows).toEqual(['96.111', '96.111', '109.111', '109.111', '122.111', '122.111']);
  });

  it('p_link_constraint: a constraint text reads the skinparam font and no style', () => {
    const skin = ['skinparam arrowFontSize 20', 'skinparam arrowFontColor red'];
    const css = style('arrow {', ' FontStyle bold', '}');
    const svg = render(uml(...skin, ...css, ...CLASSES, 'A -- B', 'A -- C', 'constraint on links : xor'));
    expect(attrs(textOf(svg, 'xor'), 'font-size', 'fill', 'font-weight')).toEqual(['20', '#F00', undefined]);
  });

  it('a constraint text in a colour that does not exist is white (`HColorSet.java:58-63`)', () => {
    const lines = [...CLASSES, 'A -- B', 'A -- C', 'constraint on links : xor'];
    expect(attr(textOf(render(uml('skinparam arrowFontColor nosuchcolor', ...lines)), 'xor'), 'fill')).toBe('#FFF');
  });

  it('a wrapped label keeps the underline of its markup, on one row or several', () => {
    const doc = (width: number, label: string): string =>
      render(uml(`skinparam maxMessageSize ${width}`, ...CLASSES, `A --> B : <u>${label}</u>`));
    expect(attr(textOf(doc(200, 'text'), 'text'), 'text-decoration')).toBe('underline');
    const wrapped = doc(60, 'some longer text here');
    const words = ['some', 'longer', 'text', 'here'].map((word) => textOf(wrapped, word));
    expect(words.map((word) => attrs(word, 'text-decoration', 'y'))).toEqual([
      ['underline', '96.111'],
      ['underline', '109.111'],
      ['underline', '122.111'],
      ['underline', '122.111'],
    ]);
  });

  it('a negative MaximumWidth leaves the wrap to maxMessageSize (`SvekEdge.java:291-293`)', () => {
    const doc = (...lines: string[]): string =>
      render(uml(...lines, 'skinparam maxMessageSize 60', ...CLASSES, 'A --> B : a rather long label that wraps'));
    const rows = (svg: string): (string | undefined)[] =>
      ['rather', 'long', 'wraps'].map((word) => attr(textOf(svg, word), 'y'));
    expect(rows(doc(...style('arrow { MaximumWidth -5 }')))).toEqual(rows(doc()));
    expect(new Set(rows(doc())).size).toBe(3);
  });

  it('a label the document tags as `constructor` is no lookup into Object.prototype', () => {
    const css = style('.red { LineColor red }');
    const svg = render(
      uml(...css, ...CLASSES, 'A --> B <<constructor>> <<red>>'),
      partialTheme({ colors: { elements: {} } }),
    );
    expect(drawn(line(svg, 'A-to-B'), 'stroke')).toEqual(['#F00']);
  });
});

describe('the qualifier', () => {
  it('p_kal_order: it reads the last style, whatever the link line had', () => {
    const css = style('class {', ' qualified {', ' BackGroundColor yellow', ' }', '}');
    const svg = render(uml('class A', 'A [one] --> B', ...css, 'A [two] --> C'));
    const fills = tags(svg, 'rect').map((t) => attr(t, 'fill'));
    expect(fills.filter((f) => f === '#FF0')).toHaveLength(2);
  });
});

describe('a caller theme', () => {
  const colors = { arrow: '#123456' };

  it('colours a link the document leaves alone, and not one it styles', () => {
    const css = style('.t {', ' LineColor red', '}');
    const svg = render(uml(...css, ...CLASSES, 'A --> B', 'A --> C <<t>>'), partialTheme({ colors }));
    expect(drawn(line(svg, 'A-to-B'), 'stroke')).toEqual(['#123456']);
    expect(drawn(line(svg, 'A-to-C'), 'stroke')).toEqual(['#F00']);
  });

  it('gives a constraint text its arrow font, in the document`s colour (`LinkConstraint.java:98-99`)', () => {
    const lines = ['skinparam arrowFontColor red', ...CLASSES, 'A -- B', 'A -- C', 'constraint on links : xor'];
    const graph = { arrowFontSize: 17, arrowFontFamily: 'Courier' };
    const xor = textOf(render(uml(...lines), partialTheme({ colors: { graph } })), 'xor');
    expect(attrs(xor, 'font-size', 'font-family', 'fill')).toEqual(['17', 'Courier', '#F00']);
  });
});
