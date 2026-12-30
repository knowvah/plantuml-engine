/**
 * driver-centered-character-svg.ts — the `UCenteredCharacter` → SVG `<path>`
 * driver: one glyph outline, filled with the current foreground colour.
 *
 * Upstream: klimt/drawing/svg/DriverCenteredCharacterSvg.java.
 * Ported: `draw` (the non-deterministic branch, java:78-86).
 *
 * NOT ported (reported):
 *  - the `fileFormat == FileFormat.SVG_DETERMINISTIC` `<text>` shortcut
 *    (java:67-76) and the constructor's `fileFormat` (java:56-60): this port
 *    has no `FileFormat` (`UGraphicSvg.build` drops it, see `u-graphic-svg.ts`),
 *    and the oracle renders never select that format
 *    (`-DPLANTUML_DETERMINISTIC_TEXT=true` swaps only the `StringBounder`,
 *    `core/spot-glyph-data.ts`'s header);
 *  - `DriverCenteredCharacterSvgDeterministic` (the TeaVM branch,
 *    UGraphicSvg.java:131-132): this port is not a TeaVM transpile target.
 *
 * Library-forced: upstream computes the outline from the system font
 * (`UnusedSpace.getUnusedSpace(font, c)`, `font.createTextLayout(c)
 * .getOutline(null).getPathIterator(null)`, java:79-86, :100-110) — AWT, absent here.
 * The outline is read from `core/spot-glyph-data.ts#spotFaceGlyphOutline` (or, for `BoxedCharacter`'s font,
 * `core/descdiagram/boxed-glyph-data.ts#boxedGlyphOutline`), the
 * table of outlines scraped from jar renders and already translated to the
 * glyph's centre (`x - centerX - 0.5`, java:81-82, is what places it), each coordinate unrounded, then
 * replayed through the `SvgGraphics` path builder exactly as
 * `SvgGraphics#drawPathIterator` (SvgGraphics.java:1004-1028) does: `newpath`,
 * one `moveto`/`lineto`/`quadto`/`closepath` per segment, `fill`. A
 * (size, letter) with no capture draws nothing — a made-up outline would not
 * be the jar's (the same rule `spotGlyphPath` documents).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/svg/DriverCenteredCharacterSvg.java:54-87
 */

import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import { BOLD_CSS_WEIGHT } from '../../font/FontConfigurationBridge.js';
import { noGradient } from '../../../paint.js';
import { toSvgPaint, type ColorMapper } from '../../color/ColorMapper.js';
import type { UCenteredCharacter } from '../../shape/UCenteredCharacter.js';
import { spotFaceGlyphOutline } from '../../../spot-glyph-data.js';
import { boxedGlyphOutline, isBoxedCharacterFont } from '../../../descdiagram/boxed-glyph-data.js';
import type { SvgGraphics } from './svg-graphics.js';

/** `java.awt.geom.PathIterator.WIND_NON_ZERO`, the rule `TextLayout#getOutline` reports. */
const WIND_NON_ZERO = 1;

/** One `d`-string command: letter, then its coordinate numbers. */
const SEGMENT_RE = new RegExp('([MLQZ])([^MLQZ]*)', 'g');

/** The commands of a glyph outline string, each with its numbers. Shared with the xdot backend. */
export function outlineCommands(d: string): { readonly code: string; readonly n: readonly number[] }[] {
  return [...d.matchAll(SEGMENT_RE)].map(([, code, args]) => ({
    code: code!,
    n: (args ?? '')
      .split(/[\s,]+/)
      .filter((t) => t !== '')
      .map(Number),
  }));
}

/**
 * The outline `DriverCenteredCharacterSvg#draw` fills for a character centred on `x, y`, undefined when no
 * outline was captured for it (`DriverCenteredCharacterSvg.java:62-87`). Shared with the xdot backend.
 */
export function centeredCharacterOutline(
  characterCircled: UCenteredCharacter,
  x: number,
  y: number,
): string | undefined {
  const font = characterCircled.getFont();
  const face = font.getFontFace();
  // `BoxedCharacter`'s `UFontFactory.byDefault(8)` (sansSerif plain 12) has its own captures (decisions D4).
  return isBoxedCharacterFont(font)
    ? boxedGlyphOutline(characterCircled.getChar(), x, y)
    : spotFaceGlyphOutline(
        characterCircled.getChar(),
        {
          size: font.getSize(),
          face: {
            family: font.getFontStack().getFullDefinition(),
            bold: face.cssWeight >= BOLD_CSS_WEIGHT,
            italic: face.italic,
          },
        },
        x,
        y,
      );
}

/** Replays an outline string through `svg`'s path builder — the
 *  `PathIterator` loop of `SvgGraphics#drawPathIterator` (SvgGraphics.java:1006-1024). */
function replayOutline(svg: SvgGraphics, d: string): void {
  svg.newpath();
  for (const { code, n } of outlineCommands(d)) {
    if (code === 'M') svg.moveto(n[0]!, n[1]!);
    else if (code === 'L') svg.lineto(n[0]!, n[1]!);
    else if (code === 'Q') svg.quadto(n[0]!, n[1]!, n[2]!, n[3]!);
    else svg.closepath();
  }
  svg.fill(WIND_NON_ZERO);
}

/** Upstream: `DriverCenteredCharacterSvg`. */
export class DriverCenteredCharacterSvg implements UDriver<UCenteredCharacter> {
  constructor(private readonly svg: SvgGraphics) {}

  /** @see DriverCenteredCharacterSvg.java:62-87 */
  draw(characterCircled: UCenteredCharacter, param: UParam, mapper: ColorMapper): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    // `textColor.toSvg(mapper)` (java:65, :84); for a gradient that is its first stop
    // (`HColorGradient#toColor` = `color1.toColor(mapper)`, HColorGradient.java:103-104).
    const textColor = noGradient(toSvgPaint(param.getColor(), mapper));
    this.svg.setFillColor(textColor); // java:84
    const outline = centeredCharacterOutline(characterCircled, x, y);
    if (outline !== undefined) replayOutline(this.svg, outline); // java:86
  }
}
