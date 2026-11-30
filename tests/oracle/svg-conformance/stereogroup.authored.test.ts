/**
 * Authored `stereogroup` gate (sie T18, issues #221 and #245): a command's trailing `<<...>>` group read whole by the
 * core `Stereogroup` (`Stereogroup.java:163-213`): `<<#back>>`, `<<##line>>`, `<<###text>>` and the inner
 * `Prop:value;` list parsed as a style and applied with `Colors#applyStyle` (`Colors.java:221-236`), which ALWAYS
 * adds BACK, LINE, ARROW and TEXT (an absent property is `ValueNull`, whose colour is black, `ValueNull.java:87-89`).
 * Rows are exactly the `.puml` files under `tests/fixtures/stereogroup/`: upstream's
 * `vega/nonreg/stereogroup/inline-semicolon-property-list.puml` under its own name, plus `probe_*` rows for what it
 * does not cover (one per inner-list property, the three label forms, two groups, and the group on an `if`, `elseif`,
 * `repeat`, `backward`, `fork`, `while`, `switch`, `start`/`stop` and a multi-line action). Each has its jar `.svg`
 * beside it (`scripts/oracle-render.sh`).
 *
 * - A ZERO row renders at 0 diffs, or is an error pair (error-page geometry is never compared).
 * - An OPEN row's diff count never rises, and its `reason` names the mechanism that holds its residual.
 *
 * Measured by `style-error-pair.ts` (the survey's render options, the fixture's file name as `filename`).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { measureStyleRow } from './style-error-pair.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/stereogroup');

/** Rows at 0 diffs, or an error pair. */
const ZERO: readonly string[] = [
  'inline-semicolon-property-list',
  'probe_action_BackGroundColor',
  'probe_action_FontColor',
  'probe_action_FontSize',
  'probe_action_FontStyle',
  'probe_action_LineColor',
  'probe_action_LineThickness',
  'probe_backward_inner',
  'probe_elseif_inner',
  'probe_fork_inner',
  'probe_fork_label',
  'probe_gradient',
  'probe_if_inner',
  'probe_if_label',
  'probe_label_back',
  'probe_label_line',
  'probe_label_text',
  'probe_multiline_inner',
  'probe_repeat_inner',
  'probe_start_stop_inner',
  'probe_switch_inner',
  'probe_two_groups',
  'probe_while_inner',
  // 2026-11-28 sie T18 (orchestrator probe): a style list with no BackGroundColor on `if` and `fork` fills black,
  // as the jar (`Colors#applyStyle` always adds BACK, Colors.java:221-236; ValueNull.java:87-89).
  'probe_if_fork_backless_inner',
];

/** Row -> the diff count it may not exceed, and the mechanism that holds it. */
const OPEN: Readonly<Record<string, { readonly maxDiffs: number; readonly reason: string }>> = {
  // `<<#zzblue>>`: `Colors.parse` reads a bare label with the throwing `HColorSet#getColor` (Colors.java:103), and
  // `SingleLineCommand2.java:178-180` answers `badColor()`, an error page. We paint the unknown colour neutral grey by
  // the maintainer's 2026-11-04 ruling (DIVERGENCES.md "We draw where the jar errors", `colorOrNeutral`): residual.
  probe_label_automatic: {
    maxDiffs: 9,
    reason:
      'residual: the jar crashes (UnsupportedOperationException: HColorAutomagic) on `<<#automatic>>`; we draw, as the pre-T18 reader did',
  },
  probe_label_scheme: {
    maxDiffs: 28,
    reason:
      'residual: both error (`ColorType.?PINK`, Colors.java:103-112); ours words it shorter and reports the last line, not the command (error-page ruling 2026-10-10)',
  },
  probe_unknown_color: {
    maxDiffs: 37,
    reason:
      'residual: the jar errors "No such color" (Colors.java:103, SingleLineCommand2.java:178-180); we draw (ruling 2026-11-04)',
  },
};

function rowsOnDisk(): string[] {
  return readdirSync(FIXTURES)
    .filter((f) => f.endsWith('.puml'))
    .map((f) => f.slice(0, -'.puml'.length))
    .sort();
}

function measure(row: string): { readonly diffs: number } {
  return measureStyleRow(FIXTURES, row);
}

describe('stereogroup authored fixtures — manifest shape', () => {
  it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
    const listed = [...ZERO, ...Object.keys(OPEN)].sort();
    expect(listed).toEqual(rowsOnDisk());
    expect(new Set(listed).size).toBe(listed.length);
    for (const row of listed) expect(readFileSync(join(FIXTURES, `${row}.svg`), 'utf8')).toContain('<svg');
  });

  it('every open row states its mechanism (#221, #245 or residual)', () => {
    expect(Object.entries(OPEN).filter(([, v]) => !/#221|#245|\bresidual\b/.test(v.reason))).toEqual([]);
  });
});

describe('stereogroup authored fixtures — zero rows', () => {
  for (const row of ZERO) {
    it(`${row}: 0 diffs or an error pair`, () => {
      expect(measure(row).diffs).toBe(0);
    });
  }
});

describe('stereogroup authored fixtures — open rows never rise', () => {
  for (const [row, { maxDiffs, reason }] of Object.entries(OPEN)) {
    it(`${row}: at most ${String(maxDiffs)} (${reason})`, () => {
      expect(measure(row).diffs).toBeLessThanOrEqual(maxDiffs);
    });
  }
});
