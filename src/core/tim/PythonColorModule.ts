/**
 * The text Python module `color`: the colour functions of the legacy
 * preprocessor (`%darken`, `%lighten`, `%is_dark`, `%is_light`,
 * `%reverse_color`, `%reverse_hsluv_color`, `%hsl_color`), which call the same
 * code, so that the result is the same string. A colour is a `str` as PlantUML
 * writes it (`"red"`, `"#FF0000"`); an unknown one raises a `ValueError` ("No
 * such color").
 *
 * The colour arithmetic is the one the legacy builtins use
 * (`tim/builtin/color-utils.ts`, `darken`, `lighten`, `reverseRgb`,
 * `reverseHsluv`, `isDark`, `hslToRgb`), applied to the `HColorSimple` that
 * `HColorSet.getColor` answers. Any other `HColor` (a gradient, an automagic
 * or scheme colour) has the base class's answers (`HColor.java:89-107`): it is
 * returned as it is, and it is dark.
 *
 * @see PythonColorModule.java:35-122 at b066ee08c
 */
import { HColorSet, type ParsedColor } from '../klimt/color/HColorSet.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import { HColors } from '../klimt/color/HColors.js';
import { NoSuchColorException } from '../klimt/color/NoSuchColorException.js';
import { Builtin } from '../sanskrit/Builtin.js';
import { PyModule } from '../sanskrit/PyModule.js';
import {
  alphaPercentToAlpha255,
  darken,
  hslToRgb,
  isDark,
  lighten,
  reverseHsluv,
  reverseRgb,
  type RgbColor,
} from './builtin/color-utils.js';

/** An operation of `HColorSimple` on its colour; any other `HColor` is returned as it is (`HColor.java:89-103`). */
function mapped(color: ParsedColor, operation: (c: RgbColor) => RgbColor): ParsedColor {
  return color instanceof HColorSimple ? HColors.simple(operation(color.getAwtColor())) : color;
}

/** `HColorSimple#isDark`; the base `HColor#isDark` is true. @see HColor.java:105-107, HColorSimple.java:120-123 */
function isDarkColor(color: ParsedColor): boolean {
  return color instanceof HColorSimple ? isDark(color.getAwtColor()) : true;
}

/** @see PythonColorModule.java:101-105 `check` */
function check(fn: string, a: readonly unknown[], count: number): void {
  if (a.length !== count)
    throw Builtin.typeError(`${fn}() takes exactly ${count} argument${count > 1 ? 's' : ''} (${a.length} given)`);
}

/** @see PythonColorModule.java:107-115 `color` */
function color(fn: string, value: unknown): ParsedColor {
  if (typeof value !== 'string') throw Builtin.typeError(`${fn}() colour must be str`);
  try {
    return HColorSet.instance().getColor(value);
  } catch (e) {
    if (e instanceof NoSuchColorException) throw Builtin.valueError('No such color');
    throw e;
  }
}

/** @see PythonColorModule.java:117-121 `integer` (a Python int is a JS `number`, D2) */
function integer(fn: string, value: unknown): number {
  if (typeof value !== 'number') throw Builtin.typeError(`${fn}() argument must be int`);
  return value;
}

/** `darken`, `lighten`: a colour and a ratio. @see PythonColorModule.java:63-70 */
function putRatio(m: PyModule, fn: string, operation: (c: RgbColor, ratio: number) => RgbColor): void {
  m.put(fn, (_in, a) => {
    check(fn, a, 2);
    const colour = color(fn, a[0]);
    const ratio = integer(fn, a[1]);
    return mapped(colour, (c) => operation(c, ratio)).asString();
  });
}

/** `reverse_color`, `reverse_hsluv_color`: a colour. @see PythonColorModule.java:71-78 */
function putReverse(m: PyModule, fn: string, operation: (c: RgbColor) => RgbColor): void {
  m.put(fn, (_in, a) => {
    check(fn, a, 1);
    return mapped(color(fn, a[0]), operation).asString();
  });
}

/** `hsl_color(h, s, l[, a])`. @see PythonColorModule.java:87-97 */
function hslColor(a: readonly unknown[]): string {
  if (a.length !== 3 && a.length !== 4)
    throw Builtin.typeError(`hsl_color() takes 3 or 4 arguments (${a.length} given)`);
  const h = integer('hsl_color', a[0]);
  const s = integer('hsl_color', a[1]);
  const l = integer('hsl_color', a[2]);
  // `new HSLColor(h, s, l, (float) (a / 100.0))`, as `tim/builtin/HslColor.ts` reads the alpha of `%hsl_color`
  const alpha255 = a.length === 3 ? 255 : alphaPercentToAlpha255(integer('hsl_color', a[3]));
  return HColors.simple(hslToRgb([h, s, l], alpha255)).asString();
}

/**
 * The module `color`.
 * @see PythonColorModule.java:61-99 `create`
 */
export function create(): PyModule {
  const m = new PyModule('color');
  putRatio(m, 'darken', darken);
  putRatio(m, 'lighten', lighten);
  putReverse(m, 'reverse_color', reverseRgb);
  putReverse(m, 'reverse_hsluv_color', reverseHsluv);
  m.put('is_dark', (_in, a) => {
    check('is_dark', a, 1);
    return isDarkColor(color('is_dark', a[0]));
  });
  m.put('is_light', (_in, a) => {
    check('is_light', a, 1);
    return !isDarkColor(color('is_light', a[0]));
  });
  m.put('hsl_color', (_in, a) => hslColor(a));
  return m;
}
