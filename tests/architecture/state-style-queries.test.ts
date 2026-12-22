// @vitest-environment node
/**
 * Fitness test for the state engine's style layer (ssq T10, #306): every state box, composite, pseudo-state and
 * transition reads its own merged style through its entity, as upstream's images do, so the per-diagram cascade that
 * used to feed the state renderer is gone. This keeps it from coming back:
 *
 * - `src/core/style-cascade-state.ts` does not exist and nothing imports it;
 * - no `src/diagrams/state` file reads a `STATE_*_BUCKET` other than the two note buckets (D1, #304), a `state*ByStereo`
 *   map or a `graph.state*` field, except the entity-less fallbacks a hand-built record draws through (D1, #308) and
 *   the skinparams with no style.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const STATE_DIR = 'src/diagrams/state';
const DELETED_CASCADE = 'src/core/style-cascade-state.ts';

/** Notes stay on the per-diagram theme until #304 re-mirrors `EntityImageNote` (D1); a `note on link` is core's
 *  (`SvekEdge` draws it, ssd T10), so no state bucket is left for it. */
export const NOTE_BUCKETS: ReadonlySet<string> = new Set(['STATE_NOTE_BUCKET']);

/** One theme read: a state bucket constant, a `state*ByStereo` map or a `graph.state*` field. */
const THEME_READ = /\bSTATE(?:_[A-Z]+)*_BUCKET\b|\bstate\w*ByStereo\b|\bgraph\.state\w+/g;

/**
 * Every file allowed to read the per-diagram state theme, each with why. A file not listed here that reads it fails
 * the test; a file listed that no longer reads it fails too, so the list only shrinks.
 */
export const THEME_READERS: Readonly<Record<string, string>> = {
  'state-bucket-colors.ts': 'defines the bucket keys the fallbacks read',
  'state-render-colors.ts': 'the pre-ssq resolvers: the entity-less fallback',
  'state-box-style.ts': 'leaf box: the hand-built fallback (fallbackBoxStyle)',
  'state-cluster-style.ts': 'composite: the hand-built fallback (fallbackClusterStyle)',
  'state-arrow-style.ts': 'transition label leaf: the font of a leaf with no entity',
  'state-creole-opts.ts': 'hyperlink styles: the description stroke (`Entity.java:623`) and the hand-built fallback',
  'state-label-style.ts': 'stateMessageAlignment is a raw skinparam read (SkinParam#getHorizontalAlignment), no style',
};

/** `source` with block and line comments removed, so a doc comment naming a field is not a read. */
export function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

/** The theme reads of `source` outside comments, note buckets excluded. */
export function themeReadsOf(source: string): string[] {
  return (stripComments(source).match(THEME_READ) ?? []).filter((read) => !NOTE_BUCKETS.has(read));
}

function stateFiles(): string[] {
  return readdirSync(STATE_DIR).filter((name) => name.endsWith('.ts'));
}

function importsDeletedCascade(source: string): boolean {
  return /(?:from|import\()\s*['"][^'"]*style-cascade-state\.js['"]/.test(source);
}

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

describe('state style queries (ssq)', () => {
  it('src/core/style-cascade-state.ts is gone and nothing imports it', () => {
    expect(existsSync(DELETED_CASCADE)).toBe(false);
    const offenders = [...filesUnder('src'), ...filesUnder('tests'), ...filesUnder('scripts')]
      .filter((path) => path !== 'tests/architecture/state-style-queries.test.ts')
      .filter((path) => importsDeletedCascade(readFileSync(path, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('only the listed fallback modules read the per-diagram state theme', () => {
    const offenders = stateFiles()
      .filter((name) => !(name in THEME_READERS))
      .flatMap((name) => {
        const reads = themeReadsOf(readFileSync(join(STATE_DIR, name), 'utf8'));
        return reads.length === 0 ? [] : [`${name} reads ${[...new Set(reads)].join(', ')}`];
      });
    expect(offenders).toEqual([]);
  });

  it('every listed module still reads it', () => {
    const idle = Object.keys(THEME_READERS).filter(
      (name) => themeReadsOf(readFileSync(join(STATE_DIR, name), 'utf8')).length === 0,
    );
    expect(idle).toEqual([]);
  });

  it('the notes keep their bucket, and the link note left with the line core draws', () => {
    const source = stripComments(readFileSync(join(STATE_DIR, 'renderer-note.ts'), 'utf8'));
    expect(source).toContain('STATE_NOTE_BUCKET');
    expect(source).not.toContain('STATE_LINK_NOTE_BUCKET');
    expect(themeReadsOf(source)).toEqual([]);
  });

  it('the detector sees a bucket, a by-stereotype map and a graph field, and skips notes and comments', () => {
    const read = themeReadsOf(
      [
        "const a = stateBucketPaint(theme, STATE_NAME_BUCKET, 'font');",
        'const b = theme.colors.graph.stateBorderColorByStereo;',
        'const c = theme.colors.graph.stateLineThickness;',
        "const d = stateBucketPaint(theme, STATE_BUCKET, 'border');",
        "const e = stateBucketPaint(theme, STATE_NOTE_BUCKET, 'border');",
        '// STATE_BODY_BUCKET graph.stateRoundCorner',
        '/** stateFontColorByStereo */',
      ].join('\n'),
    );
    expect(read).toEqual([
      'STATE_NAME_BUCKET',
      'graph.stateBorderColorByStereo',
      'graph.stateLineThickness',
      'STATE_BUCKET',
    ]);
  });
});
