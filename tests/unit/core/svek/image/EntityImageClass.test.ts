/**
 * `EntityImageClass` and its `EntityImageClassHeader`, built by core's dispatch for a class diagram's class-like leaf
 * (#303). Every drawn fragment and size is the jar's, from the `class-*` fixtures under
 * `tests/fixtures/class-entity-images`, which score 0 against it.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClass.java:83-269
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClassHeader.java:77-279
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:107-116
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../../../src/core/abel/Entity.js';
import { StyleQueries } from '../../../../../src/core/style/StyleQueries.js';
import { createEntityImageBlockInternal } from '../../../../../src/core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../../../../src/core/svek/image/EntityImageActivity.js';
import { EntityImageClass } from '../../../../../src/core/svek/image/EntityImageClass.js';
import { EntityImageClassHeader } from '../../../../../src/core/svek/image/EntityImageClassHeader.js';
import { ShapeType } from '../../../../../src/core/svek/ShapeType.js';
import { parseClassLines } from '../../../../helpers/class-parse.js';
import { ALL_PORTIONS, drawnAt, newSvgGraphic, testStringBounder } from '../../../../helpers/legacy-leaf-images.js';
import { tagsOf } from '../../../../helpers/svg-tags.js';

const SB = testStringBounder();
const BORDER = 'stroke:#181818;stroke-width:0.5;';

/** The image core builds for the class-like leaf named `name`. */
function classOf(name: string, ...lines: string[]): { entity: Entity; image: EntityImageClass } {
  const { diagram } = parseClassLines(...lines);
  const entity = diagram.leafs().find((leaf) => leaf.getName() === name)!;
  // The diagram says what portions show, as `hide` and `show` left it (CucaDiagram.java:585-596).
  const context = { ...ALL_PORTIONS, portionShower: diagram };
  const image = createEntityImageBlockInternal(entity, diagram.getSkinParam(), NO_POLYGONS, context);
  return { entity, image: image as unknown as EntityImageClass };
}

function sizeOf(image: EntityImageClass): number[] {
  const dim = image.calculateDimension(SB);
  return [Number(dim.getWidth().toFixed(3)), dim.getHeight()];
}

const drawn = (image: EntityImageClass): string => drawnAt(7, 7, (ug) => image.drawU(ug));

/** `drawn` with the spot letter's outline, which `spot-glyph-data.test.ts` covers, cut to a marker. */
const drawnWithoutOutline = (image: EntityImageClass): string => drawn(image).replace(/<path d="[^"]*"/g, '<path');

