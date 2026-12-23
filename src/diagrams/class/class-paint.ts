/** Paint, corner and font values several class modules share. */
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import type { FontSpec } from '../../core/measurer.js';
import { parseColor, type Paint } from '../../core/paint.js';

/** `root { FontColor black; LineColor black }` where no tier says otherwise (`plantuml.skin:9`, `FontParam.java:52-79`). */
export const BLACK = '#000000';

/** `UStroke.simple()` (`klimt/UStroke.java:71-73`): the thickness of a shape no stroke is applied to. */
export const SIMPLE_STROKE_WIDTH = 1;

/** `classDiagram,componentDiagram,objectDiagram { element { RoundCorner 5 } }` (`plantuml.skin:204-210`). */
export const SKIN_ROUND_CORNER = 5;

/** A raw colour or gradient as a drawable `Paint`. */
export function resolvedPaint(spec: string | Paint): Paint {
  const parsed = typeof spec === 'string' ? parseColor(spec) : spec;
  return typeof parsed === 'string' ? resolveColorToSvgHex(parsed) : parsed;
}

/** A text's font attributes: the face it was measured with. */
export function fontAttrs(font: FontSpec): {
  fontSize: number;
  fontFamily: string;
  fontWeight?: '700';
  fontStyle?: 'italic';
} {
  return {
    fontSize: font.size,
    fontFamily: font.family,
    ...(font.weight === 'bold' ? { fontWeight: '700' as const } : {}),
    ...(font.style === 'italic' ? { fontStyle: 'italic' as const } : {}),
  };
}
