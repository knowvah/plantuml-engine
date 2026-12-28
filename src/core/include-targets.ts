/**
 * What a text names, for the include prefetch walk (`include-prefetch-walk.ts`):
 * the files that it includes, the archives that it imports, and whether a
 * target leaves the page ({@link networkUrlOf}). A scan, line by line: nothing
 * is evaluated.
 */
import { getFromLineInternal } from './tim/TLineType.js';
import { DIRECTIVE, isUrlTarget, stdlibPathOf, type IncludeDirective, type IncludeStore } from './tim/IncludeStore.js';
import type { TLineType } from './tim/StringLocated.js';
import { themeStoreKey } from './tim/EaterTheme.js';

/**
 * Every directive that names an external target. `!includeurl` / `!include_once`
 * / `!include_many` are spellings of `!include` (`TLineType#PATTERN_INCLUDE`);
 * `!includesub file!bloc` names a file too (the bare `!includesub name` form
 * does not — it replays a `!startsub` block from the same source); and
 * `!theme <name> [from <where>]` names a theme file unless the theme is bundled
 * ({@link themeTargetOf}).
 *
 * `!includedef` is not scanned: it names no fetchable file in this port (see
 * `IncludeExecutor#executeIncludeDef`). `!import` names a folder to look in
 * ({@link scanText}).
 */
