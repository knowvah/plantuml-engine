/**
 * A zone of a `RoundedContainer` as an SVG path, for a composite's own box (`renderer-composite-box.ts`).
 */
import { type Paint } from '../../core/paint.js';
import { path } from '../../core/svg.js';

/**
 * `RoundedNorth#drawU` / `RoundedSouth#drawU`: `ug.apply(UStroke.simple()).apply(backColor).apply(backColor.bg())`
 * (`RoundedNorth.java:84`). A solid strokes nothing (`DriverPathSvg.java:65-69`, equal colours); a gradient strokes itself.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedNorth.java:84
 */
export function roundedZone(d: string, back: Paint): string {
  return typeof back === 'string' ? path(d, { fill: back }) : path(d, { fill: back, stroke: back, strokeWidth: 1 });
}
