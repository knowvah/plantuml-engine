// @vitest-environment node
/**
 * The v1.0 final check (#136): the committed list of rows that are neither conformant nor accepted says what the
 * committed measurements say, and may only shrink. v1.0 is due when it is empty.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { factoryProblems, KNOWN_FACTORIES } from '../../../scripts/lib/known-factories.js';
import { pinProblems, summarize } from '../../../scripts/lib/v1-final-check.js';
import {
  allRows,
  loadEvidence,
  loadPin,
  registeredPlugins,
  V1_REPORT_PATH,
} from '../../../scripts/lib/v1-final-check-inputs.js';
import { renderV1Report } from '../../../scripts/lib/v1-final-check-report.js';
import { CI_RENDER_BUDGET_MS } from '../../helpers/ci-test-budgets.js';
import { diffsBeyond } from './accepted-structure.js';

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const pin = loadPin();
const summary = summarize(allRows(), loadEvidence(pin.verified));

describe('v1.0 final check', () => {
  it('has a plugin or a ruling for every factory that upstream registers', () => {
    expect(factoryProblems(KNOWN_FACTORIES, registeredPlugins())).toEqual([]);
  });

  it('lists every open row, and no closed one', () => {
    expect(pinProblems(Object.keys(summary.open), Object.keys(pin.open))).toEqual([]);
  });

  it('holds the counts and the reasons of today (`npm run v1:check`)', () => {
    expect({ counts: pin.counts, open: pin.open }).toEqual(summary);
  });

  it('is what docs/v1-final-check.md shows', () => {
    expect(readFileSync(V1_REPORT_PATH, 'utf8')).toBe(renderV1Report(pin));
  });

  it.each(Object.entries(pin.verified))('%s differs by the ruling alone (%s)', (id, ruling) => {
    expect(diffsBeyond(ruling, id)).toEqual([]);
  });
});
