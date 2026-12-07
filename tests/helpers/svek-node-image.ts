/** A `SvekNodeImage` of a fixed size for the core svek unit tests (sdc T3/T4). */
import type { SvekNodeImage } from '../../src/core/svek/SvekNode.js';
import { ShapeType } from '../../src/core/svek/ShapeType.js';
import { Margins } from '../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { XDimension2D } from '../../src/core/klimt/geom/XDimension2D.js';

export function stubImage(
  width: number,
  height: number,
  shape: ShapeType = ShapeType.RECTANGLE,
  extra: Partial<SvekNodeImage> = {},
): SvekNodeImage & { dimensionCalls: number } {
  const image = {
    dimensionCalls: 0,
    calculateDimension: () => {
      image.dimensionCalls += 1;
      return new XDimension2D(width, height);
    },
    getShapeType: () => shape,
    getShield: () => Margins.NONE,
    getOverscanX: () => 0,
    isHidden: () => false,
    drawU: () => undefined,
    ...extra,
  };
  return image;
}
