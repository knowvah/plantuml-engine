/**
 * dsq D4, csq D4: the caller tier of a description or class read that moved off the theme. Without a caller theme a read
 * is its style's value, as the jar draws it. With one, each property whose value is the untouched default skin's (or
 * every property, when the caller replaced `colors.elements`, #312) keeps the value the reader had before the move, the
 * full theme expression passed in as `legacy` (`style-caller-theme.ts#callerThemeValue`, the ssq rule).
 */
import type { FontConfiguration } from './klimt/shape/UText.js';
import { UStroke } from './klimt/UStroke.js';
import type { Paint } from './paint.js';
import { callerThemeValue, hasCallerTheme } from './style-caller-theme.js';
import type { PName } from './style/PName.js';
import type { StyledQuery } from './style/StyledQuery.js';
import type { Theme } from './theme.js';

/** One read of `style` for `query`: `legacy` where the caller tier answers, else `styled`. */
export interface CallerRead extends StyledQuery {
  readonly theme: Theme;
}

function pick<T>(read: CallerRead, pname: PName, legacy: T, styled: T): T {
  const caller = callerThemeValue<{ v: T }>(read.theme, read.query, pname, read.style.value(pname), { v: legacy });
  return caller === undefined ? styled : caller.v;
}

/** Any one-property read (`Shadowing`, …). */
export function callerValue<T>(read: CallerRead, pname: PName, legacy: T, styled: T): T {
  return hasCallerTheme(read.theme) ? pick(read, pname, legacy, styled) : styled;
}

/** A colour read (`LineColor`, `BackGroundColor`). */
export const callerPaint: (read: CallerRead, pname: PName, legacy: Paint, styled: Paint) => Paint = callerValue<Paint>;

/** `style.getStroke()`: the dash (`LineStyle`) and the thickness (`LineThickness`), each by its own property. */
export function callerStroke(read: CallerRead, legacy: UStroke): UStroke {
  const own = read.style.getStroke();
  const dash = callerValue(read, 'LineStyle', legacy, own);
  const thickness = callerValue(read, 'LineThickness', legacy, own).getThickness();
  return new UStroke(dash.getDashVisible(), dash.getDashSpace(), thickness);
}

/** A font read: its name, size, colour and style flags, each by its own property. */
export function callerFont(read: CallerRead, legacy: FontConfiguration, styled: FontConfiguration): FontConfiguration {
  if (!hasCallerTheme(read.theme)) return styled;
  const color = pick(read, 'FontColor', legacy.color, styled.color);
  const { hColor: _hColor, ...plain } = styled;
  return {
    ...(color === styled.color ? styled : plain),
    family: pick(read, 'FontName', legacy.family, styled.family),
    size: pick(read, 'FontSize', legacy.size, styled.size),
    color,
    styles: pick(read, 'FontStyle', legacy.styles, styled.styles),
  };
}
