/**
 * Authored swimlane keyword gate (swk, issue #231): `swimlane [#colour] NAME [as LABEL]` (`CommandSwimlane2`), and the
 * lines of the `|...|` form (`CommandSwimlane`) that shared its defects. Both end in `ActivityDiagram3#swimlane`
 * (`CommandSwimlane.java:101`, `CommandSwimlane2.java:108`). Rows are exactly the `.puml` files under
 * `tests/fixtures/activity-swimlane-keyword/`, each with its jar `.svg` beside it (`scripts/oracle-render.sh`).
 *
 * - A ZERO row renders at 0 diffs.
 * - An ERROR row is refused on both sides: the jar's page carries `jar`, and our error page carries `ours`.
 * - An OPEN row sits at exactly its diff count: more is a regression, fewer means a fix landed and the row must move.
 *   Its `reason` names the issue that holds the residual.
 * - A NEUTRAL row's colour is unknown: the jar draws an error page carrying `jar`, and we draw `UNKNOWN_COLOR_NEUTRAL`
 *   at the site (2026-11-04 ruling, #143). No diff count is asserted, because the jar's error page is not compared.
 *
 * Never re-render a committed error page: its banner changes between runs (`PSystemError.java:248,254-266`: the message that
 * `MessageSelector.selectNow` picks), so an OPEN row that compares against one would move.
 */
import { describe, it, expect } from 'vitest';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { UNKNOWN_COLOR_NEUTRAL } from '../../../src/core/klimt/color/HColorSet.js';
import { SWIMLANE_AT_START_MESSAGE } from '../../../src/diagrams/activity/swimlane-strategy.js';
import { measureRow, readJarSvg, renderObserved, rowsOnDisk } from '../../helpers/authored-render.js';
import { invalidColours } from '../../helpers/svg-colour-validity.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/activity-swimlane-keyword');

const NO_SUCH_COLOR = 'No such color';
const SYNTAX_ERROR = 'Syntax Error?';

/** Rows at 0 diffs. */
const ZERO: readonly string[] = [
  // 2026-12-13 swk T1: guards of the `|...|` form, already at 0 on `f0e54e60d`.
  'pipe-colour-name',
  'pipe-gradient',
  // 2026-12-13 swk T2: the pipe form's colour leaf, its `;`, and `\n` in a name.
  'pipe-gradient-pipe',
  'pipe-name-semicolon',
  'pipe-newline',
  'pipe-semicolon',
  // 2026-12-13 swk T3: `CommandSwimlane2`.
  'colour',
  'colour-gradient',
  'colour-gradient-pipe',
  'colour-hex',
  'colour-kept',
  'colour-later',
  'colour-nospace',
  'colour-only-valid',
  'in-fork',
  'in-if',
  'in-note',
  'in-repeat',
  'in-while',
  'indented',
  'label',
  'label-changed',
  'label-colour',
  'label-creole',
  'label-double-backslash',
  'label-hash',
  'label-kept',
  'label-missing',
  'label-newline',
  'label-newline-colour',
  'label-semicolon',
  'label-twice',
  'label-upper-as',
  'late-arrow',
  'mixed',
  'mixed-colour',
  'mixed-label',
  'name-case',
  'name-colon',
  'name-inner-spaces',
  'name-keyword',
  'name-newline',
  'name-newline-again',
  'name-newline-label',
  'name-quoted',
  'name-semicolon',
  'name-spaces',
  'name-unicode',
  'one',
  'one-trailing-colour',
  'one-trailing-unknown',
  'styled',
  'three-colours',
  'three-empty-tail',
  'three-head',
  'title',
  'trailing-colour-two',
  'two',
  'upper',
  'variable',
  // 2026-12-13 swk review: which characters are blanks (`Pattern2.java:56`), and lanes named after `Object.prototype`.
  'blank-em-space-as',
  'blank-em-space-colour',
  'blank-nbsp',
  'blank-runs',
  'name-prototype',
  'pipe-name-prototype',
];

interface ErrorRow {
  /** The message on the jar's error page. */
  readonly jar: string;
  /** The message on ours. */
  readonly ours: string;
}

const SYNTAX_ROW: ErrorRow = { jar: SYNTAX_ERROR, ours: SYNTAX_ERROR };

/** Row -> the message on each error page. */
const ERROR: Readonly<Record<string, ErrorRow>> = {
  // A lane after an instruction (`ActivityDiagram3.java:88-93`). The parser refuses it with the jar's message (held in
  // `swk-swimlane-dispatch.test.ts`). Activity numbers a refusal one line lower than the jar, so with one instruction
  // before the lane the sequence engine's refusal ties with it and owns our page.
  late: { jar: SWIMLANE_AT_START_MESSAGE, ours: SYNTAX_ERROR },
  // The colour throws before the lane is refused (`CommandSwimlane2.java:105`).
  'late-unknown': { jar: NO_SUCH_COLOR, ours: SYNTAX_ERROR },
  'name-glued': SYNTAX_ROW,
  'name-none': SYNTAX_ROW,
  'name-pipe': SYNTAX_ROW,
  // 2026-12-13 swk review: U+2003 is no blank in `[%s]`, and a `;` does not rescue a line no lane pattern takes.
  'blank-em-space': SYNTAX_ROW,
  'name-pipe-semicolon': SYNTAX_ROW,
  'pipe-four-semicolon': SYNTAX_ROW,
  // 2026-12-13 swk T2: `COLOR_REGEXP` takes none of the three (`ColorParser.java:43,100-102`). We drew a lane.
  'pipe-colour-part2': SYNTAX_ROW,
  'pipe-colour-short': SYNTAX_ROW,
  'pipe-colour-words': SYNTAX_ROW,
};

