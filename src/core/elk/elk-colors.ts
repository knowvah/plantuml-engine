/**
 * `Colors` as the ELK path reads it (`MyElkEdge.java:161-167`, `MyElkCluster.java:114`): the colour the drawing
 * paints with, and `null` where `Colors` answers none.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/Colors.java
 */
import type { Colors } from '../abel/Colors.js';
import type { ColorType } from '../abel/ColorType.js';
import type { UStroke } from '../klimt/UStroke.js';
import type { Paint } from '../paint.js';
import { lightPaintOf } from '../svek/svek-edge-input.js';
import type { ElkColors } from './ElkDiagramAdapter.js';

export function elkColorsOf(colors: Colors): ElkColors {
  return {
    getColor(key1: ColorType, key2?: ColorType): Paint | null {
      const color = colors.getColor(key1, key2);
      return color === undefined ? null : lightPaintOf(color);
    },
    getSpecificLineStroke(): UStroke | null {
      return colors.getSpecificLineStroke() ?? null;
    },
  };
}
