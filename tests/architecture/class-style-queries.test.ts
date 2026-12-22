// @vitest-environment node
/**
 * Fitness test for the class engine's style layer (csq T16, #308): every class-diagram element reads its own merged style,
 * through a query function in core, on the builder upstream uses for it (`plans/class-style-queries/decisions.md`), so the
 * per-diagram cascades that used to feed the class renderer are gone. This keeps them from coming back:
 *
 * - the deleted files do not exist and nothing imports them;
 * - only the listed class modules call the theme's style helpers (`theme-element-resolve.ts`, `usymbol-text-font.ts`,
 *   `arrow-label-font.ts`), read an `elements[...]` bucket, a `*ByStereo` map, a `*Cascade*` field or `classTagCascade`:
 *   the caller tier of `RenderOptions.theme` (D4), a hand-built AST with no core entity (D2), notes (#304) and ELK (#305).
 *   The list may only shrink. A flat theme colour (`graph.classBackground`, `graph.arrowThickness`, `colors.border`) is NOT
 *   detected: unlisted modules read those as the caller tier's last fallback;
 * - no class module builds its own `StyleQuery` (D3).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const CLASS_DIR = 'src/diagrams/class';
const SELF = 'tests/architecture/class-style-queries.test.ts';

/** The modules T15 deleted, by file name under `src/core/`. */
const DELETED = [
  'style-cascade-class',
  'style-cascade-class-arrow-font',
  'style-cascade-class-font',
  'style-cascade-class-generic',
  'style-cascade-class-line',
  'style-cascade-class-snames',
  'style-cascade-class-state-leaf',
  'style-cascade-visibility-icon',
  'class-style-facts',
  'object-skin-default',
];
const DELETED_IMPORT = new RegExp(String.raw`(?:from|import\()\s*['"][^'"]*/(?:${DELETED.join('|')})\.js['"]`);

/** One theme style read: a helper call, an element bucket (bracket or dot access), a stereotype map or a cascade field. */
const THEME_READ = new RegExp(
  [
    String.raw`\b(?:resolveElement(?:Paint|FontSize|Shadowing|LineThickness|MinimumWidth|MaximumWidth|RoundCorner)`,
    String.raw`|stereotype(?:Paint|FontColor|LineThickness|RoundCorner|TextFont)|resolveClusterTitleAlignment`,
    String.raw`|elementGradient|textFont|resolveArrowLabelFont|resolveCardinalityFont(?:Color)?|\w+ByStereo)\b`,
    // A property read, not a local name: the caller-tier modules' own `classifierCascadeFontColor` is a function.
    String.raw`|(?<=\.)\w*Cascade\w*`,
    String.raw`|\belements\??\.(?:\[|[A-Za-z_$])|\belements\[`,
  ].join(''),
  'g',
);

/** A query put together in place, instead of asked of the core function named after the upstream method. */
const OWN_QUERY = /\bStyleQueries\.\w+|\bStyleQuery\.\w+|\bnew StyleQuery\b/g;

const CALLER = 'the D4 caller tier, and a hand-built AST with no core entity (D2)';
const NOTE = 'notes: #304';
const ELK = 'ELK: #305';

/**
 * Every class module allowed one of the reads {@link THEME_READ} detects, each with why. A module not listed that has one
 * fails the test; a listed one that no longer has one fails too, so the list only shrinks.
 */
