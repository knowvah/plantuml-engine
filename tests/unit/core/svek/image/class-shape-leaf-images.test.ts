/**
 * The three shape leaves of a class diagram, built by core's dispatch (#303): the interface lollipop, the diamond of an
 * association and the point of an association class. Every drawn fragment is the jar's, from the fixtures of the same
 * name under `tests/fixtures/class-entity-images`, moved to the origin.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:159-160,200-201,212-213
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../../../src/core/abel/Entity.js';
import { LeafType } from '../../../../../src/core/abel/LeafType.js';
import { Stereotype } from '../../../../../src/core/stereo/Stereotype.js';
import { createEntityImageBlockInternal } from '../../../../../src/core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../../../../src/core/svek/image/EntityImageActivity.js';
import { EntityImageAssociation } from '../../../../../src/core/svek/image/EntityImageAssociation.js';
import { EntityImageAssociationPoint } from '../../../../../src/core/svek/image/EntityImageAssociationPoint.js';
import { EntityImageLollipopInterface } from '../../../../../src/core/svek/image/EntityImageLollipopInterface.js';
import { ShapeType } from '../../../../../src/core/svek/ShapeType.js';
import { Url } from '../../../../../src/core/url/Url.js';
import { parseClassLines } from '../../../../helpers/class-parse.js';
import { ALL_PORTIONS, drawnAt, testStringBounder } from '../../../../helpers/legacy-leaf-images.js';
import { attrsOf, rawTagsOf } from '../../../../helpers/svg-tags.js';

const SB = testStringBounder();

/** The image core builds for the first leaf of `type` the lines declare. */
function imageOf(type: LeafType, ...lines: string[]) {
  const { diagram } = parseClassLines(...lines);
  const entity: Entity = diagram.leafs().find((leaf) => leaf.getLeafType() === type)!;
  const build = () => createEntityImageBlockInternal(entity, diagram.getSkinParam(), NO_POLYGONS, ALL_PORTIONS);
  return { entity, build, image: build(), skinParam: diagram.getSkinParam() };
}

function sizeOf(image: { calculateDimension(sb: typeof SB): { getWidth(): number; getHeight(): number } }) {
  const dim = image.calculateDimension(SB);
  return [dim.getWidth(), dim.getHeight()];
}

