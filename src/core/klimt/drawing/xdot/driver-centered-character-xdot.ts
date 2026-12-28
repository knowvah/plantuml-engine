/**
 * xdot driver for `UCenteredCharacter` (ADR-004, #419): the letter in the circle of a class, drawn as its
 * outline and filled. Upstream PlantUML has no xdot output: this draws what `DriverCenteredCharacterSvg` draws.
 * @see ../svg/driver-centered-character-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import { noGradient } from '../../../paint.js';
import { toSvgPaint, type ColorMapper } from '../../color/ColorMapper.js';
import type { UCenteredCharacter } from '../../shape/UCenteredCharacter.js';
import { centeredCharacterOutline, outlineCommands } from '../svg/driver-centered-character-svg.js';
import type { XdotGraphics } from './xdot-graphics.js';
import { OutlineBuilder, type Outline } from './xdot-outline.js';

/** The outlines of a glyph string: `M`, `L`, `Q` and `Z` commands, as `replayOutline` reads them. */
export function glyphOutlines(d: string): Outline[] {
  const builder = new OutlineBuilder();
  for (const { code, n } of outlineCommands(d)) {
    if (code === 'M') builder.moveTo(n[0]!, n[1]!);
    else if (code === 'L') builder.lineTo(n[0]!, n[1]!);
    else if (code === 'Q') builder.quadTo(n[0]!, n[1]!, n[2]!, n[3]!);
    else builder.close();
  }
  return builder.outlines;
}

export class DriverCenteredCharacterXdot implements UDriver<UCenteredCharacter> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(characterCircled: UCenteredCharacter, param: UParam, mapper: ColorMapper): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    this.xdot.setFillColor(noGradient(toSvgPaint(param.getColor(), mapper)));
    const outline = centeredCharacterOutline(characterCircled, x, y);
    if (outline !== undefined) this.xdot.fillOutlines(glyphOutlines(outline));
  }
}
