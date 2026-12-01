// @vitest-environment node
/**
 * Fitness test for the description engine's style layer (dsq T8, #307): every description leaf, port, group, header,
 * link label and cardinality reads its own merged style through its entity (or link), as upstream's images do, so the
 * per-diagram cascade that used to feed the description renderer is gone. This keeps it from coming back:
 *
 * - `src/core/style-cascade-description.ts` does not exist and nothing imports it;
 * - `descriptionCascadeArrowColor` stays declared (D4), and only `renderer-edge.ts`'s style-less link fallback reads
 *   it: the caller tier of a caller-themed `skinparam mode dark` render, which stays unannotated (D4);
 * - only the listed description modules call the theme's style helpers (`theme-element-resolve.ts`,
 *   `usymbol-resolve.ts`, `arrow-label-font.ts`), read an `elements[...]` bucket or `descriptionArrowTagCascade`: the D4
 *   caller tier, the entity-less fallback (D2), skinparam-only settings, the notes D1 leaves to #304, and the residuals
 *   the decision journal names. The list may only shrink.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DESCRIPTION_DIR = 'src/diagrams/description';
const DELETED_CASCADE = 'src/core/style-cascade-description.ts';
const RETIRED_FIELD = /\bdescriptionCascadeArrowColor\b/;
/** The field's declaration, kept with its JSDoc so `dist/*.d.ts` does not move (D4). */
const FIELD_DECLARATION_FILE = 'src/core/theme-graph-colors-c.ts';
/** Its one reader: `edgeLineColor`'s style-less fallback, which a caller theme reaches under `skinparam mode dark` (D4). */
const FIELD_READER_FILE = 'src/diagrams/description/renderer-edge.ts';

/** One theme style read: a style helper call, an element bucket (bracket or dot access), or the arrow tag cascade. */
const THEME_READ = new RegExp(
  [
    String.raw`\b(?:resolveElementPaint|stereotypePaint|stereotypeFontColor|resolveElementFontSize|resolveElementShadowing`,
    String.raw`|resolveElementLineThickness|resolveElementMinimumWidth|resolveElementRoundCorner|resolveClusterTitleAlignment`,
    String.raw`|elementGradient|textFont|stereotypeTextFont|resolveArrowLabelFont|resolveCardinalityFont`,
    String.raw`|descriptionArrowTagCascade)\b|\belements\??\.(?:\[|[A-Za-z_$])|\belements\[`,
  ].join(''),
  'g',
);

/**
 * Every description module allowed a theme style read, each with why. A module not listed that reads one fails the
 * test; a listed one that no longer reads one fails too, so the list only shrinks.
 */
export const THEME_READERS: Readonly<Record<string, string>> = {
  'renderer-entity-looks.ts': 'leaf: the entity-less fallback (legacyLeafLooks, D2)',
  'renderer-entity.ts': 'port: the D4 caller tier over the pre-dsq paints and font, and the entity-less fallback',
  'renderer-cluster.ts':
    'group: the D4 caller tier (fill, shadow), the entity-less fallback, and ELK clusters (MyElkCluster.java:93-99, #325)',
  'description-cluster-header.ts': 'group title size: the entity-less fallback for the minimum width',
  'description-entity-image.ts': 'json/map stereotype font: the entity-less fallback (FontParam.OBJECT_STEREOTYPE)',
  'description-elk-adapter.ts': 'label alignment: skinparam defaultTextAlignment (SvekEdge.java:287), no style query',
  'renderer-edge.ts':
    'link: the style-less fallback (tag tier, arrow font, cardinality font): a hand-built AST, and a caller-themed mode dark render (D4)',
  'layout.ts':
    'sizer: the entity-less fallback, the box floor and separator thickness residuals (#324), style-less link fonts',
  'link-note-block.ts': 'link note: D1, #304',
  'link-note-box.ts': 'link note: D1, #304',
  'renderer-note.ts': 'note: D1, #304',
};

