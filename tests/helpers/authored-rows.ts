/**
 * The harness of an authored description gate: the rows are the `.puml` files of one fixtures directory, each with its
 * jar `.svg` beside it (`scripts/oracle-render.sh`), and each must draw with 0 `compareSvg` diffs and the jar's
 * comments. Shared by `description-svek-driver`, `component-node-label` and `description-label-members`.
 */
import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { withJarCompatibleStyleInput } from '../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { renderSync, type RenderOptions } from '../../src/index.js';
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
      const ours = renderSync(
        readFileSync(join(fixtures, `${row}.puml`), 'utf8'),
        withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml', ...options?.() }),
      );
      const jar = readFileSync(join(fixtures, `${row}.svg`), 'utf8');
      const { diffs } = compareSvg(ours, jar, 'svg');
      const [oursComments, jarComments] = [svgComments(ours), svgComments(jar)];
      expect(
        { diffs: diffs.length, comments: commentMismatch(oursComments, jarComments) },
        `${JSON.stringify(diffs[0] ?? null)} | ${firstCommentDiff(oursComments, jarComments)}`,
      ).toEqual({ diffs: 0, comments: 0 });
    });
  });
}
