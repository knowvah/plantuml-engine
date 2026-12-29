/**
 * `EntityImageNote#drawOpale`: the notch's two ends are pulled by the borders they touch (#304).
 *
 * `force1 = getMagneticBorder().getForceAt(stringBounder, path.getStartPoint())` and
 * `force2 = other.getMagneticBorder().getForceAt(stringBounder, path.getEndPoint())` are read off the path as the
 * layout left it; `pp1` and `pp2` are those forces applied to the ends of the path moved into the note's frame and
 * turned to start at the note.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageNote.java:237-262
 */
import { describe, expect, it } from 'vitest';

import { MagneticBorderNone } from '../../../../../src/core/klimt/geom/MagneticBorderNone.js';
import type { MagneticBorder } from '../../../../../src/core/klimt/geom/MagneticBorder.js';
import { UTranslate } from '../../../../../src/core/klimt/UTranslate.js';
import { createEntityImageBlockInternal } from '../../../../../src/core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../../../../src/core/svek/image/EntityImageActivity.js';
import type { EntityImageNote } from '../../../../../src/core/svek/image/EntityImageNote.js';
import { buildDotPathFromSplinePoints } from '../../../../../src/core/svek/svek-edge-geometry.js';
import { ALL_PORTIONS, drawnAt, parseLegacy } from '../../../../helpers/legacy-leaf-images.js';

/** The note's corner in its pass; the link runs from below the note down to the other node. */
const NODE_MIN = { x: 100, y: 50 };
const SPLINE = [
  { x: 120, y: 73 },
  { x: 120, y: 90 },
  { x: 120, y: 110 },
  { x: 120, y: 130 },
];

function noteImage(): EntityImageNote {
  const diagram = parseLegacy('@startuml\n(*) --> A\nnote right: n\n@enduml');
  const note = diagram.leafs().find((e) => e.getLeafType() === 'NOTE')!;
  return createEntityImageBlockInternal(note, diagram.getSkinParam(), NO_POLYGONS, ALL_PORTIONS) as EntityImageNote;
}

/** The `d` of the outline the note draws with its link folded in, under the other node's `border`. */
function outlineUnder(border: MagneticBorder, points = SPLINE): string {
  const image = noteImage();
  image.setOpaleLine({
    isOpale: () => true,
    getDotPath: () => buildDotPathFromSplinePoints(points),
    nodeMin: NODE_MIN,
    other: { getMagneticBorder: () => border },
  });
  return /<path d="([^"]*)"/.exec(drawnAt(0, 0, (ug) => image.drawU(ug)))![1]!;
}

describe('EntityImageNote#drawOpale', () => {
  it('ends the notch on the link`s far end, in the note`s frame, when no border pulls it', () => {
    // (120, 130) less the note's corner (100, 50).
    expect(outlineUnder(new MagneticBorderNone())).toContain('L20,80 ');
  });

  it('moves the notch`s tip by the other node`s force', () => {
    const asked: { x: number; y: number }[] = [];
    const border: MagneticBorder = {
      getForceAt: (position) => {
        asked.push({ x: position.x, y: position.y });
        return new UTranslate(3, 16);
      },
    };
    expect(outlineUnder(border)).toContain('L23,96 ');
    // The force is asked at the path's end as the layout left it: not moved into the note's frame.
    expect(asked).toEqual([{ x: 120, y: 130 }]);
  });

  it('asks the force at the path`s end before the path is turned to start at the note', () => {
    const asked: { x: number; y: number }[] = [];
    const border: MagneticBorder = {
      getForceAt: (position) => {
        asked.push({ x: position.x, y: position.y });
        return new UTranslate(0, 0);
      },
    };
    // The same link written from the other node to the note: its end is the note's side.
    expect(outlineUnder(border, [...SPLINE].reverse())).toContain('L20,80 ');
    expect(asked).toEqual([{ x: 120, y: 73 }]);
  });
});
