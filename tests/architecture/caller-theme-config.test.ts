// @vitest-environment node
/**
 * Fitness test for `RenderOptions.theme` (ctc T10, #312): a caller theme is config lines after `@start`, as upstream's
 * `--theme` is (`ReadFilterAddConfig.java:75-76`), so the document's own styling comes later and wins. Before that, a
 * second set of readers in three engines gave the caller's values back wherever a style was still the skin's. This
 * keeps them from coming back:
 *
 * - the deleted modules do not exist, nothing imports them, and no code names their functions;
 * - only the listed modules read `options.theme`;
 * - `build-theme.ts` merges only the fields no declaration can express, so a caller's mapped field never beats the
 *   document.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SELF = 'tests/architecture/caller-theme-config.test.ts';
const BUILD_THEME = 'src/core/build-theme.ts';

const DELETED = [
  'src/core/style-caller-theme.ts',
  'src/core/style-caller-tier.ts',
  'src/core/style-caller-class-fields.ts',
  'src/core/style/StyledQuery.ts',
  'src/diagrams/description/description-caller-links.ts',
  'src/diagrams/description/description-caller-note.ts',
  'src/diagrams/state/state-link-style.ts',
  'src/diagrams/state/state-svek-caller-theme.ts',
];
const DELETED_NAMES = DELETED.map((path) => basename(path, '.ts')).join('|');
const DELETED_IMPORT = new RegExp(String.raw`(?:from|import\()\s*['"][^'"]*/(${DELETED_NAMES})\.js['"]`, 'g');

/** The tier's functions and its flag. */
const TIER_NAME = /\b(?:callerThemeValue|hasCallerTheme|withCallerTheme|isCallerDefault|elementsReplaced)\b/g;

// Code review: OPTION_READ only sees a variable named `options`. Revisit if a module takes RenderOptions under another
// name.
/** `options.theme`, or `theme` destructured off `options`. */
const OPTION_READ = /\boptions\??\.theme\b|\{[^{}]*\btheme\b[^{}]*\}\s*=\s*\(?\s*options\b/g;

/** Every module allowed to read `options.theme`, each with why. */
const OPTION_READERS: Readonly<Record<string, string>> = {
  'src/core/theme-config.ts': 'writes the config lines',
  'src/core/include-resolver.ts': 'walks the config lines for the includes they need',
  'src/core/internal-render-options.ts': 'drops the option for a nested `{{ }}` render (EmbeddedDiagram.java:89-103)',
  [BUILD_THEME]: 'merges the fields no declaration can express',
  'src/diagrams/class/class-geo-builders.ts': 'the built `Theme` in that module`s own options, not a render option',
};

/** `source` with comments removed. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

type Source = readonly [path: string, text: string];

const sourcesOf = (paths: readonly string[]): Source[] => paths.map((path) => [path, readFileSync(path, 'utf8')]);

/** `path: a, b` for each source with a match of `pattern` outside comments. */
function offendersOf(sources: readonly Source[], pattern: RegExp): string[] {
  return sources.flatMap(([path, text]) => {
    const found = [...stripComments(text).matchAll(pattern)].map((match) => match[1] ?? match[0]);
    return found.length === 0 ? [] : [`${path}: ${[...new Set(found)].join(', ')}`];
  });
}

describe('RenderOptions.theme is config lines (ctc, #312)', () => {
  const src = sourcesOf(filesUnder('src'));

  it('the caller tier is gone, and nothing imports or names it', () => {
    expect(DELETED.filter((path) => existsSync(path))).toEqual([]);
    const others = sourcesOf([...filesUnder('tests'), ...filesUnder('scripts')].filter((path) => path !== SELF));
    expect(offendersOf([...src, ...others], DELETED_IMPORT)).toEqual([]);
    expect(offendersOf(src, TIER_NAME)).toEqual([]);
  });

  it('only the listed modules read options.theme', () => {
    const readers = src.filter(([, text]) => offendersOf([['', text]], OPTION_READ).length > 0).map(([path]) => path);
    expect(readers.sort()).toEqual(Object.keys(OPTION_READERS).sort());
  });

  it('build-theme merges only the unmapped fields of a caller theme', () => {
    const code = stripComments(readFileSync(BUILD_THEME, 'utf8'));
    const other = code.replaceAll('typeof options?.theme', '').replaceAll('unmappedFieldsOf(options.theme)', '');
    expect(other.match(OPTION_READ)).toBeNull();
    expect(code.match(/deepMergeTheme\([^()]*\)/g)).toEqual(['deepMergeTheme(withElements, unmapped)']);
  });

  it('the detectors name a planted import, a tier function and an option read, and skip comments', () => {
    const planted = [
      "import { callerFont } from '../../core/style-caller-tier.js';",
      'const a = hasCallerTheme(theme);',
      'const { theme, measurer } = options ?? {};',
      '// options.theme',
      '/** callerThemeValue */',
    ].join('\n');
    expect(offendersOf([['x.ts', planted]], DELETED_IMPORT)).toEqual(['x.ts: style-caller-tier']);
    expect(offendersOf([['x.ts', planted]], TIER_NAME)).toEqual(['x.ts: hasCallerTheme']);
    expect(offendersOf([['x.ts', planted]], OPTION_READ)).toEqual(['x.ts: { theme, measurer } = options']);
    expect(offendersOf([['x.ts', '// options.theme\n/** options.theme */']], OPTION_READ)).toEqual([]);
  });
});