// Applied to a `trimEnd()`ed line, so `$` is the last non-blank character
// and the capture needs no lazy `.*?` / `\s*$` pair -- that pair backtracks
// quadratically over a long trailing run of blanks (CodeQL js/polynomial-redos).
const INCLUDE_RE = /^\s*!include(?:url|_once|_many)?\s+(\S.*)$/;
const INCLUDESUB_RE = /^\s*!includesub\s+(\S.*)$/;
/** `TLineType#PATTERN_THEME` (`simpleKeyword("!theme")`) plus its argument. */
const THEME_RE = /^\s*!theme\s+(\S.*)$/;
const IMPORT_RE = /^\s*!import\s+(\S.*)$/;
/** A `$variable` or a `%function()`. `%20` is neither: it is an escape in a url (#352). */
const RE_COMPUTED = /\$\w|%\w+\s*\(/;

/** The characters of a name, as `TLineType`'s identifiers have them, and the `$` of a variable. */
const WORD = '[\\p{L}\\p{N}_$]+';
const RE_WORD = new RegExp(WORD, 'gu');
/** Each form that gives a bare word a meaning. `RE_ASSIGNED` takes `!lib = "x"` and `!global $lib ?= "x"`. */
const RE_DEFINED = new RegExp(`^\\s*!(?:define|definelong|foreach)\\s+(${WORD})`, 'u');
const RE_ASSIGNED = new RegExp(`^\\s*!(?:global\\s+|local\\s+)?(${WORD})\\s*\\??=`, 'u');
/** The parameters of a procedure or a function: the first word after `(` and after each comma. */
const RE_PARAMETERS = /^[^(]*\(([^)]*)/u;
const RE_PARAMETER = new RegExp(`^\\s*(${WORD})`, 'u');

/** The name that one line defines for the rest of the diagram. */
function nameOf(line: string): string | undefined {
  return (RE_DEFINED.exec(line) ?? RE_ASSIGNED.exec(line))?.[1];
}

/** The names that a procedure or a function defines for its own body. */
function parametersOf(line: string): readonly string[] {
  const parameters = RE_PARAMETERS.exec(line)?.[1] ?? '';
  return parameters.split(',').flatMap((parameter) => RE_PARAMETER.exec(parameter)?.[1] ?? []);
}

function hasWord(target: string, names: ReadonlySet<string>): boolean {
  return (target.match(RE_WORD) ?? []).some((word) => names.has(word));
}

/**
 * Whether the interpreter may substitute something in `target`. A text scan cannot tell: `a$b.iuml` and `lib/a.iuml`
 * below `!lib = "x"` are plain paths to the jar. So such a target is still requested as it is written.
 */
export function isComputed(target: string, names: ReadonlySet<string>): boolean {
  return RE_COMPUTED.test(target) || hasWord(target, names);
}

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

/**
 * Without the block selector: `!include foo.puml!SUB` fetches `foo.puml`. `!include [x]` names no file: upstream never
 * finished that form (`TContext.java:1102-1103`).
 */
function includeTarget(what: string): LineTarget | undefined {
  const idx = what.lastIndexOf('!');
  const url = idx === -1 ? what : what.substring(0, idx);
  if (url.startsWith('[') && url.endsWith(']')) return undefined;

  return { url, directive: DIRECTIVE.include, selected: idx !== -1 };
}

/**
 * One prefetch target. A failure on a `!theme` target, or below it, is not a
 * prefetch failure, because the interpreter already has upstream's answer for it -- `Cannot load
 * theme X[ in Y]` (`EaterTheme.java:80-83`) -- where an unresolved include has
 * none but the typed error.
 */
export interface Target {
  readonly url: string;
  readonly directive: IncludeDirective;
  /** Names one block, `file!block`: the same file may name another block of itself (`TContext.java:1114`). */
  readonly selected: boolean;
  /** Named in a body that runs where it is called, not where it is written. */
  readonly inBody: boolean;
  /** Holds a parameter of the procedure or function around it, so its call decides what it names. */
  readonly takesParameter: boolean;
  /** The line of its text that names it, from 0. */
  readonly line: number;
}

/** What one line says of a target; {@link scanText} adds what the lines around it say. */
type LineTarget = Omit<Target, 'inBody' | 'takesParameter' | 'line'>;

/** What one text names, in document order. */
export interface TextScan {
  readonly targets: readonly Target[];
  /** The arguments of `!import`. */
  readonly imports: readonly string[];
  /** The words that the text gives a meaning to, for {@link isComputed}. */
  readonly names: readonly string[];
}

/** The lines that open a body, replayed later in the folder of its caller. */
const BODY_START: ReadonlySet<TLineType> = new Set([
  'DECLARE_PROCEDURE',
  'DECLARE_RETURN_FUNCTION',
  'LEGACY_DEFINELONG',
  'STARTSUB',
]);
const BODY_END: ReadonlySet<TLineType> = new Set(['END_FUNCTION', 'ENDSUB']);
/** `!function $f($x) !return $x` has no body of its own. */
const RE_ONE_LINE_FUNCTION = /!return\b/;

/** The body that a line stands in. */
interface Body {
  readonly inBody: boolean;
  /** The parameters of the procedure or the function. */
  readonly parameters: ReadonlySet<string>;
}

const NO_BODY: Body = { inBody: false, parameters: new Set() };

/** The body that holds from `line` on, when `before` held above it. */
function bodyAt(line: string, before: Body): Body {
  const type = getFromLineInternal(line);
  if (BODY_START.has(type) && !RE_ONE_LINE_FUNCTION.test(line))
    return { inBody: true, parameters: new Set(parametersOf(line)) };
  return BODY_END.has(type) ? NO_BODY : before;
}

export function scanText(source: string, store: IncludeStore): TextScan {
  const targets: Target[] = [];
  const imports: string[] = [];
  const names: string[] = [];
  let body = NO_BODY;
  for (const [index, rawLine] of source.split('\n').entries()) {
    if (!rawLine.includes('!')) continue;

    const line = rawLine.trimEnd();
    body = bodyAt(line, body);
    const name = nameOf(line);
    if (name !== undefined) names.push(name);
    const imported = IMPORT_RE.exec(line)?.[1];
    if (imported !== undefined) imports.push(imported);
    const target = targetOf(line, store);
    if (target !== undefined)
      targets.push({
        ...target,
        inBody: body.inBody,
        takesParameter: hasWord(target.url, body.parameters),
        line: index,
      });
  }
  return { targets, imports, names };
}

/** The include targets named on one line, if any. */
function targetOf(line: string, store: IncludeStore): LineTarget | undefined {
  const include = INCLUDE_RE.exec(line);
  if (include !== null) return includeTarget(include[1]!);

  const sub = INCLUDESUB_RE.exec(line);
  if (sub === null) {
    const theme = themeTargetOf(line, store);
    return theme === undefined ? undefined : { url: theme, directive: DIRECTIVE.theme, selected: false };
  }

  const what = sub[1]!;
  const idx = what.indexOf('!');
  // Bare `!includesub name`: a same-source !startsub block, nothing to fetch.
  return idx === -1 ? undefined : { url: what.substring(0, idx), directive: DIRECTIVE.includesub, selected: true };
}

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
 * target stays off the network. Wider than {@link isUrlTarget}: upstream
 * opens `//host/x` as a file, but `fetch` resolves it -- and `\\host\x`, and
 * `https:host/x` -- to another host. A target the fetcher resolves beside the
 * page, or that names a scheme of its own (`data:`, `repo:x`), is its business.
 */
export function networkUrlOf(target: string): string | undefined {
  if (isUrlTarget(target)) return target;
  const url = parsed(target) ?? parsed(target, PAGE);
  if (url === undefined || url.origin === PAGE.origin) return undefined;
  return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
}

/** Neither `<bundle/thing>` nor a url: upstream's local-FILE branch, so
 *  `~/x` and an absolute path count as relative too. */
export function isRelative(url: string): boolean {
  return stdlibPathOf(url) === undefined && !isUrlTarget(url);
}
