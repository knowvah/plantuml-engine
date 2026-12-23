/**
 * The harness of an authored description gate: the rows are the `.puml` files of one fixtures directory, each with its
 * jar `.svg` beside it (`scripts/oracle-render.sh`), and each must draw with 0 `compareSvg` diffs and the jar's
 * comments. Shared by `description-svek-driver`, `component-node-label` and `description-label-members`.
 */
import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

import { withJarCompatibleStyleInput } from '../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { renderPagesSync, renderSync, type RenderOptions } from '../../src/index.js';
import { compareSvg } from '../oracle/svg-conformance/compare.js';
import { commentMismatch, firstCommentDiff, svgComments } from '../oracle/svg-conformance/svg-comments.js';
import { CI_RENDER_BUDGET_MS } from './ci-test-budgets.js';

/** What one gate is made of. */
export interface AuthoredRows {
  /** The `describe` title. */
  readonly title: string;
  /** The absolute directory of the `.puml` and `.svg` pairs. */
  readonly fixtures: string;
  /** Every row: the file name without its extension, each listed once. */
  readonly rows: readonly string[];
  /** The render options of a row beyond the deterministic measurer; read per row, as a backend may load late. */
  readonly options?: () => RenderOptions;
}

const LATER_PAGE = /\.page\d+$/;

function sourceOf(fixtures: string, row: string): string {
  return readFileSync(join(fixtures, `${row}.puml`), 'utf8');
}

function optionsOf(options: AuthoredRows['options']): RenderOptions {
  return withJarCompatibleStyleInput({
    measurer: new DeterministicMeasurer(),
    filename: 'in.puml',
    ...options?.(),
  });
}

function expectJarDrawing(ours: string, jarFile: string): void {
  const jar = readFileSync(jarFile, 'utf8');
  const { diffs } = compareSvg(ours, jar, 'svg');
  const [oursComments, jarComments] = [svgComments(ours), svgComments(jar)];
  // Soft, and named: each page of a document reports its own.
  expect
    .soft(
      { diffs: diffs.length, comments: commentMismatch(oursComments, jarComments) },
      `${basename(jarFile)}: ${JSON.stringify(diffs[0] ?? null)} | ${firstCommentDiff(oursComments, jarComments)}`,
    )
    .toEqual({ diffs: 0, comments: 0 });
}

/**
 * {@link describeAuthoredRows} for documents with `newpage`, whose first page alone the jar's command line writes. Page N
 * of `<row>.puml` is drawn against `<row>.pageN.svg`, the jar's drawing of `<row>.pageN.puml`: that page alone, on the
 * same source lines. `rows` maps each document to its number of pages.
 */
export function describeAuthoredPages({
  title,
  fixtures,
  rows,
  options,
}: Omit<AuthoredRows, 'rows'> & { readonly rows: Readonly<Record<string, number>> }): void {
  vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });
  const jarNameOf = (row: string, page: number): string => (page === 0 ? row : `${row}.page${page + 1}`);
  describe(title, () => {
    it('rows are exactly the documents on disk, each page with its jar .svg', () => {
      const onDisk = readdirSync(fixtures)
        .filter((f) => f.endsWith('.svg'))
        .map((f) => f.slice(0, -'.svg'.length));
      expect(onDisk.filter((name) => !LATER_PAGE.test(name)).sort()).toEqual(Object.keys(rows).sort());
      const pages = Object.entries(rows).flatMap(([row, count]) =>
        Array.from({ length: count }, (_, page) => jarNameOf(row, page)),
      );
      expect(onDisk.sort()).toEqual(pages.sort());
    });

    it.each(Object.entries(rows))("%s: each of its %i pages has 0 diffs and the jar's comments", (row, count) => {
      const pages = renderPagesSync(sourceOf(fixtures, row), optionsOf(options));
      expect(pages).toHaveLength(count);
      pages.forEach((ours, page) => expectJarDrawing(ours, join(fixtures, `${jarNameOf(row, page)}.svg`)));
    });
  });
}

/** Registers the rows-on-disk test and one drawing test per row. */
export function describeAuthoredRows({ title, fixtures, rows, options }: AuthoredRows): void {
  vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });
  describe(title, () => {
    it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
      const onDisk = readdirSync(fixtures)
        .filter((f) => f.endsWith('.puml'))
        .map((f) => f.slice(0, -'.puml'.length))
        .sort();
      expect([...rows].sort()).toEqual(onDisk);
      expect(rows.filter((row) => !existsSync(join(fixtures, `${row}.svg`)))).toEqual([]);
    });

    it.each(rows)("%s: 0 diffs and the jar's comments", (row) => {
      expectJarDrawing(renderSync(sourceOf(fixtures, row), optionsOf(options)), join(fixtures, `${row}.svg`));
    });
  });
}
