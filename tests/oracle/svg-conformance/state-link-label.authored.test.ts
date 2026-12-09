/**
 * Authored state link label gate (ssd T9, #254 state half): a link label is built in `CreoleMode.SIMPLE_LINE`
 * (`SvekEdge.java:299-300`, `CreoleStripeSimpleParser.java:121-139`), so a leading `** ` is bold text and never a
 * bullet. Core `SvekEdge` draws the block the DOT measured (`SvekEdge.java:1002-1005`) and its `LimitFinder` ink sizes
 * the document.
 *
 * Rows are `.puml` files under `tests/fixtures/state/` with the jar `.svg` beside them (`scripts/oracle-render.sh`);
 * each renders at 0 diffs. Rendered as `scripts/svg-parity-survey.ts` renders a row: `renderSync` +
 * `withJarCompatibleStyleInput` + `DeterministicMeasurer` + `filename: 'in.puml'`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { compareSvg } from './compare.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/state');

/** Rows at 0 diffs. */
const ZERO: readonly string[] = [
  // 2026-12-07 ssd T9: `** a ** ** b **` is one SIMPLE_LINE stripe, `a` and `b` bold.
  'link-label-simple-line',
];

function diffs(row: string): readonly unknown[] {
  const ours = renderSync(
    readFileSync(join(FIXTURES, `${row}.puml`), 'utf8'),
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml' }),
  );
  return compareSvg(ours, readFileSync(join(FIXTURES, `${row}.svg`), 'utf8'), 'deterministic').diffs;
}

describe('state link labels (SvekEdge.java:299-300)', () => {
  it.each(ZERO)('%s renders as the jar does', (row) => {
    expect(diffs(row)).toEqual([]);
  });
});
