/**
 * `EntityImageObject`, built by core's dispatch for a class diagram's `object` (#303). Every drawn fragment and size is
 * the jar's, from the fixtures of the same name under `tests/fixtures/class-entity-images`.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageObject.java:76-287
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:184-185
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../../../src/core/abel/Entity.js';
import { LeafType } from '../../../../../src/core/abel/LeafType.js';
import { createEntityImageBlockInternal } from '../../../../../src/core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../../../../src/core/svek/image/EntityImageActivity.js';
import { EntityImageObject } from '../../../../../src/core/svek/image/EntityImageObject.js';
import { Ports } from '../../../../../src/core/svek/Ports.js';
import { ShapeType } from '../../../../../src/core/svek/ShapeType.js';
import { parseClassLines } from '../../../../helpers/class-parse.js';
import { ALL_PORTIONS, drawnAt, testStringBounder } from '../../../../helpers/legacy-leaf-images.js';
import { attrsOf, rawTagsOf } from '../../../../helpers/svg-tags.js';

const SB = testStringBounder();

/** The image core builds for the object named `name`. */
function objectOf(name: string, ...lines: string[]): { entity: Entity; image: EntityImageObject } {
  const { diagram } = parseClassLines(...lines);
  const entity = diagram.leafs().find((leaf) => leaf.getLeafType() === LeafType.OBJECT && leaf.getName() === name)!;
  // The diagram says what portions show, as `hide` and `show` left it (CucaDiagram.java:585-596).
  const context = { ...ALL_PORTIONS, portionShower: diagram };
  const image = createEntityImageBlockInternal(entity, diagram.getSkinParam(), NO_POLYGONS, context);
  return { entity, image: image as EntityImageObject };
}

function sizeOf(image: EntityImageObject): number[] {
  const dim = image.calculateDimension(SB);
  return [Number(dim.getWidth().toFixed(3)), dim.getHeight()];
}

describe('EntityImageObject', () => {
  it('an object with no field keeps an empty compartment under a line (object-empty)', () => {
    const { image } = objectOf('A', 'object A');

    expect(image).toBeInstanceOf(EntityImageObject);
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE);
    // The name's 18 and `TextBlockEmpty(10, 16)` (EntityImageObject.java:112-114).
    expect(sizeOf(image)).toEqual([23.363, 34]);
    expect(drawnAt(7, 7, (ug) => image.drawU(ug))).toBe(
      '<g class="entity" data-qualified-name="A" id="ent0001" data-source-line="1">' +
        '<rect x="7" y="7" width="23.363" height="34" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;" rx="2.5" ry="2.5"/>' +
        '<text x="14" y="19.889" fill="#000" font-size="14">A</text>' +
        '<line x1="8" y1="25" x2="29.363" y2="25" style="stroke:#181818;stroke-width:0.5;"/></g>',
    );
  });

  it('the stereotype stands over the name and the fields under a line (object-stereo)', () => {
    const { image } = objectOf('A', 'object A <<s>> {', ' x = 1', '}');

    expect(sizeOf(image)).toEqual([42.712, 52]);
    expect(drawnAt(7, 7, (ug) => image.drawU(ug))).toBe(
      '<g class="entity" data-qualified-name="A" id="ent0001" data-source-line="1">' +
        '<rect x="7" y="7" width="42.712" height="52" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;" rx="2.5" ry="2.5"/>' +
        '<text x="18.681" y="16.333" fill="#000" font-size="12" textLength="19.35" font-style="italic">«s»</text>' +
        '<text x="23.675" y="31.889" fill="#000" font-size="14">A</text>' +
        '<line x1="8" y1="37" x2="48.712" y2="37" style="stroke:#181818;stroke-width:0.5;"/>' +
        '<text x="13" y="51.889" fill="#000" font-size="14" textLength="30.712">x = 1</text></g>',
    );
  });

  it('hidden fields leave the name alone, with no compartment and no line', () => {
    const { image } = objectOf('A', 'object A {', ' x = 1', '}', 'hide A fields');

    // `getBody` answers an empty block and `getMethodOrFieldHeight` adds nothing (EntityImageObject.java:229-235).
    expect(sizeOf(image)[1]).toBe(18);
    expect(
      rawTagsOf(
        drawnAt(0, 0, (ug) => image.drawU(ug)),
        'line',
      ),
    ).toEqual([]);
  });

  it('MinimumWidth floors the box, and a header of another colour is drawn over it', () => {
    const css = ['<style>', 'object {', ' MinimumWidth 120', ' header { BackGroundColor khaki }', '}', '</style>'];
    const { image } = objectOf('A', ...css, 'object A {', ' x = 1', '}');

    expect(sizeOf(image)[0]).toBe(120);
    const drawn = drawnAt(0, 0, (ug) => image.drawU(ug));
    // `rect2`, half rounded, is a path (EntityImageObject.java:198-202).
    expect(rawTagsOf(drawn, 'path').map((path) => attrsOf(path)['fill'])).toEqual(['#F0E68C']);
  });

  it('`skinparam style strictuml` underlines the name', () => {
    const plain = objectOf('A', 'object A').image;
    const strict = objectOf('A', 'skinparam style strictuml', 'object A').image;
    const decoration = (image: EntityImageObject): string | undefined =>
      attrsOf(
        rawTagsOf(
          drawnAt(0, 0, (ug) => image.drawU(ug)),
          'text',
        )[0]!,
      )['text-decoration'];

    expect([decoration(plain), decoration(strict)]).toEqual([undefined, 'underline']);
  });

  it('a field a link names is a port, below the title', () => {
    const { image } = objectOf('A', 'object A {', ' x = 1', ' y = 2', '}', 'object B', 'A::y --> B');

    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE_HTML_FOR_PORTS);
    // The title's 18, the body's top margin of 4 and one row of 14.
    const ports = image.getPorts(SB).getAllPortGeometry();
    expect(ports.map((port) => [port.getId(), port.getPosition(), port.getHeight(), port.getScore()])).toEqual([
      [Ports.encodePortNameToId('y'), 36, 14, 100],
    ]);
  });

  it('answers where a member is, in its own frame', () => {
    const { entity, image } = objectOf('A', 'object A {', ' x = 1', ' name = 2', '}');

    const position = image.getInnerPosition(entity.getBestMatch('name')!, SB)!;
    // The second row: its top is the title's 18, the margin's 4 and the first row's 14.
    expect([position.getMinY(), position.getHeight()]).toEqual([36, 14]);
    expect(image.getInnerPosition('nothing', SB)).toBeUndefined();
  });

  it('opens its link inside its group', () => {
    const { image } = objectOf('A', 'object A [[http://a.example]]');

    // `SvgGraphics` opens the link again inside the group (SvgGraphics.java#addTopOpenedLinkIfNeeded).
    expect(drawnAt(0, 0, (ug) => image.drawU(ug))).toMatch(
      /^<g class="entity"[^>]*><a [^>]*href="http:\/\/a\.example"/,
    );
  });
});