describe('EntityImageLollipopInterface', () => {
  it('a provided interface is a 10x10 circle in an entity group, its label centred under it', () => {
    const { image } = imageOf(LeafType.LOLLIPOP_FULL, 'class A', 'A -() B');

    expect(image).toBeInstanceOf(EntityImageLollipopInterface);
    expect(sizeOf(image)).toEqual([10, 10]);
    expect(image.getShapeType()).toBe(ShapeType.CIRCLE);
    // Jar `lollipop-basic`: the ellipse at (89.08, 100) and `B` at (84.399, 115.889), from the node at (84.08, 95).
    expect(drawnAt(84.08, 95, (ug) => image.drawU(ug))).toBe(
      '<g class="entity" data-qualified-name="Alol2" id="ent0003" data-source-line="2">' +
        '<ellipse cx="89.08" cy="100" rx="5" ry="5" fill="#F1F1F1" style="stroke:#181818;stroke-width:1.5;"/></g>' +
        '<text x="84.399" y="115.889" fill="#000" font-size="14">B</text>',
    );
  });

  it('a required interface is the half its line reported, and casts no shadow', () => {
    const { entity, skinParam } = imageOf(LeafType.LOLLIPOP_HALF, 'skinparam shadowing true', 'class A', 'A -(( C');
    const lollipop = new EntityImageLollipopInterface(entity, skinParam);

    const pathAfter = (angle: number | undefined): Record<string, string> => {
      if (angle !== undefined) lollipop.addImpact(angle);
      return attrsOf(
        rawTagsOf(
          drawnAt(0, 0, (ug) => lollipop.drawU(ug)),
          'path',
        )[0]!,
      );
    };
    // No line reported: Java's field default, an arc from the bottom to the top.
    expect(pathAfter(undefined)['d']).toBe('M5,10 A5,5 0 0 0 5 0');
    // A line arriving from above (`-PI / 2`) opens the arc upwards: `180 - angle` degrees is 270.
    expect(pathAfter(-Math.PI / 2)['d']).toBe('M0,5 A5,5 0 0 0 10 5');
    expect(pathAfter(undefined)['filter']).toBeUndefined();
  });

  it('a provided interface casts the shadow of its style under `skinparam shadowing`', () => {
    const drawn = (...lines: string[]): Record<string, string> => {
      const { image } = imageOf(LeafType.LOLLIPOP_FULL, ...lines, 'class A', 'A -() B');
      return attrsOf(
        rawTagsOf(
          drawnAt(0, 0, (ug) => image.drawU(ug)),
          'ellipse',
        )[0]!,
      );
    };
    expect(drawn()['filter']).toBeUndefined();
    expect(drawn('skinparam shadowing true')['filter']).toMatch(/^url\(#/);
  });

  it('reads the circle style with its stereotype, and wraps the draw in its url', () => {
    const lines = [
      '<style>',
      'circle { LineColor red }',
      '.t { BackGroundColor pink }',
      '</style>',
      'class A',
      'A -() B',
    ];
    const { entity, build } = imageOf(LeafType.LOLLIPOP_FULL, ...lines);
    entity.setStereotype(Stereotype.build('<<t>>'));
    entity.addUrl(new Url('http://example.com', 'tip', null));

    const drawn = drawnAt(0, 0, (ug) => build().drawU(ug));
    const ellipse = attrsOf(rawTagsOf(drawn, 'ellipse')[0]!);
    expect([ellipse['fill'], ellipse['stroke'], ellipse['stroke-width']]).toEqual(['#FFC0CB', '#F00', '1.5']);
    // `SvgGraphics` wraps each element drawn between `startUrl` and `closeUrl`: the circle and the label.
    expect(rawTagsOf(drawn, 'a').map((tag) => attrsOf(tag)['href'])).toEqual([
      'http://example.com',
      'http://example.com',
    ]);
  });
});

describe('EntityImageAssociation', () => {
  it('is a bare 24x24 diamond in no group, with the fill, border, stroke and shadow of the diamond style', () => {
    const style = [
      '<style>',
      'diamond { BackGroundColor pink; LineColor red; LineThickness 3; Shadowing 4 }',
      '</style>',
    ];
    const { image } = imageOf(LeafType.ASSOCIATION, ...style, 'class A', '<> D', 'A -- D');

    expect(image).toBeInstanceOf(EntityImageAssociation);
    expect(sizeOf(image)).toEqual([24, 24]);
    expect(image.getShapeType()).toBe(ShapeType.DIAMOND);
    // Jar `assoc-diamond-styled`: the polygon from the node at (91.68, 115).
    const drawn = drawnAt(91.68, 115, (ug) => image.drawU(ug));
    expect(drawn.replace(/url\(#[^)]*\)/, 'url(#f)')).toBe(
      '<polygon points="103.68,115,115.68,127,103.68,139,91.68,127,103.68,115" fill="#FFC0CB" ' +
        'style="stroke:#F00;stroke-width:3;stroke-linejoin:miter;stroke-miterlimit:10;" filter="url(#f)"/>',
    );
  });
});

describe('EntityImageAssociationPoint', () => {
  it('is a bare 4x4 ellipse filled with the arrow style line colour', () => {
    const { image } = imageOf(LeafType.POINT_FOR_ASSOCIATION, 'class A', 'class B', 'class C', '(A, B) .. C');

    expect(image).toBeInstanceOf(EntityImageAssociationPoint);
    expect(sizeOf(image)).toEqual([4, 4]);
    expect(image.getShapeType()).toBe(ShapeType.CIRCLE);
    // Jar `assoc-point`: the ellipse at (27.68, 141), from the node at (25.68, 139).
    expect(drawnAt(25.68, 139, (ug) => image.drawU(ug))).toBe(
      '<ellipse cx="27.68" cy="141" rx="2" ry="2" fill="#181818" style="stroke:#181818;stroke-width:1;"/>',
    );
  });

  it('reads the arrow style with its stereotype', () => {
    const lines = ['<style>', 'arrow { LineColor red }', '.t { LineColor blue }', '</style>'];
    const { entity, build } = imageOf(LeafType.POINT_FOR_ASSOCIATION, ...lines, 'class A', 'class B', '(A, B) .. C');
    const fillOf = (): string | undefined =>
      attrsOf(
        rawTagsOf(
          drawnAt(0, 0, (ug) => build().drawU(ug)),
          'ellipse',
        )[0]!,
      )['fill'];

    expect(fillOf()).toBe('#F00');
    entity.setStereotype(Stereotype.build('<<t>>'));
    expect(fillOf()).toBe('#00F');
  });
});
