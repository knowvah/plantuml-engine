/**
 * The error-pair rule of the authored style gates (sie T14): a row whose jar `.svg` is an error page is conformant
 * when we draw an error page too, with the same `(line N)`, trace and message. Error-page geometry is never compared
 * (docs/svg-conformance.md); every other row is the plain `compareSvg` count.
 *
 * Rendered as the survey renders (`scripts/svg-parity-survey.ts`): `renderSync` + `DeterministicMeasurer`, the
 * fixture's file name as `filename` (the jar's `[From <file> (line N) ]`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { setErrorPageObserver } from '../../../src/core/error/error-renderer.js';
import { compareSvg } from './compare.js';

const TEXT = /<text[^>]*>([^<]*)<\/text>/g;
const FROM_LINE = /^\[From .* \(line (\d+)\) \]$/;

export interface ErrorSignature {
  readonly line: string;
  readonly trace: readonly string[];
  readonly message: string;
}

/** An error page's `(line N)`, trace and message (every non-blank text after `[From …]`; the last is the message). */
export function errorSignature(svg: string): ErrorSignature | undefined {
  const texts = [...svg.matchAll(TEXT)].map((m) => m[1] ?? '');
  const fromIndex = texts.findIndex((t) => FROM_LINE.test(t));
  if (fromIndex === -1) return undefined;
  const line = FROM_LINE.exec(texts[fromIndex] ?? '')?.[1] ?? '';
  const rest = texts.slice(fromIndex + 1).filter((t) => t.trim() !== '');
  return { line, trace: rest.slice(0, -1), message: rest[rest.length - 1] ?? '' };
}

export interface StyleRowMeasure {
  readonly diffs: number;
  readonly errorPair: boolean;
  readonly ours: ErrorSignature | undefined;
  readonly jar: ErrorSignature | undefined;
}

/** `<dir>/<row>.puml` against `<dir>/<row>.svg` under the error-pair rule. */
export function measureStyleRow(dir: string, row: string): StyleRowMeasure {
  const jarSvg = readFileSync(join(dir, `${row}.svg`), 'utf8');
  let errorPage = false;
  setErrorPageObserver(() => {
    errorPage = true;
  });
  let oursSvg: string;
  try {
    oursSvg = renderSync(readFileSync(join(dir, `${row}.puml`), 'utf8'), {
      measurer: new DeterministicMeasurer(),
      filename: `${row}.puml`,
    });
  } finally {
    setErrorPageObserver(undefined);
  }
  const jar = errorSignature(jarSvg);
  const ours = errorPage ? errorSignature(oursSvg) : undefined;
  if (jar !== undefined && ours !== undefined && JSON.stringify(ours) === JSON.stringify(jar))
    return { diffs: 0, errorPair: true, ours, jar };
  return { diffs: compareSvg(oursSvg, jarSvg, 'deterministic').diffs.length, errorPair: false, ours, jar };
}
