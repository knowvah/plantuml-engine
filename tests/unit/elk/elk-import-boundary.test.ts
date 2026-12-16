/**
 * eeb D3 as a fitness function: `src/core/elk/load-elk.ts` is the ONLY module
 * under `src/` that imports `@knowvah/elk-engine` as a value, and it reaches it
 * only through a dynamic `import()`, so the package stays out of the core
 * chunk and loads only for a diagram laid out by ELK. Type-only imports
 * (`import type`, `typeof import(...)`) are erased and are not edges. elkjs,
 * the backend elk-engine replaced (#265), is named by no `src/` code at all.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const SRC = join(REPO, 'src');
/** Any mention of the removed package outside a comment: an import, a `declare module`, a string. */
const ELKJS_NAME = /\belkjs\b/g;
/**
 * A value edge: `import … from`, a side-effect `import '…'`, `export … from`, `import(`, `require(` —
 * `typeof import(` and `import type` excluded.
 */
const ELK_ENGINE_SPECIFIER =
  /(?:\bimport\s+(?!type\b)[^;'"]*?from\s*|\bimport\s*|\bexport\s+(?!type\b)[^;'"]*?from\s*|(?<!typeof\s)\bimport\s*\(\s*|\brequire\s*\(\s*)['"]@knowvah\/elk-engine(?:\/[^'"]*)?['"]/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return name.endsWith('.ts') ? [path] : [];
  });
}

/** Comments stripped first, so a doc comment quoting an import cannot forge an edge. */
function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const SOURCES = sourceFiles(SRC).map((path) => ({
  path: relative(REPO, path).split(sep).join('/'),
  text: withoutComments(readFileSync(path, 'utf8')),
}));

function importersOf(specifier: RegExp): { path: string; matches: string[] }[] {
  return SOURCES.map(({ path, text }) => ({ path, matches: [...text.matchAll(specifier)].map((m) => m[0]) })).filter(
    ({ matches }) => matches.length > 0,
  );
}

describe('elk-engine import boundary (eeb D3)', () => {
  it('has exactly one value importer of @knowvah/elk-engine under src/, a dynamic import() in load-elk.ts', () => {
    expect(importersOf(ELK_ENGINE_SPECIFIER)).toEqual([
      { path: 'src/core/elk/load-elk.ts', matches: ["import('@knowvah/elk-engine'"] },
    ]);
  });

  it('counts a static, side-effect or re-exporting value import as an edge, and a type-only one as none', () => {
    const edges = (text: string): string[] => [...text.matchAll(ELK_ENGINE_SPECIFIER)].map((m) => m[0]);
    expect(edges("import { ElkGraphUtil } from '@knowvah/elk-engine';")).toHaveLength(1);
    expect(edges("import * as E from '@knowvah/elk-engine/dist/index.js';")).toHaveLength(1);
    expect(edges("import '@knowvah/elk-engine';")).toHaveLength(1);
    expect(edges("export { layout } from '@knowvah/elk-engine';")).toHaveLength(1);
    expect(edges("const m = require('@knowvah/elk-engine');")).toHaveLength(1);
    expect(edges("import type { ElkNode } from '@knowvah/elk-engine';")).toEqual([]);
    expect(edges("import type * as E from '@knowvah/elk-engine';")).toEqual([]);
    expect(edges("export type { ElkNode } from '@knowvah/elk-engine';")).toEqual([]);
    expect(edges("type M = typeof import('@knowvah/elk-engine');")).toEqual([]);
  });

  it('names elkjs nowhere in src/ code', () => {
    expect(importersOf(ELKJS_NAME)).toEqual([]);
  });
});
