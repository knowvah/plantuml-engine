/** The line height of a creole text atom, which the note rows and the member creole share. */

/** Every creole text atom's line height floors at 10px --
 *  `AtomText#calculateDimensionSlow`'s `if (h < 10) h = 10;`. Observable
 *  whenever a class font is set below 10pt (R2c jar probes:
 *  `classAttributeFontSize 6|8|10` member rows all advance 10px;
 *  `classFontSize 6` header lines 10px; `classStereotypeFontSize 6`
 *  generic-tag lines 10px).
 *  @see ~/git/plantuml/.../klimt/creole/legacy/AtomText.java:179-181 */
const ATOM_TEXT_MIN_LINE_HEIGHT = 10;

/** One creole text line's height contribution: the font size, floored at
 *  {@link ATOM_TEXT_MIN_LINE_HEIGHT} (AtomText.java:179-181). */
export function atomTextLineHeight(fontSize: number): number {
  return Math.max(fontSize, ATOM_TEXT_MIN_LINE_HEIGHT);
}

// ---------------------------------------------------------------------------
// `hide|show [<<pattern>>] stereotype(s)` directive (G2 N24) -- lives here
// since it operates
// on the SAME `splitStereotypeLabels` output this file already owns.
// ---------------------------------------------------------------------------