describe('EntityImageClass', () => {
  it('draws the spot, the name and two empty compartments for a bare class (class-lone)', () => {
    const { image } = classOf('A', 'class A');

    expect(image).toBeInstanceOf(EntityImageClass);
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE);
    expect(image.getStyleQuery()).toBe(StyleQueries.CLASSDIAG_CLASS);
    expect(sizeOf(image)).toEqual([41.363, 48]);
    expect(drawnWithoutOutline(image)).toBe(
      '<!--class A--><g class="entity" data-qualified-name="A" id="ent0001" data-source-line="1">' +
        `<rect x="7" y="7" width="41.363" height="48" fill="#F1F1F1" style="${BORDER}" rx="2.5" ry="2.5"/>` +
        '<ellipse cx="22" cy="23" rx="11" ry="11" fill="#ADD1B2" style="stroke:#181818;stroke-width:1;"/>' +
        '<path fill="#000"/>' +
        '<text x="36" y="26.889" fill="#000" font-size="14">A</text>' +
        `<line x1="8" y1="39" x2="47.363" y2="39" style="${BORDER}"/>` +
        `<line x1="8" y1="47" x2="47.363" y2="47" style="${BORDER}"/></g>`,
    );
  });

  it('puts a field and a method each under its own line, with their visibility icons (class-visibility)', () => {
    const { image } = classOf('A', 'class A {', ' +x : int', ' -m()', '}');
    const svg = drawn(image);

    expect(sizeOf(image)).toEqual([59.338, 76]);
    expect(tagsOf(svg, 'line').map((line) => line.y1)).toEqual(['39', '61']);
    expect([...svg.matchAll(/data-visibility-modifier="(\w+)"/g)].map((m) => m[1])).toEqual([
      'PUBLIC_FIELD',
      'PRIVATE_METHOD',
    ]);
    expect(svg).toContain('<text x="27" y="53.889" fill="#000" font-size="14" textLength="33.338">x : int</text>');
  });

  it('is the name alone when every member is hidden (class-hide-show)', () => {
    const { image } = classOf('A', 'class A {', ' x', ' m()', '}', 'hide A members');

    expect(sizeOf(image)).toEqual([41.363, 32]);
    expect(tagsOf(drawn(image), 'line')).toEqual([]);
  });

  it('is as wide as `minClassWidth`, the header centred in it (class-min-width)', () => {
    const { image } = classOf('A', 'skinparam minClassWidth 120', 'class A');
    const svg = drawn(image);

    expect(sizeOf(image)).toEqual([120, 48]);
    expect(tagsOf(svg, 'ellipse')[0]!.cx).toBe('58.069');
    expect(tagsOf(svg, 'text')[0]!.x).toBe('78.569');
  });

  it('takes its corners and its line from the skin (class-skin)', () => {
    const { image } = classOf('A', 'skinparam roundCorner 12', 'skinparam classBorderThickness 2', 'class A');
    const svg = drawn(image);

    expect(tagsOf(svg, 'rect')[0]!).toMatchObject({ rx: '6', ry: '6', stroke: '#181818', 'stroke-width': '2' });
    expect(tagsOf(svg, 'line').map((line) => line['stroke-width'])).toEqual(['2', '2']);
  });

  it('paints a header of its own colour over the body, then the outline again (class-header-colours)', () => {
    const { image } = classOf('A', 'class A #back:palegreen;header:gold;line:blue {', ' x', '}');
    const rects = tagsOf(drawn(image), 'rect');

    // The body, the rounded header, the header's square foot, the outline (EntityImageClass.java:186-243).
    expect(rects.map((rect) => [rect.fill, rect.height, rect.stroke])).toEqual([
      ['#98FB98', '62', '#00F'],
      ['#FFD700', '32', '#FFD700'],
      ['#FFD700', '2.5', '#FFD700'],
      ['none', '62', '#00F'],
    ]);
  });

  it('wraps what it draws in the link of the class (class-url)', () => {
    const { image } = classOf('A', 'class A [[http://example.com/a]]');
    const svg = drawn(image);

    expect(svg).toMatch(/^<!--class A--><g class="entity"[^>]*><a target="_top" href="http:\/\/example\.com\/a"/);
    expect(svg.endsWith('</a></g>')).toBe(true);
  });

  it('is an HTML table shape with a port for a member a link names (EntityImageClass.java:245-258)', () => {
    const { entity, image } = classOf('A', 'class A {', ' +x', ' +y', '}', 'class B', 'A::y --> B');
    const ports = image.getPorts(SB).getAllPortGeometry();

    expect([...entity.getPortShortNames()]).toEqual(['y']);
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE_HTML_FOR_PORTS);
    expect(ports).toHaveLength(1);
    // The header's 32, the compartment's margin of 4 and the first row's 16.297 (class-tip's `P::other` row).
    expect(ports[0]!.getPosition()).toBeGreaterThan(32);
  });

  it('has no port when its members are hidden', () => {
    const { image } = classOf('A', 'class A {', ' +x', '}', 'hide A members');

    expect(image.getPorts(SB).getAllPortGeometry()).toEqual([]);
  });
});

