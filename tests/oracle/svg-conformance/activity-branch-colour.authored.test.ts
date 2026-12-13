/**
 * Authored branch arrow colour gate (ewc, issue #230): the colour in a branch's own parens, `else (-[#red]-> no)` or
 * `elseif (y?) then (-[#red]-> yes)`, colours the connection from the condition to that branch. Upstream answers it in
 * `Branch#getInColor` (`Branch.java:163-175`), read by `FtileIfWithLinks.java:97`, `FtileIfLongHorizontal.java:211,245`
 * and `FtileIfLongVertical.java:178`. Rows are exactly the `.puml` files under `tests/fixtures/activity-branch-colour/`,
 * each with its jar `.svg` beside it (`scripts/oracle-render.sh`).
 *
 * - A ZERO row renders at 0 diffs.
 * - An OPEN row sits at exactly its diff count: more is a regression, fewer means a fix landed and the row must move.
 *   Its `reason` names the issue that holds the residual.
 * - A NEUTRAL row's colour is unknown: the jar draws an error page carrying `jar`, and we draw `UNKNOWN_COLOR_NEUTRAL`
 *   at the site (2026-11-04 ruling, #143). No diff count is asserted, because the jar's error page is not compared. Our
 *   drawing must equal that of its `twin`, the same source with a colour that parses, but for the colour itself.
 */
import { describe, it, expect } from 'vitest';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { UNKNOWN_COLOR_NEUTRAL } from '../../../src/core/klimt/color/HColorSet.js';
import { measureRow, readJarSvg, renderObserved, renderRow, rowsOnDisk } from '../../helpers/authored-render.js';
import { invalidColours } from '../../helpers/svg-colour-validity.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/activity-branch-colour');

/** Rows at 0 diffs. */
const ZERO: readonly string[] = [
  // 2026-12-13 ewc T1: guards, already at 0 on `4785583f6`.
  // `FtileIfDown` never reads the parens' colour: `ConnectionIn` takes `thenBlock.getInLinkRendering()`
  // (`FtileIfDown.java:135`).
  'down-else-empty',
  'down-else-main',
  'down-else-stop',
  'down-then-empty',
  // `CommandIf2`'s `then (...)` is text only (`CommandIf2.java:89,160`).
  'then-color',
  // An empty branch answers its out-link colour ahead of the parens' one (`Branch.java:164-165`).
  'both-empty',
  'both-empty-trailing',
  'v-elseif-empty',
  // An `elseif` sets the closed branch's `special` alone, so its trailing arrow never colours the connection in
  // (`InstructionIf.java:183`, against `:172,197`).
  'v-elseif-empty-mid',
  // `ConnectionLastElse` takes `topInColor`, never the else branch's colour (`FtileIfLongVertical.java:200`).
  'v-else',
  // `ConnectionVerticalIn` is no `ConnectionTranslatable`, so nothing is drawn across lanes (`ConnectionCross.java:50`).
  'v-lanes',
  // The horizontal `elseif` chain reads all three steps (`FtileIfLongHorizontal.java:211,245`).
  'h-elseif',
  // 2026-12-13 ewc T2: the two-branch else connection reads the parens' colour (`FtileIfWithLinks.java:97`,
  // `Branch.java:167-168`), over the branch's first arrow (`first-arrow`, `first-arrow-label`).
  'both-stop',
  'dashed',
  'else-break',
  'empty-diamond',
  'first-arrow',
  'first-arrow-label',
  'fork',
  'hline',
  'inside-diamond',
  'lanes',
  'lanes-back',
  'nested',
  'note',
  'out-arrow',
  'rainbow',
  'red-dashed',
  'separation',
  'while',
  // 2026-12-13 ewc T3: the vertical connections read it too (`FtileIfLongVertical.java:178-180`).
  'v-elseif',
  'v-elseif-first-arrow',
  'v-elseif-empty-trailing',
];

interface OpenRow {
  /** The exact diff count. */
  readonly diffs: number;
  readonly reason: string;
}

/** Row -> its diff count, and the issue that holds its residual. */
const OPEN: Readonly<Record<string, OpenRow>> = {
  // 2026-12-13 ewc T1: measured on `4785583f6`.
  // T2 coloured its connection (12 diffs before): the rest is the blank label.
  'no-label': { diffs: 8, reason: '#353: empty parens draw a blank label (CommandBackward3.java:155-165)' },
  // 2026-12-13 ewc review: the arrow before the `if`, `topInColor`, colours the last-else connection
  // (`FtileIfLongVertical.java:195-200`). Not `Branch#getInColor`, but the same drawing as the `v-*` rows.
  'v-top-in': { diffs: 5, reason: '#355: the last-else connection takes topInColor (FtileIfLongVertical.java:200)' },
};

interface NeutralRow {
  /** The message the jar's error page carries. */
  readonly jar: string;
  /** The row that differs only in writing `twinColour`, as we draw it, where this one has an unknown colour. */
  readonly twin: string;
  readonly twinColour: string;
}

/** Row -> the jar's error message (`HtmlColorAndStyle.java:101`), and its twin. */
const NEUTRAL: Readonly<Record<string, NeutralRow>> = {
  'v-elseif-unknown': { jar: 'No such color', twin: 'v-elseif', twinColour: '#F00' },
};

describe('activity-branch-colour authored fixtures — manifest shape', () => {
  it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
    const listed = [...ZERO, ...Object.keys(OPEN), ...Object.keys(NEUTRAL)].sort();
    expect(listed).toEqual(rowsOnDisk(FIXTURES));
    for (const row of listed) expect(readJarSvg(FIXTURES, row), row).toContain('<svg');
  });

  it('every open row names its issue', () => {
    expect(Object.entries(OPEN).filter(([, v]) => !/#\d+/.test(v.reason))).toEqual([]);
  });
});

describe('activity-branch-colour authored fixtures — zero rows', () => {
  it.each(ZERO)('%s: 0 diffs, and no invalid colour on either side', (row) => {
    expect(measureRow(FIXTURES, row)).toEqual({ diffs: 0, ours: [], jar: [] });
  });
});

describe('activity-branch-colour authored fixtures — open rows hold their count', () => {
  it.each(Object.entries(OPEN))('%s: exactly its recorded diffs', (row, { diffs, reason }) => {
    const m = measureRow(FIXTURES, row);
    expect({ ours: m.ours, jar: m.jar }).toEqual({ ours: [], jar: [] });
    expect(m.diffs, `${row} (${reason}): more is a regression; fewer, move it to ZERO or lower its count`).toBe(diffs);
  });
});

describe('activity-branch-colour authored fixtures — neutral rows (the jar errors, we draw neutral grey)', () => {
  it.each(Object.entries(NEUTRAL))(
    '%s: the jar errors, ours draws the neutral where its twin has a colour',
    (row, v) => {
      expect(readJarSvg(FIXTURES, row)).toContain(v.jar);
      const { svg, errorPage } = renderObserved(FIXTURES, row);
      expect(errorPage, `${row}: ours drew an error page`).toBe(false);
      expect(invalidColours(svg)).toEqual([]);
      expect(svg).toContain(UNKNOWN_COLOR_NEUTRAL);
      expect(svg.replaceAll(UNKNOWN_COLOR_NEUTRAL, v.twinColour)).toBe(renderRow(FIXTURES, v.twin));
    },
  );
});
