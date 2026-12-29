/**
 * Unit tests for the state diagram layout engine.
 *
 * Uses the synchronous dot layout engine. All tests are synchronous.
 *
 * Two assertion families were updated for the T3 svek-faithful flat-state
 * rewrite (mission A4 state-dot-sync, mechanisms.md §1) — the pre-existing
 * greenfield sizing constants they encoded are gone:
 *   - "final node" pseudostate size: was 24x24 (invented), is now 22x22
 *     (CircleEnd.java SIZE=22 — distinct from CircleStart's 20x20).
 *   - "normal state minimum width": was >=80 (invented MIN_WIDTH), is now
 *     >=50 (EntityImageState.java MIN_WIDTH=50).
 * Since ssd T10 every diagram, flat or composite, is laid out by the core
 * svek driver (`layout.ts` module comment).
 */

import { describe, it, expect } from 'vitest';
import { layoutState as layoutStateOf } from '../../helpers/state-layout-capture.js';
import { rootLinesOf } from '../../helpers/state-layout-capture.js';
import { withStateModel, type WrittenTransition } from '../../helpers/state-model.js';
import { parseStyledState } from '../../helpers/state-style-source.js';
import type { StateDiagramAST, State } from '../../../src/diagrams/state/ast.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import { setLayoutInputObserver } from '../../../src/core/graph-layout.js';
import type { DotInputGraph } from '../../../src/core/graph-layout.js';

/** cms T9: every AST here is hand-built; the layout reads its core model (`Entity#isAutarkic`, `#getEntityPosition`,
 *  `Link#isInverted`), which `withStateModel` builds for it. */
const layoutState: typeof layoutStateOf = (ast, ...rest) => layoutStateOf(withStateModel(ast), ...rest);

const measurer = new FormulaMeasurer();
const theme = defaultTheme;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeState(id: string, overrides: Partial<State> = {}): State {
  return {
    id,
    display: id,
    kind: 'normal',
    children: [],
    concurrentRegions: [],
    transitions: [],
    ...overrides,
  };
}

function makeTransition(from: string, to: string, overrides: Partial<WrittenTransition> = {}): WrittenTransition {
  return { from, to, ...overrides };
}

const EMPTY_AST: StateDiagramAST = { states: [], transitions: [] };

// ---------------------------------------------------------------------------
// Empty AST
// ---------------------------------------------------------------------------