describe('EntityImageClassHeader', () => {
  it('draws the generic in a dashed box over the top right corner (class-generic)', () => {
    const { image } = classOf('A', 'class A<T>');
    const svg = drawn(image);
    const box = tagsOf(svg, 'rect')[1]!;

    expect(sizeOf(image)).toEqual([52.713, 48]);
    // 4 past the right edge and 4 over the top (HeaderLayout.java:112-115).
    expect(box).toMatchObject({ x: '53.363', y: '4', width: '9.35', height: '14', fill: '#FFF' });
    expect([box.stroke, box['stroke-width'], box['stroke-dasharray']]).toEqual(['#181818', '1', '2,2']);
    expect(svg).toContain('<text x="54.363" y="14.333" fill="#000" font-size="12" font-style="italic">T</text>');
  });

  it('writes the generic in the name under `genericDisplay old` (class-generic-old)', () => {
    const { image } = classOf('A', 'skinparam genericDisplay old', 'class A<T>');
    const svg = drawn(image);

    expect(sizeOf(image)).toEqual([66.388, 48]);
    expect(tagsOf(svg, 'rect')).toHaveLength(1);
    expect(svg).toContain('<text x="36" y="26.889" fill="#000" font-size="14" textLength="34.388">A&lt;T></text>');
  });

  it('stands the stereotype over the name (class-stereo-multi)', () => {
    const { image } = classOf('A', 'class A <<s>>');
    const svg = drawn(image);

    expect(sizeOf(image)).toEqual([47.35, 52]);
    expect(tagsOf(svg, 'text').map((text) => [text.x, text.y])).toEqual([
      ['34', '21.333'],
      ['38.994', '34.889'],
    ]);
    expect(svg).toContain('font-style="italic">«s»</text>');
  });

  it('takes the spot letter and colour the stereotype names (class-spot)', () => {
    const { image } = classOf('A', 'class A << (E,#FF7700) s >>');
    const svg = drawn(image);

    expect(tagsOf(svg, 'ellipse')[0]!.fill).toBe('#F70');
    // `E`'s outline, not `C`'s: it starts on the letter's lower right corner.
    expect(tagsOf(svg, 'path')[0]!.d).toMatch(/^M25\.614,/);
  });

  it('draws no spot under `hide circle`, and the name takes its place (class-spot)', () => {
    const { image } = classOf('A', 'class A', 'hide A circle');
    const svg = drawn(image);

    expect(sizeOf(image)).toEqual([15.363, 40]);
    expect(tagsOf(svg, 'ellipse')).toEqual([]);
    expect(svg).toContain('<text x="10" y="22.889" fill="#000" font-size="14">A</text>');
  });

  it.each([
    ['abstract class A', 'A', '#A9DCDF', true],
    ['interface I', 'I', '#B4A7E5', true],
    ['enum E', 'E', '#EB937F', false],
    ['annotation N', 'N', '#E3664A', false],
    ['class C', 'C', '#ADD1B2', false],
  ])('%s has its own spot colour and name slant (class-kinds)', (line, name, fill, italic) => {
    const svg = drawn(classOf(name, line).image);

    expect(tagsOf(svg, 'ellipse')[0]!.fill).toBe(fill);
    expect(tagsOf(svg, 'text')[0]!['font-style']).toBe(italic ? 'italic' : undefined);
  });

  it('draws the visibility of the class before its name (EntityImageClassHeader.java:109-121)', () => {
    const { image } = classOf('A', '+class A');
    const svg = drawn(image);

    expect(sizeOf(image)).toEqual([52.363, 48]);
    expect(svg).toContain(
      '<g data-visibility-modifier="PUBLIC_METHOD">' +
        '<ellipse cx="41" cy="24.5" rx="3" ry="3" fill="#84BE84" style="stroke:#038048;stroke-width:1;"/></g>' +
        '<text x="47" y="26.889" fill="#000" font-size="14">A</text>',
    );
  });

  it('answers its own style query and shape, and draws only in a width (EntityImageClassHeader.java:77-80, 269-279)', () => {
    const { diagram } = parseClassLines('class A');
    const header = new EntityImageClassHeader(diagram.leafs()[0]!, diagram.getSkinParam(), diagram);

    expect(header.getStyleQuery()).toBe(StyleQueries.CLASSDIAG_CLASS_HEADER);
    expect(header.getShapeType()).toBe(ShapeType.RECTANGLE);
    expect(header.calculateDimension(SB).getHeight()).toBe(32);
    expect(() => header.drawU(newSvgGraphic())).toThrow('UnsupportedOperationException');
  });
});
