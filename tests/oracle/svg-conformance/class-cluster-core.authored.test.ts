/**
 * Authored class cluster gate (#302): a class diagram's groups are drawn by core `Cluster#drawU`, its ELK groups by
 * `MyElkCluster` over the core reads, and an empty group by core `EntityImageEmptyPackage`
 * (`Cluster.java:311-412`, `MyElkCluster.java:82-175`, `EntityImageEmptyPackage.java:70-180`). Rows are exactly the
 * `.puml` files under `tests/fixtures/class-cluster-core/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`):
 *
 * - `svek-*`: every `skinparam packageStyle` value, `packageTitleAlignment` on a folder, a rectangle and a node,
 *   shadows, inline and stereotyped colours, `<style>` rules, `style strictuml`, a url, a legend, a visibility icon.
 * - `elk-*`: the same reads under `!pragma layout elk`.
 * - `leaf-*`: an empty package drawn as a leaf, with its stereotype block, legend, url, sprite and hidden forms.
 *
 * Every row renders at 0 diffs. Rendered as the survey renders (`scripts/svg-parity-survey.ts`): `renderSync` +
 * `DeterministicMeasurer` in the jar-compatible style mode, with the ELK backend from `prepareElkOnce()`.
 */
import { beforeAll, describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ElkBackend } from '../../../src/index.js';
import { renderSync } from '../../../src/index.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { compareSvg } from './compare.js';
import { prepareElkOnce } from './render-fixture-class.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/class-cluster-core');

/** The three families of rows, by file-name prefix. */
const FAMILIES = ['svek', 'elk', 'leaf'] as const;

const ROWS = readdirSync(FIXTURES)
  .filter((f) => f.endsWith('.puml'))
  .map((f) => f.slice(0, -'.puml'.length))
  .sort();

let elk: ElkBackend | undefined;

beforeAll(async () => {
  elk = await prepareElkOnce();
});

function diffCount(row: string): number {
  const jar = readFileSync(join(FIXTURES, `${row}.svg`), 'utf8');
  const ours = renderSync(
    readFileSync(join(FIXTURES, `${row}.puml`), 'utf8'),
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml', elk }),
  );
  return compareSvg(ours, jar, 'svg').diffs.length;
}

describe('class cluster authored fixtures — manifest shape', () => {
  it('every row belongs to a family and has its jar .svg', () => {
    expect(ROWS.filter((row) => !FAMILIES.some((family) => row.startsWith(`${family}-`)))).toEqual([]);
    for (const row of ROWS) expect(readFileSync(join(FIXTURES, `${row}.svg`), 'utf8')).toContain('<svg');
  });

  it.each(FAMILIES)('the %s family has rows', (family) => {
    expect(ROWS.filter((row) => row.startsWith(`${family}-`)).length).toBeGreaterThan(10);
  });
});

describe('class cluster authored fixtures — every row at 0 diffs', () => {
  for (const row of ROWS) {
    it(`${row}: 0 diffs`, () => {
      expect(diffCount(row)).toBe(0);
    });
  }
});
