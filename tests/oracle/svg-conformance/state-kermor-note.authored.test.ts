/**
 * Authored state kermor-note gate (ssd T12, #329 state half). Under `!pragma kermor`, a note on a group stays on the
 * group (`CommandFactoryNoteOnEntity.java:337-340` at the pin, `Entity#addNote`: TOP and BOTTOM kept, any other side
 * dropped), with no `GMN` leaf and no link; the kermor cluster lays it out (`ClusterDotStringKermor`) and
 * `Cluster#drawU` draws it before the cluster's comment (`Cluster.java:300-315`). An autarkic group draws no note
 * (`InnerStateAutonom` never reads the group's notes). Without the pragma a note on a cluster keeps its line and draws
 * freestanding (`GraphvizImageBuilder.java:259`: a group has no node to fold the opale into).
 *
 * Rows are the `kermor-note-*.puml` files under `tests/fixtures/state/` with the jar `.svg` beside them
 * (`scripts/oracle-render.sh`); each renders at 0 diffs with the jar's comment sequence (`svg-comments.ts`).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { compareSvg } from './compare.js';
import { commentMismatch, firstCommentDiff, svgComments } from './svg-comments.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/state');
const ROW_PREFIX = 'kermor-note-';

/** Rows at 0 diffs and the jar's comments (2026-12-08, ssd T12). */
const ZERO: readonly string[] = [
  'kermor-note-autarkic',
  'kermor-note-bottom',
  'kermor-note-color',
  'kermor-note-lr',
  'kermor-note-multiline',
  'kermor-note-no-pragma-top',
  'kermor-note-none',
  'kermor-note-right',
  'kermor-note-top',
  'kermor-note-top-bottom',
  'kermor-note-two-top',
];

function measure(row: string): { diffs: number; comments: number; first: string } {
  const ours = renderSync(
    readFileSync(join(FIXTURES, `${row}.puml`), 'utf8'),
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml' }),
  );
  const jar = readFileSync(join(FIXTURES, `${row}.svg`), 'utf8');
  const { diffs } = compareSvg(ours, jar, 'svg');
  const [o, j] = [svgComments(ours), svgComments(jar)];
  return {
    diffs: diffs.length,
    comments: commentMismatch(o, j),
    first: `${JSON.stringify(diffs[0] ?? null)} | ${firstCommentDiff(o, j)}`,
  };
}

describe('state kermor notes (CommandFactoryNoteOnEntity.java:337-340)', () => {
  it('rows are exactly the kermor-note .puml files on disk', () => {
    const onDisk = readdirSync(FIXTURES)
      .filter((f) => f.startsWith(ROW_PREFIX) && f.endsWith('.puml'))
      .map((f) => f.slice(0, -'.puml'.length))
      .sort();
    expect([...ZERO].sort()).toEqual(onDisk);
  });

  it.each(ZERO)('%s: 0 diffs and the jar`s comments', (row) => {
    const { diffs, comments, first } = measure(row);
    expect({ diffs, comments }, `${row}: ${first}`).toEqual({ diffs: 0, comments: 0 });
  });
});
