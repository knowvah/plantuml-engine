/**
 * Upstream's `vega/python` fixtures (b066ee08c), two aspects each:
 *
 * - `preproc`: the PREPROC output, the first block's `BlockUml#getData()` lines each followed
 *   by `\n` (`SourceStringReader.java:178-184`), equals the fixture's `.preproc` exactly
 *   (`VegaChecker.java:16-29`, line endings normalised). The port's `BlockUml#data` is
 *   `BlockUmlOk.seedSource`.
 * - `svg`: our deterministic SVG equals the jar's (`vega-oracle/`, rendered by
 *   `plans/python-preprocessor-port/measurements/render-vega-oracles.mjs`). A fixture with
 *   `expected-status: 400` has a jar error page as its oracle: per docs/svg-conformance.md
 *   "Error pages" (ruling 2026-10-10) it passes when we draw our own error page (the jar's banner and
 *   geometry are never compared), and per upstream's `VegaInputFile#checkErrorExpectations`
 *   (VegaInputFile.java:597-628) the first error's `getPosition()` equals `expected-error-line` and its
 *   `getError()` equals `expected-error-message` when the front matter gives them. The stock-jar
 *   companion is upstream's own VegaTest asserting status 400 for these fixtures at the pin.
 *
 * Shrink-only ratchet (ppp D10): a `<fixture>#<aspect>` NOT on
 * `python-vega.ratchet.expected-failures.json` must pass, one ON it must still fail.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { PSystemError } from '../../../../src/core/error/PSystemError.js';
import { setErrorPageObserver } from '../../../../src/core/error/error-renderer.js';
import { buildBlockUmls } from '../../../../src/core/BlockUmlBuilder.js';
import type { Clock } from '../../../../src/core/clock.js';
import { JavaRandom } from '../../../../src/core/klimt/drawing/hand/JavaRandom.js';
import { withClock, withRandom } from '../../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../../helpers/ci-test-budgets.js';
import { listVega, vegaFileName, type VegaFixture } from '../../../helpers/python-fixtures.js';
import { compareSvg } from '../../../oracle/svg-conformance/compare.js';

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const EXPECTED_FAILURES: readonly string[] = JSON.parse(
  readFileSync(new URL('./python-vega.ratchet.expected-failures.json', import.meta.url), 'utf8'),
) as string[];

/** Why each listed case still fails: the filed issue that carries it (ppp T24 step 2). */
const REASONS: Readonly<Record<string, string>> = JSON.parse(
  readFileSync(new URL('./python-vega.ratchet.reasons.json', import.meta.url), 'utf8'),
) as Record<string, string>;

/**
 * The jar reads the wall clock, and the fixtures that use it check its shape only (`time.time() > 1700000000`,
 * `now().year > 2000`). The port's default clock is instant 0 (D6), so the ratchet fixes one in 2026
 * (2026-09-15T00:00:00Z), as `sanskrit/scripts.ratchet.test.ts` does.
 */
const RATCHET_CLOCK: Clock = { nowMillis: () => 1_789_430_400_000, zone: 'UTC' };

/**
 * The jar draws `%random` and `puml.random` from `new Random()` (`RandomFunction.java:62`); the port's default
 * source answers 0, so a fixture that needs real draws (`puml/random_range`: its EXPECT comment says the draws
 * differ from run to run and the test checks the range) gets a seeded port of `java.util.Random`. The seed is
 * arbitrary: no fixture asserts a drawn value, only its range.
 */
const RATCHET_RANDOM_SEED = 20261209;
const ratchetRandom = (): JavaRandom => new JavaRandom(RATCHET_RANDOM_SEED);

/** The jar's PREPROC output for the fixture, or the error that stopped us producing it. */
export function preprocOf(f: VegaFixture): string {
  const block = buildBlockUmls(f.source, {
    includeStore: f.includeStore,
    filename: vegaFileName(f),
    clock: RATCHET_CLOCK,
    random: ratchetRandom(),
  })[0];
  if (block === undefined || !block.ok) throw new Error(`${f.name}: preprocessing failed`);
  return block.seedSource.map((l) => `${l}\n`).join('');
}

/** The status the jar answers for the fixture (`VegaInputFile#getExpectedStatus`, `0` when absent). */
const JAR_ERROR_STATUS = 400;

