/**
 * dsq D4: the caller tier of a description read that moved off the theme. Without a caller theme a read is its
 * style's value, as the jar draws it. With one, each property whose value is the untouched default skin's (or every
 * property, when the caller replaced `colors.elements`, #312) keeps the reader's pre-dsq value, the full theme
 * expression passed in as `legacy` (`style-caller-theme.ts#callerThemeValue`, the ssq rule).
 */
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { Paint } from '../../core/paint.js';
import { callerThemeValue, hasCallerTheme } from '../../core/style-caller-theme.js';
import type { PName } from '../../core/style/PName.js';
import type { Style } from '../../core/style/Style.js';
import type { StyleQuery } from '../../core/style/StyleQuery.js';
import type { Theme } from '../../core/theme.js';

/** One read of `style` for `query`: `legacy` where the caller tier answers, else `styled`. */
export interface CallerRead {
  readonly theme: Theme;
  readonly style: Style;
  readonly query: StyleQuery;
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