// Code review: the allow-list is per module, so a listed module can gain new theme reads unnoticed. Revisit if a listed
// module grows a new cascade.
export const THEME_READERS: Readonly<Record<string, string>> = {
  // Class boxes.
  'class-layout-fonts.ts': `class name, member and stereotype fonts: ${CALLER}`,
  'class-layout-helpers.ts': `class wrap and minimum widths: ${CALLER}`,
  'class-tag-legacy.ts': `a caller's classTagCascade: ${CALLER}`,
  'class-visibility-icon.ts': `member icons: ${CALLER}`,
  'renderer-classifier-badge-tag.ts': `spot and generic box: ${CALLER}`,
  'renderer-classifier-box.ts': `class corner: ${CALLER}`,
  'renderer-classifier-colors.ts': `class, object, map and json paints: ${CALLER}`,
  'renderer-classifier-header-split.ts': `class header background: ${CALLER}`,
  'renderer-classifier-row-font-color.ts': `class and object text colours: ${CALLER}`,
  'renderer-classifier-rows.ts': 'a member row with no measured font: a hand-built geometry (D2)',
  'renderer-classifier-scoped-colors.ts': `class and object backgrounds: ${CALLER}`,
  // Objects, maps and json.
  'class-object-header-split.ts': `object corner and header background: ${CALLER}`,
  'class-object-map-header.ts': 'object stereotype font: a hand-built AST (D2)',
  'class-object-map-sizing.ts': `object widths and shadow: ${CALLER}`,
  'object-kind-style.ts': `object fonts: ${CALLER}`,
  'renderer-classifier-dash.ts': 'object dash: a hand-built AST (D2)',
  // The other leaves.
  'class-description-legacy.ts': `description leaves: ${CALLER}`,
  'class-description-looks.ts': "the description leaf sizer's box floor, as description's own (#324)",
  'class-port-style.ts': `port font: ${CALLER}`,
  'renderer-entity-port.ts': `port paints: ${CALLER}`,
  // Groups and links.
  'class-group-legacy.ts': `packages: ${CALLER}`,
  'class-package-style.ts': `package titles and stereotypes: ${CALLER}`,
  'class-link-legacy.ts': `links, quantifiers and qualifiers: ${CALLER}`,
  'class-link-looks.ts': `constraint font: ${CALLER}`,
  // Other issues' elements.
  'class-elk-adapter.ts': ELK,
  'class-elk-text.ts': ELK,
  'note-layout-measure.ts': NOTE,
  'renderer-document.ts': `a note's shadow on the document extent; ${NOTE}`,
  'renderer-note-background.ts': NOTE,
  'renderer-note-link-box.ts': NOTE,
  'renderer-note-stroke.ts': NOTE,
  'renderer-note.ts': NOTE,
};

/**
 * How many modules {@link THEME_READERS} lists. Lower it when a module leaves the list; raising it needs a decision
 * journal entry naming the new reader, so the list cannot grow by a one-line edit to it alone.
 */
const THEME_READER_CEILING = 32;

/**
 * `source` with comments and import statements removed, so a doc comment or an import is not a read. Printed from the
 * syntax tree: a comment marker inside a string or inside another comment opens nothing.
 */
function stripNonCode(source: string): string {
  const file = ts.createSourceFile('x.ts', source, ts.ScriptTarget.Latest);
  const printer = ts.createPrinter({ removeComments: true });
  return file.statements
    .filter((statement) => !ts.isImportDeclaration(statement))
    .map((statement) => printer.printNode(ts.EmitHint.Unspecified, statement, file))
    .join('\n');
}

/** The theme style reads of `source` outside comments and imports. */
function themeReadsOf(source: string): string[] {
  return stripNonCode(source).match(THEME_READ) ?? [];
}

/** The style queries `source` puts together itself. */
function ownQueriesOf(source: string): string[] {
  return stripNonCode(source).match(OWN_QUERY) ?? [];
}

type Source = readonly [name: string, text: string];

function classSources(): Source[] {
  return filesUnder(CLASS_DIR).map((path) => [relative(CLASS_DIR, path), readFileSync(path, 'utf8')]);
}

/** `name reads a, b` for each source outside {@link THEME_READERS} that has a theme style read. */
function unlistedReaders(sources: readonly Source[]): string[] {
  return sources
    .filter(([name]) => !(name in THEME_READERS))
    .flatMap(([name, text]) => {
      const reads = themeReadsOf(text);
      return reads.length === 0 ? [] : [`${name} reads ${[...new Set(reads)].join(', ')}`];
    });
}

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

