/**
 * GuideLine: what a "magic arrow" glyph points along.
 *
 * `getArrowDirection()` has no port: its one reader, `TextBlockArrow`, has none either.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GuideLine.java:40-46
 */
export interface GuideLine {
  /** The line's direction; read when the glyph is drawn, after the line is solved. */
  getArrowDirectionInRadian(): number;
}
