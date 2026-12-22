// Code review: the theme-config modules joined a type-only import cycle (143 -> 157 modules). Revisit if one of those
// type imports becomes a value import.
/**
 * `RenderOptions.theme` as config lines (#312, ruling of 2026-12-01): upstream's `--theme <name>` is the line
 * `!theme <name>` (`CliOptions.java:117-118`) that `ReadFilterAddConfig` inserts after `@start`, so the document's own
 * `!theme`, `skinparam` and `<style>` come later and win.
 */
import { partialThemeLines } from './theme-config-partial.js';
import type { RenderOptions } from './render-options.js';
import { ignored, themeTextOf, type Warn } from './theme-config-value.js';
import type { ThemeOverride } from './theme.js';

/** `RenderOptions.theme`; an untyped caller may pass any string. */
export type ThemeOption = string | ThemeOverride | undefined;

/**
 * What each published name stands for. `dark` and `monochrome` have no bundled theme (the jar answers `Cannot load
 * theme dark`), so they are the skinparam of that name; this pairing is the port's own.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:114-116 `mode dark`
 */
// Code review: 'sketchy' loads and runs the bundled theme for every block (about 9 ms). Revisit if batch rendering
// under a theme becomes a measured bottleneck.
const NAMED_THEMES: Readonly<Record<Extract<RenderOptions['theme'], string>, readonly string[]>> = {
  default: [],
  sketchy: ['!theme sketchy'],
  monochrome: ['skinparam monochrome true'],
  dark: ['skinparam mode dark'],
};

// `!theme` takes `<name> from <path or url>`, and so does the jar's `--theme` (`CliOptions.java:117-118` checks
// nothing), so a theme name can make `render()` fetch, within `RenderOptions.securityProfile`. A name is as trusted as
// the diagram's source is (README, "Security").
// Code review: an unknown theme name is signalled only by the error page, not by onWarning. Revisit if callers need to
// detect theme load failures programmatically.
function namedThemeLines(name: string, warn: Warn): readonly string[] {
  if (Object.hasOwn(NAMED_THEMES, name)) return NAMED_THEMES[name as keyof typeof NAMED_THEMES];
  const text = themeTextOf(name);
  if (text !== undefined) return [`!theme ${text}`];
  ignored(warn, 'the theme name', "it cannot be written on a '!theme' line");
  return [];
}

/**
 * The config lines of `option`, generic declarations first. A value that cannot be written is left out and reported. It
 * never throws, whatever an untyped caller passes; `null` is no theme.
 */
export function configLinesOf(option: ThemeOption, warn: Warn = () => {}): readonly string[] {
  if (option === undefined || option === null) return [];
  if (typeof option === 'string') return namedThemeLines(option, warn);
  if (typeof option === 'object' && !Array.isArray(option)) return partialThemeLines(option, warn);
  ignored(warn, 'the theme', 'it is neither a name nor an object');
  return [];
}

/** The config lines of a render's `options.theme`; what is left out is reported to `options.onWarning`. */
// Code review: a throwing onWarning turns a valid diagram into an error page, and the callback is called without
// `this`. Revisit if onWarning is documented as observe-only or callers pass methods.
export function callerConfigOf(options: Pick<RenderOptions, 'theme' | 'onWarning'> | undefined): readonly string[] {
  const onWarning: unknown = options?.onWarning;
  return configLinesOf(options?.theme, typeof onWarning === 'function' ? (onWarning as Warn) : undefined);
}
