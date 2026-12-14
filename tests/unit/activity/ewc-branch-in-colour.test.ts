/**
 * ewc (#230): a branch's connection from the condition takes `Branch#getInColor`, whichever `if` builder draws it.
 *
 * @see net/sourceforge/plantuml/activitydiagram3/Branch.java:163-175
 * @see net/sourceforge/plantuml/activitydiagram3/ftile/vcompact/FtileIfWithLinks.java:97
 */
import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import type { ActivityNode } from '../../../src/diagrams/activity/ast.js';
import { withBranchInColor } from '../../../src/diagrams/activity/layout/conditional-builder-arrows.js';
import type { PendingInLabel } from '../../../src/diagrams/activity/layout/tile-layout-inlabel.js';
import { renderSync } from '../../../src/index.js';

const DEFAULT_ARROW = '#181818';
const RED = '#F00';
const BLUE = '#00F';

const ACTION: ActivityNode = { kind: 'action', label: 'b' };
const TRAILING_ARROW: ActivityNode = { kind: 'arrow-label', label: '', style: '#blue' };
const TRAILING: PendingInLabel = { label: '', color: '#blue' };

interface TileStub {
  inLabel?: PendingInLabel;
}

describe('withBranchInColor', () => {
  it('an empty branch answers its trailing arrow, and ignores the parens (Branch.java:164-165)', () => {
    expect(withBranchInColor<TileStub>({}, [TRAILING_ARROW], TRAILING, '#red')).toEqual({
      inLabel: { label: '', color: '#blue' },
    });
  });

  it('an empty branch with no trailing arrow has no colour of its own', () => {
    expect(withBranchInColor<TileStub>({}, [], undefined, '#red')).toEqual({});
  });

  it('a branch with a body takes the parens over its first arrow, whose label stays (Branch.java:167-168)', () => {
    const tile: TileStub = { inLabel: { label: 'go', color: '#blue' } };
    expect(withBranchInColor(tile, [ACTION], TRAILING, '#red')).toEqual({ inLabel: { label: 'go', color: '#red' } });
  });

  it('a branch with a body and no first arrow takes the parens', () => {
    expect(withBranchInColor<TileStub>({}, [ACTION], undefined, '#red')).toEqual({
      inLabel: { label: '', color: '#red' },
    });
  });

  it('without a parens colour the first arrow stays, and the trailing one is not read (Branch.java:170-174)', () => {
    const tile: TileStub = { inLabel: { label: 'go', color: '#green' } };
    expect(withBranchInColor(tile, [ACTION], TRAILING, undefined)).toEqual({
      inLabel: { label: 'go', color: '#green' },
    });
  });
});

/** The fill of every arrowhead, left to right then top to bottom, among those whose tip sits at `tipY`. */
function headsAt(svg: string, tipY: number): string[] {
  return [...svg.matchAll(/<polygon points="([^"]*)" fill="([^"]*)"/g)]
    .map(([, points = '', fill = '']) => ({ tip: points.split(',').map(Number).slice(2, 4), fill }))
    .filter(({ tip }) => tip[1] === tipY)
    .sort((a, b) => a.tip[0]! - b.tip[0]!)
    .map(({ fill }) => fill);
}

const render = (lines: readonly string[]): string =>
  renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });

describe('a two-branch if', () => {
  /** Where both branch connections end (jar: `tests/fixtures/activity-branch-colour/first-arrow.svg`). */
  const BRANCH_TOP = 49;
  const twoBranch = (elseBody: readonly string[]): string =>
    render(['if (x?) then (yes)', ':a;', 'else (-[#red]-> no)', ...elseBody, 'endif']);

  it('else (-[#red]-> no) colours the else connection alone', () => {
    expect(headsAt(twoBranch([':b;']), BRANCH_TOP)).toEqual([DEFAULT_ARROW, RED]);
  });

  it("the parens win over the branch's first arrow", () => {
    const svg = twoBranch(['-[#blue]->', ':b;']);
    expect(headsAt(svg, BRANCH_TOP)).toEqual([DEFAULT_ARROW, RED]);
    expect(svg).not.toContain(BLUE);
  });
});

describe('a vertical if (!pragma useVerticalIf true)', () => {
  /** Where the connections into `:a;` and `:b;` end (jar: `activity-branch-colour/v-elseif.svg`). */
  const [FIRST_BODY_TOP, SECOND_BODY_TOP] = [69, 145];
  /** Where an empty second branch's connection meets the merge line (jar: `v-elseif-empty-trailing.svg`).
   *  A third branch goes below it and does not move it (jar: `v-elseif-empty-mid.svg`). */
  const EMPTY_SECOND_END = 160;
  /** Where the connection into `:c;`, the else body, ends (jar: `v-else.svg`). */
  const ELSE_BODY_TOP = 197;
  const vertical = (elseifBody: readonly string[], elseClause = 'else (no)'): string =>
    render([
      '!pragma useVerticalIf true',
      'if (x?) then (yes)',
      ':a;',
      'elseif (y?) then (-[#red]-> yes)',
      ...elseifBody,
      elseClause,
      ':c;',
      'endif',
    ]);

  it("the elseif parens colour that branch's connection alone (FtileIfLongVertical.java:178)", () => {
    const svg = vertical([':b;']);
    expect(headsAt(svg, FIRST_BODY_TOP)).toEqual([DEFAULT_ARROW]);
    expect(headsAt(svg, SECOND_BODY_TOP)).toEqual([RED]);
  });

  it('an empty last branch takes its trailing arrow, not the parens (Branch.java:164-165)', () => {
    const svg = vertical(['-[#blue]->']);
    expect(headsAt(svg, EMPTY_SECOND_END)).toEqual([BLUE]);
    expect(svg).not.toContain(RED);
  });

  it('an empty branch closed by another elseif keeps the default colour (InstructionIf.java:183)', () => {
    const svg = vertical(['-[#blue]->', 'elseif (z?) then (yes)', ':d;']);
    expect(headsAt(svg, EMPTY_SECOND_END)).toEqual([DEFAULT_ARROW]);
    expect(svg).not.toContain(BLUE);
  });

  it('the else parens are not read: ConnectionLastElse takes topInColor (FtileIfLongVertical.java:200)', () => {
    const svg = vertical([':b;'], 'else (-[#blue]-> no)');
    expect(headsAt(svg, ELSE_BODY_TOP)).toEqual([DEFAULT_ARROW]);
    expect(svg).not.toContain(BLUE);
  });
});