describe('class style queries (csq)', () => {
  it('the class cascade files are gone and nothing imports them', () => {
    expect(DELETED.filter((name) => existsSync(`src/core/${name}.ts`))).toEqual([]);
    const importers = [...filesUnder('src'), ...filesUnder('tests'), ...filesUnder('scripts')]
      .filter((path) => path !== SELF)
      .filter((path) => DELETED_IMPORT.test(readFileSync(path, 'utf8')));
    expect(importers).toEqual([]);
  });

  it('only the listed modules read the theme style tiers', () => {
    expect(unlistedReaders(classSources())).toEqual([]);
  });

  it('the allow-list is exactly as long as its ceiling', () => {
    expect(Object.keys(THEME_READERS)).toHaveLength(THEME_READER_CEILING);
  });

  it('every listed module still reads them', () => {
    const missing = Object.keys(THEME_READERS).filter((name) => !existsSync(join(CLASS_DIR, name)));
    expect(missing, 'a listed module was renamed or deleted: update THEME_READERS').toEqual([]);
    const idle = classSources().filter(([name, text]) => name in THEME_READERS && themeReadsOf(text).length === 0);
    expect(idle.map(([name]) => name)).toEqual([]);
  });

  it('no class module builds its own style query', () => {
    const builders = classSources().flatMap(([name, text]) => {
      const queries = ownQueriesOf(text);
      return queries.length === 0 ? [] : [`${name} builds ${[...new Set(queries)].join(', ')}`];
    });
    expect(builders).toEqual([]);
  });
});

describe('the detectors', () => {
  it('a planted read in an unlisted module is reported, one in a listed module is not', () => {
    const planted = 'const fill = theme.colors.graph.classCascadeBackground;';
    expect(
      unlistedReaders([
        ['class-new.ts', planted],
        ['renderer-note.ts', planted],
      ]),
    ).toEqual(['class-new.ts reads classCascadeBackground']);
  });

  it('see each kind of read, and skip comments and imports', () => {
    const source = [
      "import { resolveElementPaint } from '../../core/theme.js';",
      "const a = resolveElementPaint(theme, 'port', 'border', []);",
      'const b = theme.colors.elements?.[kind]?.font;',
      'const c = theme.colors.elements.package;',
      'const d = theme.colors.graph.classBorderColorByStereo;',
      'const e = theme.colors.graph.classTagCascade;',
      'const f = theme.colors.graph.visibilityIconLineCascade;',
      `const u = 'http://x'; const g = textFont(theme, 'port');`,
      '// textFont(theme, symbol)',
      '/** classCascadeBorder elements?.[x] */',
    ].join('\n');
    expect(themeReadsOf(source)).toEqual([
      'resolveElementPaint',
      'elements?.[',
      'elements.p',
      'classBorderColorByStereo',
      'classTagCascade',
      'visibilityIconLineCascade',
      'textFont',
    ]);
  });

  it('see every cascade field and both cardinality readers, and skip a local function named after one', () => {
    const source = [
      'const a = resolveCardinalityFontColor(theme);',
      'const b = theme.colors.graph.noteTagCascade;',
      'const c = theme.colors.graph.stateCascadeRoundCorner;',
      'const d = theme.colors.graph.descriptionCascadeArrowColor;',
      'const e = graph.descriptionArrowTagCascade ?? graph.stateArrowTagCascade;',
      'const f = classifierCascadeFontColor(geo, theme);',
    ].join('\n');
    expect(themeReadsOf(source)).toEqual([
      'resolveCardinalityFontColor',
      'noteTagCascade',
      'stateCascadeRoundCorner',
      'descriptionCascadeArrowColor',
      'descriptionArrowTagCascade',
      'stateArrowTagCascade',
    ]);
  });

  it('see a read after a line comment holding a block-comment opener, and after a string holding either', () => {
    const source = [
      '// jar: dot-cache/class/*/in.svg',
      'const a = theme.colors.graph.classCascadeBorder;',
      "const b = 'http://x/*'; const c = StyleQueries.ARROW;",
      '/* closes the fake block */',
    ].join('\n');
    expect(themeReadsOf(source)).toEqual(['classCascadeBorder']);
    expect(ownQueriesOf(source)).toEqual(['StyleQueries.ARROW']);
  });

  it('see a query built in place, and skip a core query function', () => {
    const source = [
      "import { StyleQueries } from '../../core/style/StyleQueries.js';",
      'const a = StyleQueries.ARROW.add(name);',
      "const b = StyleQuery.of3('root', 'element', name, 'arrow');",
      'const c = getStyleQuery(name, symbol).withStereotype(stereotype);',
    ].join('\n');
    expect(ownQueriesOf(source)).toEqual(['StyleQueries.ARROW', 'StyleQuery.of3']);
  });

  it('see an import of a deleted module, and not of one that merely starts like it', () => {
    expect(DELETED_IMPORT.test("import { x } from '../../core/style-cascade-class.js';")).toBe(true);
    expect(DELETED_IMPORT.test("import { x } from '../../core/style-cascade-class-new.js';")).toBe(false);
  });
});
