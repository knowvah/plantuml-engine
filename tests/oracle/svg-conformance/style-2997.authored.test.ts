/**
 * Authored `style-2997` gate (sie T14, upstream #2997 / 96380842043): `Shadowing true|false|yes|no` in `<style>`
 * (`Style#getShadowing`, Style.java:116-132), non-numeric values (`ValueImpl#asDouble`), every style error at its own
 * line (`CommandStyleMultilinesCSS.java:86-98`, `PSystemCommandFactory`'s `errorLocation`/`traceUpTo`), and the
 * tolerated malformations (`RawStyleParser`). Rows are exactly the `.puml` files under `tests/fixtures/style-2997/`:
 * upstream's 24 `vega/nonreg/group2997/*.puml` under their own names, plus `probe_*` rows for what no upstream row
 * covers (Shadowing on an activity box, non-numeric values outside mindmap, an error on the first and last line of a
 * `<style>` block in chart and packet). Each has its jar `.svg` beside it (`scripts/oracle-render.sh`; upstream's
 * checked-in `.svg` are not rendered under `PLANTUML_DETERMINISTIC_TEXT`).
 *
 * - A ZERO row renders at 0 diffs, or is an error pair: both sides draw an error page with the same message, the same
 *   `(line N)` and the same trace (error-page geometry is never compared, docs/svg-conformance.md).
 * - An OPEN row's diff count never rises, and its `reason` names the task (or issue) that holds its residual.
 *
 * Measured by `style-error-pair.ts` (the survey's render options, the fixture's file name as `filename`).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { measureStyleRow } from './style-error-pair.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/style-2997');

/** Rows at 0 diffs, or an error pair. */
const ZERO: readonly string[] = [
  // 2026-11-28 sie T14: at 0 on the T13 tree. The three unclosed-<style> rows are error pairs (the refusal
  // `getSyntaxErrorMessage`, PSystemCommandFactory.java:247-257, ported by the a720bdd re-pin); the rest draw as the jar.
  'probe_activity_shadowing_0',
  'probe_activity_shadowing_3',
  'skinparam_shadowing_false',
  'skinparam_shadowing_true',
  'style_error_unclosed_style',
  'style_error_unclosed_style_class',
  'style_error_unclosed_style_typo',
  'style_linethickness_with_unit_and_dot',
  'style_shadowing_0',
  'style_shadowing_3',
  'style_tolerated_extra_brace',
  'style_tolerated_unclosed_block',
  'style_tolerated_unknown_property',
  'style_tolerated_unknown_selector',
  // 2026-11-28 sie T15: every style error at its own line, the trace cut after it (`style-command.ts#styleCutOf`;
  // CommandStyleMultilinesCSS.java:93-97, PSystemCommandFactory.java:219-246): error pairs.
  'probe_activity_linethickness_abc',
  'probe_activity_roundcorner_true',
  'probe_chart_error_first_line',
  'probe_chart_error_last_line',
  'probe_packet_error_first_line',
  'probe_packet_error_last_line',
  'style_error_brace_without_selector',
  'style_error_deep_in_block',
  'style_error_linethickness_abc',
  'style_error_missing_value',
  'style_error_property_outside_block',
  'style_error_roundcorner_true',
  'style_error_shadowing_two_dots',
  // 2026-11-28 sie T16: `Shadowing true|yes|false|no` maps to 3/0 (Style.java:116-132) and a NaN value takes the
  // reader's default (`Double.isNaN`, ValueImpl.java:197-202).
  'probe_activity_shadowing_false',
  'probe_activity_shadowing_no',
  'probe_activity_shadowing_true',
  'probe_activity_shadowing_true_uppercase',
  'probe_activity_shadowing_yes',
  'style_shadowing_false',
  'style_shadowing_no',
  'style_shadowing_true',
  'style_shadowing_true_uppercase',
  'style_shadowing_yes',
  // 2026-11-28 sie T19: a teoz link anchor's stroke is `ACTIVITYDIAG_ACTIVITY_ARROW` (Snake.java:138-139).
  'probe_sequence_anchor_activity_arrow',
];

/** Row -> the diff count it may not exceed (an error page that is not yet a pair counts its diffs), and its owner. */
const OPEN: Readonly<Record<string, { readonly maxDiffs: number; readonly reason: string }>> = {};

function rowsOnDisk(): string[] {
  return readdirSync(FIXTURES)
    .filter((f) => f.endsWith('.puml'))
    .map((f) => f.slice(0, -'.puml'.length))
    .sort();
}

function measure(row: string): { readonly diffs: number } {
  return measureStyleRow(FIXTURES, row);
}

describe('style-2997 authored fixtures — manifest shape', () => {
  it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
    const listed = [...ZERO, ...Object.keys(OPEN)].sort();
    expect(listed).toEqual(rowsOnDisk());
    expect(new Set(listed).size).toBe(listed.length);
    for (const row of listed) expect(readFileSync(join(FIXTURES, `${row}.svg`), 'utf8')).toContain('<svg');
  });

  it('every open row names the task or issue that owns it', () => {
    expect(Object.entries(OPEN).filter(([, v]) => !/\bT1[56]\b|#\d+/.test(v.reason))).toEqual([]);
  });
});

describe('style-2997 authored fixtures — zero rows', () => {
  for (const row of ZERO) {
    it(`${row}: 0 diffs or an error pair`, () => {
      expect(measure(row).diffs).toBe(0);
    });
  }
});

describe('style-2997 authored fixtures — open rows never rise', () => {
  for (const [row, { maxDiffs, reason }] of Object.entries(OPEN)) {
    it(`${row}: at most ${String(maxDiffs)} (${reason})`, () => {
      expect(measure(row).diffs).toBeLessThanOrEqual(maxDiffs);
    });
  }
});