/**
 * How many modules {@link THEME_READERS} may list. Lower it when a module leaves the list; raising it needs a decision
 * journal entry naming the new reader, so the list cannot grow by a one-line edit to it alone.
 */
const THEME_READER_CEILING = 11;

/** `source` with block and line comments and import statements removed, so a doc comment or an import is not a read. */
export function stripNonCode(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
    .replace(/^import[\s\S]*?;\s*$/gm, '');
}

/** The theme style reads of `source` outside comments and imports. */
export function themeReadsOf(source: string): string[] {
  return stripNonCode(source).match(THEME_READ) ?? [];
}

function descriptionFiles(): string[] {
  return readdirSync(DESCRIPTION_DIR).filter((name) => name.endsWith('.ts'));
}

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

describe('description style queries (dsq)', () => {
  it('src/core/style-cascade-description.ts is gone and nothing imports it', () => {
    expect(existsSync(DELETED_CASCADE)).toBe(false);
    const offenders = [...filesUnder('src'), ...filesUnder('tests'), ...filesUnder('scripts')]
      .filter((path) => path !== 'tests/architecture/description-style-queries.test.ts')
      .filter((path) =>
        /(?:from|import\()\s*['"][^'"]*style-cascade-description\.js['"]/.test(readFileSync(path, 'utf8')),
      );
    expect(offenders).toEqual([]);
  });

  it('only the D4 style-less link fallback reads descriptionCascadeArrowColor (it stays declared)', () => {
    const readers = filesUnder('src')
      .filter((path) => path !== FIELD_DECLARATION_FILE)
      .filter((path) => RETIRED_FIELD.test(stripNonCode(readFileSync(path, 'utf8'))));
    expect(readers).toEqual([FIELD_READER_FILE]);
    expect(readFileSync(FIELD_DECLARATION_FILE, 'utf8')).toMatch(RETIRED_FIELD);
  });

  it('only the listed modules read the theme style tiers', () => {
    const offenders = descriptionFiles()
      .filter((name) => !(name in THEME_READERS))
      .flatMap((name) => {
        const reads = themeReadsOf(readFileSync(join(DESCRIPTION_DIR, name), 'utf8'));
        return reads.length === 0 ? [] : [`${name} reads ${[...new Set(reads)].join(', ')}`];
      });
    expect(offenders).toEqual([]);
  });

  it('the allow-list stays within its ceiling', () => {
    expect(Object.keys(THEME_READERS).length).toBeLessThanOrEqual(THEME_READER_CEILING);
  });

  it('every listed module still reads them', () => {
    const missing = Object.keys(THEME_READERS).filter((name) => !existsSync(join(DESCRIPTION_DIR, name)));
    expect(missing, 'a listed module was renamed or deleted: update THEME_READERS').toEqual([]);
    const idle = Object.keys(THEME_READERS).filter(
      (name) => themeReadsOf(readFileSync(join(DESCRIPTION_DIR, name), 'utf8')).length === 0,
    );
    expect(idle).toEqual([]);
  });

  it('the detector sees a helper call, a bucket and the tag cascade, and skips comments and imports', () => {
    const reads = themeReadsOf(
      [
        "import { resolveElementPaint } from '../../core/theme.js';",
        "const a = resolveElementPaint(theme, 'component', 'border', []);",
        'const b = theme.colors.elements?.[node.symbol]?.font;',
        'const c = theme.colors.graph.descriptionArrowTagCascade;',
        'const d = theme.colors.elements.component;',
        `const u = 'http://x'; const e = textFont(theme, 'port');`,
        '// textFont(theme, symbol)',
        '/** stereotypeFontColor elements?.[x] */',
      ].join('\n'),
    );
    expect(reads).toEqual([
      'resolveElementPaint',
      'elements?.[',
      'descriptionArrowTagCascade',
      'elements.c',
      'textFont',
    ]);
  });
});
