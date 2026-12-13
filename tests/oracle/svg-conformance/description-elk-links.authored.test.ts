/**
 * Authored description-elk-links gate (dsd, issue #335): what a description link draws under `!pragma layout elk`,
 * read off the core link as `CucaDiagramFileMakerElk.java:190-278` and `MyElkEdge.java:140-210` read it: the
 * label and quantifier texts `Labels` settles on, the link's colours and strokes, its visibility icon and its note.
 *
 * Rows are the `.puml` files under `tests/fixtures/description-elk-links/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). A ZERO row has 0 `compareSvg` diffs and the jar's comments (`svg-comments.ts`).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import type { ElkBackend } from '../../../src/index.js';
import { renderSync } from '../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../helpers/ci-test-budgets.js';
import { compareSvg } from './compare.js';
import { prepareElkOnce } from './render-fixture-class.js';
import { commentMismatch, firstCommentDiff, svgComments } from './svg-comments.js';

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/description-elk-links');

/** Rows with 0 diffs and the jar's comments, all 2026-12-13. */
const ZERO: readonly string[] = [
  // `Labels` settles `"1" (x) "n"` and `(y) "n"` once, for svek and for the ELK maker (`Labels.java:78-103`).
  'elk-link-quantifiers',
  // `Link#getColors()`: `#red;line.dashed`, `;line.bold`, a bracket's colours (`MyElkEdge.java:159-180`).
  'elk-link-colours',
  // A `note on link` merged into the label (`CucaDiagramFileMakerElk.java:231-247`).
  'elk-link-note',
  'elk-link-note-sides',
  // The visibility icon left of the label (`CucaDiagramFileMakerElk.java:173-184`).
  'elk-link-visibility',
];

let elk: ElkBackend | undefined;

beforeAll(async () => {
  elk = await prepareElkOnce();
});

describe('description-elk-links authored fixtures', () => {
  it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
    const onDisk = readdirSync(FIXTURES)
      .filter((f) => f.endsWith('.puml'))
      .map((f) => f.slice(0, -'.puml'.length))
      .sort();
    expect([...ZERO].sort()).toEqual(onDisk);
    expect(ZERO.filter((row) => !existsSync(join(FIXTURES, `${row}.svg`)))).toEqual([]);
  });

  it.each(ZERO)("%s: 0 diffs and the jar's comments", (row) => {
    const ours = renderSync(
      readFileSync(join(FIXTURES, `${row}.puml`), 'utf8'),
      withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml', elk }),
    );
    const jar = readFileSync(join(FIXTURES, `${row}.svg`), 'utf8');
    const { diffs } = compareSvg(ours, jar, 'svg');
    const [oursComments, jarComments] = [svgComments(ours), svgComments(jar)];
    expect(
      { diffs: diffs.length, comments: commentMismatch(oursComments, jarComments) },
      `${JSON.stringify(diffs[0] ?? null)} | ${firstCommentDiff(oursComments, jarComments)}`,
    ).toEqual({ diffs: 0, comments: 0 });
  });
});
