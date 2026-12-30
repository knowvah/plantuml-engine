/**
 * Text bounds in Java's precision.
 *
 * The jar measures text with `FontMetrics.getStringBounds` (`FileFormat.java:300-301`), whose result is a
 * `Rectangle2D.Float`, and reads a descent from `LineMetrics`, a `float` too. A layout then adds, subtracts and halves
 * those values as `double`s. A `float` has 24 significant bits and a `double` 53, so that arithmetic is exact, and one
 * coordinate reached by two routes is one number. Upstream relies on it: `Direction.fromVector` compares coordinates
 * with `==` and throws when a line is neither horizontal nor vertical (`utils/Direction.java:112-128`).
 *
 * A browser canvas, or a sum of advances, has more bits than a `float`, and the routes part in the last one (#456).
 */
import { DeterministicMeasurer } from './measurer-deterministic.js';
import type { FontSpec, StringMeasurer } from './measurer.js';

class FloatMeasurer implements StringMeasurer {
  constructor(private readonly measurer: StringMeasurer) {}

  measure(text: string, font: FontSpec): { width: number; height: number } {
    const { width, height } = this.measurer.measure(text, font);
    return { width: Math.fround(width), height: Math.fround(height) };
  }

  getDescent(font: FontSpec, text: string): number {
    return Math.fround(this.measurer.getDescent(font, text));
  }
}

/**
 * `measurer` with every value rounded to the nearest `float`. A {@link DeterministicMeasurer} is returned as it is: it
 * rounds as the oracle's bounder does, and `svgFileFormatOf` knows a deterministic render by its class.
 */
export function floatMeasurer(measurer: StringMeasurer): StringMeasurer {
  if (measurer instanceof DeterministicMeasurer || measurer instanceof FloatMeasurer) return measurer;
  return new FloatMeasurer(measurer);
}