function renderOf(f: VegaFixture): string {
  return renderSync(
    f.source,
    withRandom(
      withClock({ measurer: new DeterministicMeasurer(), includeStore: f.includeStore }, RATCHET_CLOCK),
      ratchetRandom(),
    ),
  );
}

export function svgDiffsOf(f: VegaFixture): unknown[] {
  return compareSvg(renderOf(f), f.oracleSvg!, 'deterministic').diffs;
}

/**
 * Differences between our error page and what upstream's own test asserts of the fixture: empty when we
 * drew an error page whose first error matches the front matter's expectations.
 */
export function errorPageDiffsOf(f: VegaFixture): string[] {
  const drawn: PSystemError[] = [];
  setErrorPageObserver((system) => drawn.push(system));
  try {
    renderOf(f);
  } finally {
    setErrorPageObserver(undefined);
  }
  const first = drawn[0]?.getFirstError();
  if (first === undefined) return ['no error page was drawn'];
  const diffs: string[] = [];
  if (f.expectedErrorLine !== undefined && first.getPosition() !== f.expectedErrorLine) {
    diffs.push(`error line ${String(first.getPosition())}, expected ${String(f.expectedErrorLine)}`);
  }
  if (f.expectedErrorMessage !== undefined && first.getError() !== f.expectedErrorMessage) {
    diffs.push(`error message '${first.getError()}', expected '${f.expectedErrorMessage}'`);
  }
  return diffs;
}

const svgDiffs = (f: VegaFixture): unknown[] =>
  f.expectedStatus === JAR_ERROR_STATUS ? errorPageDiffsOf(f) : svgDiffsOf(f);

/** Every `(fixture, aspect)` with an oracle, named `<fixture>#<aspect>`. */
export function vegaCases(): { key: string; check: () => boolean; assert: () => void }[] {
  return listVega().flatMap((f) => [
    ...(f.preproc !== undefined && f.outputs.includes('preproc')
      ? [
          {
            key: `${f.name}#preproc`,
            check: () => preprocOf(f) === f.preproc,
            assert: () => expect(preprocOf(f)).toBe(f.preproc),
          },
        ]
      : []),
    ...(f.oracleSvg !== undefined
      ? [
          {
            key: `${f.name}#svg`,
            check: () => svgDiffs(f).length === 0,
            assert: () => expect(svgDiffs(f)).toEqual([]),
          },
        ]
      : []),
  ]);
}

/** The cases this ratchet runs today; fewer means the fixtures or their oracles went missing and rows vanished silently. */
const MIN_CASES = 512;
/** The expected-failure list may only shrink: lower this with it, never raise it (ppp D10). */
const MAX_EXPECTED_FAILURES = 1;

const cases = vegaCases();

describe('vega/python ratchet', () => {
  it('runs every case it ran when it was written', () => {
    expect(cases.length).toBeGreaterThanOrEqual(MIN_CASES);
  });

  it('the expected-failure list has not grown past its ceiling', () => {
    expect(EXPECTED_FAILURES.length).toBeLessThanOrEqual(MAX_EXPECTED_FAILURES);
  });

  it('the expected-failure list is sorted and names only existing cases', () => {
    const keys = new Set(cases.map((c) => c.key));
    expect(EXPECTED_FAILURES.filter((k) => !keys.has(k))).toEqual([]);
    expect([...EXPECTED_FAILURES].sort()).toEqual(EXPECTED_FAILURES);
  });

  it('every listed case cites the filed issue that carries it, and only listed cases have a reason', () => {
    expect(EXPECTED_FAILURES.filter((k) => !/^#\d+: /.test(REASONS[k] ?? ''))).toEqual([]);
    expect(Object.keys(REASONS).filter((k) => !EXPECTED_FAILURES.includes(k))).toEqual([]);
  });

  it.each(cases.map((c) => [c.key, c] as const))('%s', (key, c) => {
    if (EXPECTED_FAILURES.includes(key)) {
      // the check runs bare: a listed case that now throws fails here, instead of passing as the diff it was listed for
      expect(c.check(), `${key} now passes: remove it from the expected-failure list`).toBe(false);
    } else {
      c.assert();
    }
  });
});
