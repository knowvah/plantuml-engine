/**
 * Which targets a line names for the include prefetch walk, and how each one
 * resolves: its folder ({@link TextOrigin}) and whether it leaves the page
 * ({@link networkUrlOf}). Split out of `include-resolver.ts` (500-line limit).
 */
import { stdlibPathOf, type IncludeStore } from './tim/IncludeStore.js';
import { themeStoreKey } from './tim/EaterTheme.js';

/**
 * Every directive that names an external target. `!includeurl` / `!include_once`
 * / `!include_many` are spellings of `!include` (`TLineType#PATTERN_INCLUDE`);
 * `!includesub file!bloc` names a file too (the bare `!includesub name` form
 * does not — it replays a `!startsub` block from the same source); and
 * `!theme <name> [from <where>]` names a theme file unless the theme is bundled
 * ({@link themeTargetOf}).
 *
 * `!includedef` and `!import` are NOT scanned: neither names a fetchable file in
 * this port (see `IncludeExecutor#executeIncludeDef` / `#executeImport`).
 */
// Applied to a `trimEnd()`ed line, so `$` is the last non-blank character
// and the capture needs no lazy `.*?` / `\s*$` pair -- that pair backtracks
// quadratically over a long trailing run of blanks (CodeQL js/polynomial-redos).
const INCLUDE_RE = /^\s*!include(?:url|_once|_many)?\s+(\S.*)$/;
const INCLUDESUB_RE = /^\s*!includesub\s+(\S.*)$/;
/** `TLineType#PATTERN_THEME` (`simpleKeyword("!theme")`) plus its argument. */
const THEME_RE = /^\s*!theme\s+(\S.*)$/;
/** A `$variable` or `%function` the interpreter substitutes and a text scan cannot. */
const RE_COMPUTED = /[$%]/;

/**
 * cdd4-T7b: the store key a `!theme` line reads (`EaterTheme#getTheme` ->
 * `ThemeUtils#loadTheme`), so `render()` prefetches a non-bundled theme like
 * any include. A bundled theme names nothing to fetch; a computed name or
 * location is left to the caller's store, as `!include $path` is.
 */
function themeTargetOf(line: string, store: IncludeStore): string | undefined {
  const theme = THEME_RE.exec(line);
  if (theme === null || RE_COMPUTED.test(theme[1]!)) return undefined;
  return themeStoreKey(theme[1]!, store);
}

/** Strip the block selector: `!include foo.puml!SUB` fetches `foo.puml`. */
function fileOf(target: string): string {
  const idx = target.lastIndexOf('!');
  return idx === -1 ? target : target.substring(0, idx);
}

/**
 * One prefetch target. A failure on a `!theme` target, or below it, is not a
 * prefetch failure, because the interpreter already has upstream's answer for it -- `Cannot load
 * theme X[ in Y]` (`EaterTheme.java:82-85`) -- where an unresolved include has
 * none but the typed error.
 */
export interface Target {
  readonly url: string;
  readonly isTheme: boolean;
}

/** The include targets named on one line, if any. */
export function targetOf(rawLine: string, store: IncludeStore): Target | undefined {
  const line = rawLine.trimEnd();
  const include = INCLUDE_RE.exec(line);
  if (include !== null) return { url: fileOf(include[1]!), isTheme: false };

  const sub = INCLUDESUB_RE.exec(line);
  if (sub === null) {
    const theme = themeTargetOf(line, store);
    return theme === undefined ? undefined : { url: theme, isTheme: true };
  }

  const what = sub[1]!;
  const idx = what.indexOf('!');
  // Bare `!includesub name`: a same-source !startsub block, nothing to fetch.
  return idx === -1 ? undefined : { url: what.substring(0, idx), isTheme: false };
}

/** Upstream opens a target as a URL iff it starts `http://`/`https://`
 *  (`TContext.java:819`); matched case-insensitively here because `fetch`
 *  would honor `HTTP://` too. */
const RE_URL_TARGET = /^https?:\/\//i;

/** RFC 2606 reserves `.invalid`, so no real target has this origin. */
const PAGE = new URL('https://page.invalid/');

function parsed(target: string, base?: URL): URL | undefined {
  try {
    return new URL(target, base);
  } catch {
    return undefined;
  }
}

/**
 * The url the security gate must judge for `target`, or undefined when the
 * target stays off the network. Wider than {@link RE_URL_TARGET}: upstream
 * opens `//host/x` as a file, but `fetch` resolves it -- and `\\host\x`, and
 * `https:host/x` -- to another host. A target the fetcher resolves beside the
 * page, or that names a scheme of its own (`data:`, `repo:x`), is its business.
 */
export function networkUrlOf(target: string): string | undefined {
  if (RE_URL_TARGET.test(target)) return target;
  const url = parsed(target) ?? parsed(target, PAGE);
  if (url === undefined || url.origin === PAGE.origin) return undefined;
  return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
}

/**
 * Whose folder a text's RELATIVE targets resolve in (#228):
 *
 *  - `user`: the diagram, or a file fetched for it. A miss is an error.
 *  - `stdlib`: reached by `!include <...>`, which moves the current folder into
 *    the library (`TContext.java:1091`) -- to the file's own path, not its
 *    parent (`InputFileStdlib#getParentFolder`). `themes/x.puml` in
 *    `<lib/root>` is looked up as `lib/root/themes/x`, which no vendored
 *    library holds, so the jar only draws a diagram whose live branches avoid
 *    it. Skipped; the interpreter reports one that turns out to be live.
 *  - `stdlib-theme`: reached by `!theme x from <...>`, which keeps the caller's
 *    folder (`EaterTheme#getNewImportedFiles`, `TContext.java:995`), so it can
 *    name a file beside the diagram. Fetched, but a miss is left to the
 *    interpreter: the theme's live branch may not need it.
 */
export type TextOrigin = 'user' | 'stdlib' | 'stdlib-theme';

/** Neither `<bundle/thing>` nor a url: upstream's local-FILE branch, so
 *  `~/x` and an absolute path count as relative too. */
export function isRelative(url: string): boolean {
  return stdlibPathOf(url) === undefined && !RE_URL_TARGET.test(url);
}

/** The origin of `target`'s text, a stdlib file named by a text of `origin`. */
export function stdlibOrigin(target: Target, origin: TextOrigin): TextOrigin {
  return target.isTheme && origin !== 'stdlib' ? 'stdlib-theme' : 'stdlib';
}