describe('layoutState — empty AST', () => {
  it('resolves without error', () => {
    const result = layoutState(EMPTY_AST, theme, measurer);
    expect(result).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// Acceptance criterion 1: [*] → A → B → [*] layered top-to-bottom
// ---------------------------------------------------------------------------

describe('layoutState — [*] → A → B → [*] ordering', () => {
  const ast: StateDiagramAST = {
    states: [makeState('A'), makeState('B')],
    transitions: [makeTransition('[*]', 'A'), makeTransition('A', 'B'), makeTransition('B', '[*]')],
  };

  it('resolves without error', () => {
    expect(layoutState(ast, theme, measurer)).toBeDefined();
  });

  it('draws one core line per AST transition', () => {
    const result = layoutState(ast, theme, measurer);
    expect(rootLinesOf(result)).toHaveLength(3);
  });
});

// ---------------------------------------------------------------------------
// G6 T2: CLUSTER_TITLE_TABLE_HEIGHT seam-level fix (3 -> 9). T1's mechanism
// artifact (decision-journal.md) traced the vertical residual to the seam
// feeding @knowvah/dot-engine's `setHtmlAttr` HTML title-table `HEIGHT` attr with
// the WRONG dims -- this block asserts the fix at the seam itself (the
// `DotInputCluster.titleTableHeight` value `setLayoutInputObserver`
// captures before it reaches @knowvah/dot-engine), not just its downstream pixel
// effect (covered by the describe block above).
// ---------------------------------------------------------------------------

describe('layoutState -- cluster title table HEIGHT seam (G6 T2, mechanism 16 vertical residual fix)', () => {
  it('a titleTableEligible composite feeds @knowvah/dot-engine titleTableHeight=9 (jar-verified svek HEIGHT="9"), not the old 3', () => {
    const ast = parseStyledState('@startuml\nstate A {\n  state Child\n}\nstate External\nChild --> External\n@enduml');
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    expect(captured).toHaveLength(1);
    const cluster = captured.at(-1)?.clusters?.[0];
    expect(cluster?.titleTableHeight).toBe(9);
    // titleTableWidth is untouched by this fix -- confirms the change is
    // HEIGHT-only, matching T1's formula (`border[TOP_IX]` only).
    expect(cluster?.titleTableWidth).toBe(9);
  });

  // G6 T7: `title.lineCount === 1` RELAXED (`title-height-derivation.md`
  // §5) -- a multi-line title composite is now `titleTableEligible` too;
  // `computeTitleTableHeight` is `titleLines`-parametric and jar-verified
  // exact at titleLines=3 (37, `sosoxe-55-demi451`/`teseci-80-sivi292`).
  // This 2-line case (`(0+2)*14 - 5 = 23`) is the same formula at a
  // different, unverified-but-algebraically-identical line count.
  it('a multi-line title composite is now titleTableEligible (G6 T7 relax) with a formula-computed HEIGHT, not the flat old constant', () => {
    const ast = parseStyledState(
      '@startuml\nstate "line1\\nline2" as A {\n  state Child\n}\nstate External\nChild --> External\n@enduml',
    );
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const cluster = captured.at(-1)?.clusters?.[0];
    expect(cluster?.titleTableHeight).toBe(23);
    // titleTableWidth = max line width across both lines ('line2' is wider
    // than 'line1' under the stub measurer's per-char width) -- unaffected
    // by the G6 T7 height formula, out of this test's scope.
    expect(cluster?.titleTableWidth).toBe(29);
  });

  // G6 T7 jar-verified: `sosoxe-55-demi451`/`teseci-80-sivi292`'s `A`
  // (titleLines=3, attrLines=0) -- direct DOT `HEIGHT="37"` ground truth,
  // `title-height-derivation.md` §3.
  it('a 3-line title composite (jar-verified sosoxe-55-demi451/teseci-80-sivi292 shape) reduces to HEIGHT=37', () => {
    const ast = parseStyledState(
      '@startuml\nstate "line1\\nline2\\nline3" as A {\n  state Child\n}\nstate External\nChild --> External\n@enduml',
    );
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const cluster = captured.at(-1)?.clusters?.[0];
    expect(cluster?.titleTableHeight).toBe(37);
  });

  // G6 T7 jar-verified: `bajelo-54-dixe684`'s `Track_FSM.Run` (titleLines=1,
  // attrLines=2, its own `entry`/`exit` body lines) -- direct DOT
  // `HEIGHT="42"` ground truth, `title-height-derivation.md` §3.
  it('a single-line title composite with a 2-line body/description reduces to HEIGHT=42 (action-zone term)', () => {
    const ast = parseStyledState(
      '@startuml\nstate A {\n  state Child\n}\nA : entry / enter_run();\nA : exit / exit_run();\nstate External\nChild --> External\n@enduml',
    );
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const cluster = captured.at(-1)?.clusters?.[0];
    expect(cluster?.titleTableHeight).toBe(42);
  });

  // G7 T11: `stereoLines`/`stereoWidth` -- was UNVERIFIED against a real
  // jar oracle (`title-height-derivation.md` §5, "Stereotype term": no
  // titled+stereotyped, non-concurrent-region composite cluster with a
  // cached `svek-*.dot` was found in the corpus at the time). This iteration
  // found and diagnosed the first such oracle fixture
  // (`pesita-10-dene726`'s `AA`, `state AA <<O-O>>`) and PROVED the opposite
  // of the prior formula-consistent guess: state diagrams' own svek pass
  // hardcodes `PortionShower.ALL` (`GroupMakerState.java:145`), whose
  // `getVisibleStereotypeLabels` unconditionally returns an empty list
  // (`PortionShower.java:51-53`), so `ClusterHeader`'s stereo `TextBlock` is
  // ALWAYS empty for a state cluster header regardless of `s.stereotype`
  // content -- `state-composite-cluster.ts`'s own `resolveClusterComposite`
  // now hardcodes `stereoLines`/`stereoWidth` to 0 (see its own doc comment
  // for the full citation). This test now pins the CORRECTED, jar-verified
  // value: a stereotype makes NO difference to `titleTableHeight` (23 -- the
  // OLD, now-disproven guess -- would mean the stereo term still
  // contributed; 9 is the SAME value as the no-stereotype case,
  // demonstrating the term is a true no-op).
  it('a single-line title composite with a stereotype is UNAFFECTED (jar-verified: state diagrams never show cluster-header stereotypes)', () => {
    const ast = parseStyledState(
      '@startuml\nstate A <<someStereotype>> {\n  state Child\n}\nstate External\nChild --> External\n@enduml',
    );
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const cluster = captured.at(-1)?.clusters?.[0];
    expect(cluster?.titleTableHeight).toBe(9);
    expect(cluster?.titleTableWidth).toBe(9);
  });

  // -------------------------------------------------------------------------
  // G7 T11: `titleAndAttributeWidth` (ClusterHeader.java:91) -- the WIDTH
  // companion to the height formula above, jar-verified against
  // pesita-10-dene726's `AA` (`docs/graphviz-issues/08-cluster-scoped-rank-
  // subgraph-bbox.md`'s cited oracle DOT: `cluster15ee` `WIDTH="116"
  // HEIGHT="28"`, matching `titleAndAttributeWidth(18.72, 0, 116.46) ->
  // truncate(116)` and `computeTitleTableHeight(1, 0, 1, 14) = 28` exactly,
  // via the real `WidthTableMeasurer`; this suite uses the deterministic
  // `FormulaMeasurer` instead, so the exact numbers differ from the oracle's
  // real-font pixel values, but the SHAPE of the fix -- attribute text can
  // widen the header reservation past the title's own width -- is identical
  // and is what these cases assert).
  // -------------------------------------------------------------------------

  it('title wider than its one attribute line: titleTableWidth stays the title width (attribute term does not shrink it)', () => {
    const ast = parseStyledState(
      '@startuml\nstate LongCompositeTitle {\n  state Child\n}\nLongCompositeTitle : hi\nstate External\nChild --> External\n@enduml',
    );
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const cluster = captured.at(-1)?.clusters?.[0];
    // Title-only width (no description) for the SAME string is identical --
    // the short "hi" attribute line never dominates the max().
    expect(cluster?.titleTableWidth).toBe(124);
    expect(cluster?.labelWidth).toBe(124);
  });

  it('attribute line wider than its title (pesita-10-dene726 AA shape): titleTableWidth/labelWidth widen to the attribute width', () => {
    const ast = parseStyledState(
      '@startuml\nstate AA {\n  state Child\n}\nAA : entry / set_timeout()\nstate External\nChild --> External\n@enduml',
    );
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const cluster = captured.at(-1)?.clusters?.[0];
    // "AA" alone measures 18.667 under FormulaMeasurer (cf. jar-real 18.72
    // under WidthTableMeasurer) -- the attribute line pulls the reservation
    // up to 124.483, nowhere near the title-only value. Pre-T11, this field
    // would have stayed at the title-only 18.667 -- the exact defect T11
    // fixes (pesita's `AA` renders a 55px-narrower cluster than the jar
    // oracle without this term).
    expect(cluster?.titleTableWidth).toBe(124);
    expect(cluster?.labelWidth).toBe(124);
    expect(cluster?.titleTableHeight).toBe(28);
    expect(cluster?.labelHeight).toBe(28);
  });

  it('attribute-wider composite ALSO carrying a stereotype: value is unchanged from the no-stereotype case (stereo term is a jar-verified no-op)', () => {
    const ast = parseStyledState(
      '@startuml\nstate AA <<O-O>> {\n  state Child\n}\nAA : entry / set_timeout()\nstate External\nChild --> External\n@enduml',
    );
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const cluster = captured.at(-1)?.clusters?.[0];
    // Identical to the stereotype-free case above -- proves the stereotype
    // contributes neither width nor height (pesita's `AA` is literally
    // `state AA <<O-O>>`, this is the real-fixture shape, not a synthetic
    // worst case).
    expect(cluster?.titleTableWidth).toBe(124);
    expect(cluster?.titleTableHeight).toBe(28);
  });

  it('no-attribute, no-stereotype composite: titleTableWidth/Height are byte-identical to the pre-T11 title-only formula', () => {
    const ast = parseStyledState('@startuml\nstate A {\n  state Child\n}\nstate External\nChild --> External\n@enduml');
    const captured: DotInputGraph[] = [];
    setLayoutInputObserver(({ graph: g }) => captured.push(g));
    try {
      layoutStateOf(ast, theme, measurer);
    } finally {
      setLayoutInputObserver(undefined);
    }
    const cluster = captured.at(-1)?.clusters?.[0];
    // Matches the pre-existing G6 T2 seam test above exactly (titleTableHeight
    // 9, titleTableWidth 9.333) -- the T11 formula change is a strict no-op
    // when there is no attribute/stereo text to widen or heighten the header.
    expect(cluster?.titleTableHeight).toBe(9);
    expect(cluster?.titleTableWidth).toBe(9);
  });
});
