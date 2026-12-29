/**
 * csq T13: the interface lollipop, the association diamonds and the association point read their own merged styles on the
 * diagram's builder (`EntityImageLollipopInterface.java:69-98`, `EntityImageAssociation.java:66-88`,
 * `EntityImageBranch.java:60-86`, `EntityImageAssociationPoint.java:67-81`). Each expected value is the jar's, from the
 * `tests/fixtures/class-style/` oracles named in the titles.
 */
import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { LimitFinder } from '../../../src/core/klimt/drawing/LimitFinder.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { UImage } from '../../../src/core/klimt/shape/UImage.js';
import { type RenderOptions } from '../../../src/index.js';
import { render, style, uml } from '../../helpers/class-style.js';
import { attrsOf, rawTagsOf as tags, rawAttrs as attrs } from '../../helpers/svg-tags.js';

const documentSize = (svg: string): (string | undefined)[] => attrs(tags(svg, 'svg')[0], 'width', 'height');
/** The ellipses of radius `r`: 5 is a lollipop, 2 an association point, 11 a spot. */
const circles = (svg: string, r: number): string[] => tags(svg, 'ellipse').filter((tag) => tag.includes(` rx="${r}"`));

const ALL_SHAPES = ['class C', 'A -- C', '(A, C) .. D', '<> X'];

describe('shapes', () => {
  it('p_lolli_shadow: a style shadow draws the filter and widens the document', () => {
    const css = style('circle {', ' Shadowing 4', '}', 'diamond {', ' Shadowing 3', '}');
    const svg = render(uml(...css, 'class A', 'A --() L', ...ALL_SHAPES, 'diamond dd', 'A -- X', 'C -- dd'));
    expect(documentSize(svg)).toEqual(['226px', '370px']);
    const shapes = [...circles(svg, 5), ...circles(svg, 2), ...tags(svg, 'polygon')];
    expect(shapes.map((tag) => tag.includes('filter='))).toEqual([true, false, true, true]);
  });

  it('p_lolli_skin_rose: each shape reads its own signature from the skin', () => {
    const body = ['class A', 'A -() L', 'A -(( M', ...ALL_SHAPES, 'A -- X', 'diamond dd', 'C -- dd'];
    const svg = render(uml('skin rose', ...body));
    expect(documentSize(svg)).toEqual(['188px', '409px']);
    const paint = ['fill', 'stroke', 'stroke-width'];
    // Core writes a stroke as a `style`, the jar's form.
    const painted = (tag: string | undefined): (string | undefined)[] => paint.map((name) => attrsOf(tag!)[name]);
    expect(painted(circles(svg, 5)[0])).toEqual(['#FEFECE', '#A80036', '1.5']);
    // The point fills with the arrow's `LineColor`.
    expect(painted(circles(svg, 2)[0])).toEqual(['#A80036', '#A80036', '1']);
    // `<> X` is the class diagram's diamond, `diamond dd` the activity diagram's (`EntityImageBranch`).
    expect(tags(svg, 'polygon').map((tag) => paint.map((name) => attrsOf(tag)[name]))).toEqual([
      ['#FEFECE', '#A80036', '1'],
      ['#FEFECE', '#A80036', '1.5'],
    ]);
  });

  it("p_lolli_order: a style after the shape reaches it, because the builder is the diagram's last one", () => {
    const css = style('circle {', ' BackGroundColor red', '}', 'diamond {', ' BackGroundColor lime', '}');
    const svg = render(uml('class A', 'A -() L', '<> X', 'A -- X', ...css));
    expect(attrs(circles(svg, 5)[0], 'fill')).toEqual(['#F00']);
    expect(attrs(tags(svg, 'polygon')[0], 'fill')).toEqual(['#0F0']);
  });

  it('p_lolli_strict: strictuml takes the shadow off the lollipop, not off the diamond', () => {
    const css = style('circle {', ' Shadowing 4', '}', 'diamond {', ' Shadowing 4', '}');
    const svg = render(uml('skinparam style strictuml', ...css, 'class A', 'A --() L', '<> X', 'A -- X'));
    expect(circles(svg, 5)[0]).not.toContain('filter=');
    expect(tags(svg, 'polygon')[0]).toContain('filter=');
    expect(documentSize(svg)).toEqual(['100px', '151px']);
  });
});

describe('the label', () => {
  it("p_lolli_font: takes the circle's font, keeps its quotes, and leaves the stroke alone", () => {
    const font = [' FontColor green', ' FontSize 20', ' FontName Courier', ' FontStyle bold', ' LineThickness 4'];
    const svg = render(uml(...style('circle {', ...font, '}'), 'class A', 'A -() "Long label"'));
    const text = tags(svg, 'text')[1];
    expect(attrs(text, 'y', 'fill', 'font-size', 'font-weight', 'font-family', 'textLength')).toEqual([
      '51.556',
      '#008000',
      '20',
      '700',
      'Courier',
      '106.625',
    ]);
    expect(svg).toMatch(/>"Long\slabel"</);
    expect(attrsOf(circles(svg, 5)[0]!)['stroke-width']).toBe('1.5');
  });

  it("p_lolli_sprite: an image's ink is its raster's width minus two (`UImage.java:86-92`)", () => {
    const finder = LimitFinder.create(new MeasurerStringBounder(new DeterministicMeasurer()), false);
    finder.draw(UImage.build(17.23, 17.23, '', { rasterWidth: 17, rasterHeight: 17 }));
    expect([finder.getMaxX(), finder.getMaxY()]).toEqual([15, 15]);
  });
});

describe('a caller theme (#312)', () => {
  const source = uml('class A', 'A -() L');

  it('still reaches a lollipop the document does not style, and loses to one it does', () => {
    const options: RenderOptions = {
      theme: { colors: { ...defaultTheme.colors, border: '#123456' } },
    };
    expect(attrsOf(circles(render(source, options), 5)[0]!)['stroke']).toBe('#123456');
    const styled = uml(...style('circle {', ' LineColor red', '}'), 'class A', 'A -() L');
    expect(attrsOf(circles(render(styled, options), 5)[0]!)['stroke']).toBe('#F00');
  });
});
