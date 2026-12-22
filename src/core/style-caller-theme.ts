/**
 * ssq D4: a caller's `RenderOptions.theme` keeps its reach on an engine that reads per-element styles.
 *
 * Without a caller theme the drawn value is the merged style's, as the jar draws it. With one, a value whose
 * `Value#toString` equals what the untouched default skin answers for the same query yields to the theme's value: the
 * rule `style-element-scope.ts#roleColor` applies to the element buckets (D3 of the style-element-scope mission), here
 * shared through {@link isUntouchedDefault}. `Value#toString` is `value1/value2 (priority)` (`DarkString.java:86-88`),
 * so a declaration equal to the default is not the default.
 *
 * The flag rides on the theme under a module-private symbol key (the `activity-box-style.ts` precedent), so the public
 * `Theme` type does not move; `build-theme.ts` sets it when `options.theme` is set.
 */
import type { Theme } from './theme.js';
import { buildMindmapStyleBuilder } from './style/mindmap-style-builder.js';
import type { PName } from './style/PName.js';
import type { StyleBuilder } from './style/StyleBuilder.js';
import type { StyleQuery } from './style/StyleQuery.js';
import type { Value } from './style/Value.js';

/** What a caller-themed render compares against; absent without a caller theme. */
interface CallerTheme {
  /** The untouched default skin's builder. */
  readonly defaults: StyleBuilder;
  /**
   * The caller's `Partial<Theme>` set `colors.elements`, which `deepMergeTheme` takes whole (`theme-merge.ts`), so
   * before ssq the document's element styling never reached a state element under it. Kept so those renders stay as
   * they were until the maintainer rules (ssq D4 addendum 2026-11-28, issue #312).
   */
  readonly elementsReplaced: boolean;
}

const CALLER_THEME_KEY: unique symbol = Symbol('callerTheme');

type ThemeWithCallerTheme = Theme & { readonly [CALLER_THEME_KEY]?: CallerTheme };

/** The default skin alone: no `skin` line, no declaration. */
function untouchedDefaultBuilder(): StyleBuilder {
  return buildMindmapStyleBuilder({ skinparam: new Map(), styles: [] });
}

/** The caller's `RenderOptions.theme`: a named theme or a `Partial<Theme>`. */
type CallerThemeOption = string | { readonly colors?: { readonly elements?: unknown } } | undefined;

/** The caller's `Partial<Theme>` sets `colors.elements` ({@link CallerTheme.elementsReplaced}). */
export function replacesElements(option: CallerThemeOption): boolean {
  return typeof option === 'object' && option.colors?.elements !== undefined;
}

/** `theme` marked as carrying a caller theme, with its own untouched default builder; unchanged without one. */
export function withCallerTheme(theme: Theme, option: CallerThemeOption): Theme {
  if (option === undefined) return theme;
  const caller: CallerTheme = { defaults: untouchedDefaultBuilder(), elementsReplaced: replacesElements(option) };
  return { ...theme, [CALLER_THEME_KEY]: caller } as ThemeWithCallerTheme;
}

/** True when the render was given a caller theme (`RenderOptions.theme`). */
export function hasCallerTheme(theme: Theme): boolean {
  return (theme as ThemeWithCallerTheme)[CALLER_THEME_KEY] !== undefined;
}

/** True when the caller's `Partial<Theme>` set `colors.elements` ({@link CallerTheme.elementsReplaced}). */
export function hasReplacedElements(theme: Theme): boolean {
  return (theme as ThemeWithCallerTheme)[CALLER_THEME_KEY]?.elementsReplaced === true;
}

/** `value` is the untouched default's: the same `Value#toString`, priority included. */
export function isUntouchedDefault(value: Value | undefined, untouched: Value | undefined): boolean {
  return value?.toString() === untouched?.toString();
}

/** Whether a caller theme is set and `value` is still the untouched default skin's for `query`. */
export function isCallerDefault(theme: Theme, query: StyleQuery, pname: PName, value: Value | undefined): boolean {
  const caller = (theme as ThemeWithCallerTheme)[CALLER_THEME_KEY];
  return caller !== undefined && isUntouchedDefault(value, caller.defaults.getMergedStyle(query)?.value(pname));
}

/**
 * The caller tier of one read: `themeValue` (what the reader drew before ssq: the theme's bucket, else its default)
 * when the render has a caller theme and `value` (the merged style's `pname` for `query`) is the untouched default's,
 * or always when that caller theme replaced `colors.elements` (see {@link CallerTheme.elementsReplaced}); else
 * `undefined` (the reader keeps the style's value).
 */
export function callerThemeValue<T>(
  theme: Theme,
  query: StyleQuery,
  pname: PName,
  value: Value | undefined,
  themeValue: T | undefined,
): T | undefined {
  const caller = (theme as ThemeWithCallerTheme)[CALLER_THEME_KEY];
  if (caller === undefined || themeValue === undefined) return undefined;
  if (caller.elementsReplaced) return themeValue;
  return isUntouchedDefault(value, caller.defaults.getMergedStyle(query)?.value(pname)) ? themeValue : undefined;
}