interface OpenRow {
  /** The exact diff count. */
  readonly diffs: number;
  readonly reason: string;
}

/** Row -> its diff count, and the issue that holds its residual. The `|...|` form has all five: that was measured once,
 *  in `plans/swimlane-keyword/measurements/separable/`, and no gate holds those sources. */
const OPEN: Readonly<Record<string, OpenRow>> = {
  // 2026-12-13 swk T3: error pages until the command was ported.
  alone: { diffs: 4, reason: '#358: a lane with no instruction draws a 0 by 0 page (InstructionList.java:135-142)' },
  'alone-two': { diffs: 5, reason: '#358: so do two, where the jar draws the empty lanes (Swimlanes.java:319-357)' },
  'in-partition': {
    diffs: 3,
    reason: '#357: a root partition is drawn in the special lane too (Swimlanes.java:329-344)',
  },
  'in-switch': {
    diffs: 3,
    reason: '#357: so are the case boxes of a root switch (FtileSwitchWithDiamonds.java:136-138)',
  },
  'label-align': { diffs: 1, reason: '#359: `\\r` right-aligns the title (Display.java:293-303,649-650)' },
};

interface NeutralRow {
  /** The message the jar's error page carries. */
  readonly jar: string;
  /** Set when the colour has no site to show on: the reason. The row then asserts only that we draw. */
  readonly unseen?: string;
}

/** Row -> the jar's error message (`HtmlColorAndStyle.java:101`). */
const NEUTRAL: Readonly<Record<string, NeutralRow>> = {
  'one-unknown': {
    jar: NO_SUCH_COLOR,
    unseen: 'one lane draws no lane: `swimlanes().size() > 1` gates `drawWhenSwimlanes` (`Swimlanes.java:254-261`)',
  },
  'two-unknown': { jar: NO_SUCH_COLOR },
  // `#red|L` and the name `1`: the colour takes all it can and leaves the name one character.
  'colour-pipe-name': { jar: NO_SUCH_COLOR },
  // `swimlane #red` is colour `#re` and name `d`. The same throw; the page then reports the message of another type.
  'colour-only': { jar: SYNTAX_ERROR },
};

describe('activity-swimlane-keyword authored fixtures — manifest shape', () => {
  it('rows are exactly the .puml files on disk, each listed once, each with its jar .svg', () => {
    const listed = [...ZERO, ...Object.keys(ERROR), ...Object.keys(OPEN), ...Object.keys(NEUTRAL)].sort();
    expect(listed).toEqual(rowsOnDisk(FIXTURES));
    for (const row of listed) expect(readJarSvg(FIXTURES, row), row).toContain('<svg');
  });

  it('every open row names its issue', () => {
    expect(Object.entries(OPEN).filter(([, v]) => !/#\d+/.test(v.reason))).toEqual([]);
  });
});

describe('activity-swimlane-keyword authored fixtures — zero rows', () => {
  it.each(ZERO)('%s: 0 diffs, and no invalid colour on either side', (row) => {
    expect(measureRow(FIXTURES, row)).toEqual({ diffs: 0, ours: [], jar: [] });
  });
});

describe('activity-swimlane-keyword authored fixtures — error rows (refused on both sides)', () => {
  it.each(Object.entries(ERROR))('%s: the jar errors, and our error page draws', (row, { jar, ours }) => {
    expect(readJarSvg(FIXTURES, row)).toContain(jar);
    const { svg, errorPage } = renderObserved(FIXTURES, row);
    expect(errorPage).toBe(true);
    expect(svg).toContain(ours);
  });
});

describe('activity-swimlane-keyword authored fixtures — open rows hold their count', () => {
  it.each(Object.entries(OPEN))('%s: exactly its recorded diffs', (row, { diffs, reason }) => {
    const m = measureRow(FIXTURES, row);
    expect({ ours: m.ours, jar: m.jar }).toEqual({ ours: [], jar: [] });
    expect(m.diffs, `${row} (${reason}): more is a regression; fewer, move it to ZERO or lower its count`).toBe(diffs);
  });
});

describe('activity-swimlane-keyword authored fixtures — neutral rows (the jar errors, we draw neutral grey)', () => {
  it.each(Object.entries(NEUTRAL))('%s: the jar errors, ours draws', (row, { jar, unseen }) => {
    expect(readJarSvg(FIXTURES, row)).toContain(jar);
    const { svg, errorPage } = renderObserved(FIXTURES, row);
    expect(errorPage, `${row}: ours drew an error page`).toBe(false);
    expect(invalidColours(svg)).toEqual([]);
    expect(svg.includes(UNKNOWN_COLOR_NEUTRAL), unseen).toBe(unseen === undefined);
  });
});
