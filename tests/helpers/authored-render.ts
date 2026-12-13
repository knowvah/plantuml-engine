/**
 * How an authored gate that holds rows short of 0 diffs reads its fixtures: the `.puml` files of one directory, each
 * with its jar `.svg` beside it (`scripts/oracle-render.sh`), rendered as the survey renders
 * (`scripts/svg-parity-survey.ts`): `renderSync` + `DeterministicMeasurer`. A gate whose rows are all at 0 diffs uses
 * `describeAuthoredRows` (`authored-rows.ts`) instead.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { setErrorPageObserver } from '../../src/core/error/error-renderer.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { renderSync } from '../../src/index.js';
import { compareSvg } from '../oracle/svg-conformance/compare.js';
import { invalidColours } from './svg-colour-validity.js';

/** The row names in `fixtures`: every `.puml` file without its extension, sorted. */
export function rowsOnDisk(fixtures: string): string[] {
  return readdirSync(fixtures)
    .filter((f) => f.endsWith('.puml'))
    .map((f) => f.slice(0, -'.puml'.length))
    .sort();
}

export function readJarSvg(fixtures: string, row: string): string {
  return readFileSync(join(fixtures, `${row}.svg`), 'utf8');
}

export function renderRow(fixtures: string, row: string): string {
  return renderSync(readFileSync(join(fixtures, `${row}.puml`), 'utf8'), { measurer: new DeterministicMeasurer() });
}

export interface MeasuredRow {
  readonly diffs: number;
  /** The invalid colours our render emits, and the jar's. */
  readonly ours: readonly string[];
  readonly jar: readonly string[];
}

export function measureRow(fixtures: string, row: string): MeasuredRow {
  const jar = readJarSvg(fixtures, row);
  const ours = renderRow(fixtures, row);
  return {
    diffs: compareSvg(ours, jar, 'deterministic').diffs.length,
    ours: invalidColours(ours),
    jar: invalidColours(jar),
  };
}

/** `row` rendered, and whether our error page drew (`setErrorPageObserver`, as the survey reads it). */
export function renderObserved(fixtures: string, row: string): { readonly svg: string; readonly errorPage: boolean } {
  let errorPage = false;
  setErrorPageObserver(() => {
    errorPage = true;
  });
  try {
    return { svg: renderRow(fixtures, row), errorPage };
  } finally {
    setErrorPageObserver(undefined);
  }
}
