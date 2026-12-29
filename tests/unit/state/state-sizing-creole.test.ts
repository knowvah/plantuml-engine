/**
 * SI29 T6 — paired SIZER/RENDERER tests for the state engine's creole seam
 * (`state-sizing-creole.ts`, mission `state-declared-size-fix` D1, SI28
 * groups G1/G8/G23).
 *
 * Every case is PAIRED on purpose: it asserts the size the box took AND what is drawn into it, so a sizer that strips
 * markup while the drawing keeps it raw (the G1 defect class) cannot pass. A leaf is core's `EntityImageState`
 * (`GeneralImageBuilder.java:130-143`, #303), drawn through the real pipeline; a composite is still state's
 * `measureAutonomWrapper`/`renderComposite`.
 *
 * Every expected number is the JAR's own, read out of the cached oracle SVG
 * for the named fixture (`test-results/dot-cache/state/<slug>/in.svg`),
 * never fitted:
 *   - papifi-44-caxo706 `<color:red>` — `textLength="98.875"`, `fill="#F00"`
 *   - mefici-97-tudu030 `**entry**` — bold run + 154.7px field line
 *   - xasoka-58-temi462 `[[url]]`   — runs 19.425/118.038/20.213, `<a href>`
 *   - feziva-71-gufo538 `[[S1]]`    — `textLength="17.15"`, box clamps to 50
 *   - kubona-45-boso556 wrapWidth   — 4 wrapped rows, box 153.088x90
 *   - lokija-02-dipe348 tabSize 2   — line3 at x=124, box 161.663 wide
 *   - resido-15-reza040 `<<O-O>>`   — box 72x50, symbol ellipses cx=60/69
 *   - kinuca-03-nice683 table       — grid 154.0875x46, cells at 0/51.363/102.725
 *
 * @see ~/git/plantuml/.../svek/image/EntityImageState.java
 * @see ~/git/plantuml/.../svek/image/EntityImageStateCommon.java
 * @see ~/git/plantuml/.../svek/InnerStateAutonom.java
 * @see ~/git/plantuml/.../klimt/creole/legacy/StripeTable.java
 */
import { describe, it, expect } from 'vitest';
import { measureAutonomWrapper } from '../../../src/diagrams/state/state-composite-sizing.js';
import { renderComposite } from '../../../src/diagrams/state/renderer-composite-box.js';
import { clusterGeoFields } from '../../../src/diagrams/state/state-cluster-style.js';
import type { State } from '../../../src/diagrams/state/ast.js';
import type { StateNodeGeo } from '../../../src/diagrams/state/state-geo-types.js';
import { defaultTheme, deepMergeTheme } from '../../../src/core/theme.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

const measurer = new DeterministicMeasurer();
const theme = defaultTheme;

function makeState(overrides: Partial<State> = {}): State {
  return {
    id: 's1',
    display: 's1',
    kind: 'normal',
    children: [],
    concurrentRegions: [],
    transitions: [],
    ...overrides,
  };
}

/** The source's SVG through the real pipeline. A lone leaf stands at (7, 7). */
function render(...lines: string[]): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
}

/** The first box of `svg`: its `width` and `height`. */
function boxOf(svg: string): { width: number; height: number } {
  const m = /<rect x="7" y="7" width="([^"]+)" height="([^"]+)"/.exec(svg);
  if (m === null) throw new Error('the drawing has no box at (7, 7)');
  return { width: Number(m[1]), height: Number(m[2]) };
}

// ---------------------------------------------------------------------------
// G1 sub-group 1a — markup is stripped, styled and drawn as runs
// ---------------------------------------------------------------------------

describe('G1/1a — inline creole markup in a state DISPLAY name', () => {
  it('sizes and draws only the VISIBLE glyphs of a `<color:…>` span (papifi-44-caxo706)', () => {
    const svg = render('state "<color:red>this should be red</color>" as s1');
    // `EntityImageStateCommon.java:80-81` name block + MARGIN*2+2*MARGIN_LINE.
    // New jar (seam #4 v2): svek-1.dot sh0006 width=1.811458in = 130.425px;
    // 110.425 = the visible text, the 3 spaces now 3.85 each.
    expect(boxOf(svg).width).toBe(130.425);
    expect(svg).toContain('>this should be red<');
    expect(svg).not.toContain('&lt;color');
    expect(svg).toContain('textLength="110.425"');
    expect(svg).toContain('fill="#F00"');
  });

  it('strips `**bold**` markers and draws a bold run (mefici-97-tudu030)', () => {
    const svg = render('state s1', 's1 : **entry** / display(memTimer)');
    // New jar: mefici svek-1.dot sh0010 width=2.533333in = 182.4px.
    expect(boxOf(svg).width).toBe(182.4);
    expect(svg).toContain('font-weight="700">entry<');
    expect(svg).not.toContain('**');
  });

  it('renders a bare `[[url]]` as its label inside an `<a href>` (xasoka-58-temi462)', () => {
    const svg = render('state s1', 's1 : foo [[http://plantuml.com]] bar');
    // New jar: xasoka svek-1.dot sh0006 width=2.574653in = 185.375px.
    expect(boxOf(svg).width).toBe(185.375);
    expect(svg).toContain('href="http://plantuml.com"');
    expect(svg).toContain('text-decoration="underline"');
    expect(svg).not.toContain('[[');
    // xasoka in.svg: the runs advance 19.425, 118.037, 20.212, each after a 3.85 space.
    expect(svg).toContain('<text x="12" y="46.889" fill="#000" font-size="14" textLength="19.425">foo</text>');
    expect(svg).toContain('x="35.275" y="46.889" fill="#00F" font-size="14" textLength="118.037"');
    expect(svg).toContain('<text x="157.162" y="46.889" fill="#000" font-size="14" textLength="20.212">bar</text>');
  });

  it('resolves an inline `[[S1]]` link label in a display name, clamping to MIN_WIDTH (feziva-71-gufo538)', () => {
    const svg = render('state "[[S1]]" as S1');
    // 17.15 + 20 = 37.15 < MIN_WIDTH(50) -> `atLeast` clamps
    // (`EntityImageState.java:112`), exactly as the jar reports 0.694444in.
    expect(boxOf(svg).width).toBe(50);
    expect(svg).toContain('textLength="17.15"');
    expect(svg).not.toContain('[[S1]]');
  });
});

// ---------------------------------------------------------------------------
// G1 sub-group 1b — `skinparam wrapWidth`
// ---------------------------------------------------------------------------

describe('G1/1b — `skinparam wrapWidth` threading (Style.java:292)', () => {
  const wrapTheme = deepMergeTheme(defaultTheme, { wrapWidth: 150 });

  it('wraps a long FIELD line and both sizes and draws every wrapped row (kubona-45-boso556)', () => {
    const svg = render(
      'skinparam wrapWidth 150',
      'state b',
      'b : aaaaaaa bbbbbbbbbb ccccccccc ddddddddd eeeeeeeee ffffffffff ggggggggg hhhhhhhh',
    );
    // New jar: kubona svek-1.dot sh0007 2.179688 x 1.25 in = 156.9375 x 90 px.
    expect(boxOf(svg)).toEqual({ width: 156.938, height: 90 });
    // Four wrapped rows under the divider, 14 apart from the first baseline (kubona in.svg).
    for (const y of ['46.889', '60.889', '74.889', '88.889']) expect(svg).toContain(`<text x="12" y="${y}"`);
    expect(svg).toContain('textLength="54.513"'); // kubona in.svg;
  });

  it('wraps a long DISPLAY NAME through the same `create8` argument (rejike-58-rote606)', () => {
    const svg = render(
      'skinparam wrapWidth 150',
      'state "In my humble opinion this is definitively too long for a state name one liner and would benefit from wrapping" as b',
    );
    // New jar: rejike svek-1.dot sh0007 2.14566 x 1.25 in = 154.4875 x 90 px:
    // 5 rows x 14 + MARGIN*2 + 2*MARGIN_LINE = 90, the jar's own height.
    expect(boxOf(svg)).toEqual({ width: 154.488, height: 90 });
    expect(new Set([...svg.matchAll(/<text x="[^"]+" y="([^"]+)"/g)].map((m) => m[1])).size).toBe(5);
  });

  it('does NOT wrap a COMPOSITE title/attribute block (`Display.create`, LineBreakStrategy.NONE)', () => {
    const composite = makeState({
      id: 'X',
      display:
        'In my humble opinion this is definitively too long for a state name one liner and would benefit from wrapping',
      children: [makeState({ id: 'Y', display: 'Y' })],
    });
    const wrapped = measureAutonomWrapper(composite, { width: 50, height: 50 }, wrapTheme, measurer);
    const unwrapped = measureAutonomWrapper(composite, { width: 50, height: 50 }, theme, measurer);
    expect(wrapped.width).toBe(unwrapped.width);
    expect(wrapped.height).toBe(unwrapped.height);
  });
});

// ---------------------------------------------------------------------------
// G1 sub-group 1c — tab stops (`AtomText.java:183-260`)
// ---------------------------------------------------------------------------

describe('G1/1c — tab-stop snap', () => {
  it('snaps each `\\t` to the FIXED 8-space stop, ignoring `skinparam tabSize` (lokija-02-dipe348)', () => {
    const svg = render('skinparam tabSize 2', 'state s1', 's1 : line1', 's1 : \\tline2', 's1 : \\t\\tline3');
    // New jar: lokija svek-1.dot width=1.545312in = 111.2625px -- line3
    // starts at the SECOND stop of tabSize 8 (FontConfiguration.java:229-231,
    // 2 x 8 spaces x 3.85 = 61.6; `skinparam tabSize 2` is ignored by state)
    // and adds "line3" (29.6625), + MARGIN*2 + 2*MARGIN_LINE.
    expect(boxOf(svg).width).toBe(111.262);
    // jar draws `line2` at x=42.8 and `line3` at x=73.6 (in.svg) -- the tab's advance is
    // a per-token x SHIFT (`AtomText#drawU`), never a stretched `textLength`.
    expect(svg).toContain('<text x="42.8" y="60.889" fill="#000" font-size="14" textLength="29.663">line2</text>');
    expect(svg).toContain('<text x="73.6" y="74.889" fill="#000" font-size="14" textLength="29.663">line3</text>');
  });
});

// ---------------------------------------------------------------------------
// G8 — `<<O-O>>` symbol reservation AND draw
// ---------------------------------------------------------------------------

describe('G8 — `<<O-O>>` (`Stereotype.isWithOOSymbol`, EntityImageState.java:71,74,85,107-112)', () => {
  it('reserves 2*smallRadius + smallMarginY on BOTH axes (resido-15-reza040)', () => {
    expect(boxOf(render('state comp3')).width).toBe(62);
    // jar: 1.0in = 72px.
    expect(boxOf(render('state comp3 <<O-O>>')).width).toBe(72);
  });

  it('matches upstream case-insensitively (`"<<O-O>>".equalsIgnoreCase`)', () => {
    expect(boxOf(render('state comp3 <<o-o>>')).width).toBe(72);
  });

  it('draws the two small circles + connector at the box bottom-right (resido-15-reza040)', () => {
    const svg = render('state comp3 <<O-O>>');
    // resido in.svg has the box at y=14.611 and the symbol at cy=57.611: 43 below the box top, as here at y=7.
    expect(svg).toContain('<ellipse cx="60" cy="50" rx="3" ry="3"');
    expect(svg).toContain('<ellipse cx="69" cy="50" rx="3" ry="3"');
    expect(svg).toContain('<line x1="63" y1="50" x2="66" y2="50"');
  });
});

// ---------------------------------------------------------------------------
// G23 — a creole TABLE in a composite's own description
// ---------------------------------------------------------------------------

describe('G23 — creole table (`StripeTable`/`AtomTable`) in a composite description', () => {
  const composite = makeState({
    id: 'X',
    display: 'X',
    children: [makeState({ id: 'Y', display: 'Y' })],
    description: ['|= header 1 |= header 2 |= header 3 |', '| A | abc | def |', '| B | qwe | |'],
  });

  it('sizes the wrapper from the real grid box, not the raw markup (kinuca-03-nice683)', () => {
    const wrapper = measureAutonomWrapper(composite, { width: 50, height: 50 }, theme, measurer);
    // New jar: kinuca svek-2.dot width=2.968576in = 213.7375px wide -- attr =
    // 188.7375 (the real grid box, 3 columns of 62.912) + 25. Height here
    // uses a synthetic 50px childImg (the real fixture's inner pass image is
    // 65px, giving the jar's own 14 + 46 + 65 + 25 = 150); what this asserts
    // is the ATTR term: 14 + 46 + 50 + 25 = 135, four px more than the 42
    // the raw-markup model produced (`AtomWithMargin(table, 2, 2)`).
    expect(wrapper.width).toBeCloseTo(213.7375, 4);
    expect(wrapper.height).toBeCloseTo(135, 6);
  });

  it('draws the cells and the full grid instead of the raw `|=` text', () => {
    const wrapper = measureAutonomWrapper(composite, { width: 50, height: 50 }, theme, measurer);
    const geo: StateNodeGeo = {
      id: 'X',
      display: 'X',
      kind: 'normal',
      x: 7,
      y: 7,
      width: wrapper.width,
      height: wrapper.height,
      children: [],
      ...clusterGeoFields(composite, undefined, theme, measurer),
    };
    const svg = renderComposite(geo, theme);
    expect(svg).not.toContain('|=');
    // jar's own cell columns / baselines / grid rules (re-captured
    // test-results/dot-cache/state/kinuca-03-nice683/in.svg: leading-space shift
    // 3.85 on A/abc/def; the blank B cell has none, so x=137.825).
    expect(svg).toContain('<text x="15.85" y="43.889"');
    expect(svg).toContain('<text x="78.762" y="57.889"');
    expect(svg).toContain('<text x="137.825" y="71.889"');
    expect(svg).toContain('<line x1="12" y1="33" x2="200.737" y2="33"');
    expect(svg).toContain('<line x1="200.737" y1="33" x2="200.737" y2="75"');
    expect(svg).toContain('font-weight="700"');
  });
});

// ---------------------------------------------------------------------------
// SI30 D2/D3 (creole-exposant-port, T5) — `<sup>`/`<sub>` drawn per run at its own size and baseline.
// ---------------------------------------------------------------------------

describe('SI30 D2/D3 — <sup>/<sub> per-run size+dy (T5)', () => {
  it('juvagu-33-dupa212: a tab-then-<sup> description line draws the sup run at its OWN muted size after the jar-exact tab advance', () => {
    const svg = render('state one', 'one : \\t<sup>1</sup>');
    // New jar: svek-1.dot sh0006 width=0.790538in height=0.708333in (*72).
    expect(boxOf(svg).width).toBeCloseTo(0.790538 * 72, 3);
    expect(boxOf(svg).height).toBeCloseTo(0.708333 * 72, 3);
    // jar draws the sup at x=42.8 (12 + the 30.8px tab stop, in.svg), at the RUN's own font-size (`<sup>` mutes
    // 14 -> 11, `FontPosition.java:51-60`). stdd T4b: the baseline is jar's 123.556 - 79 (the box stands at y=7, the
    // fixture's at 86): the descent term uses the UNMUTED 14.
    expect(svg).toContain('<text x="42.8" y="44.556" fill="#000" font-size="11">1</text>');
  });

  it('exposant-03-state: H<sub>2</sub>O draws the SUB run at its own muted size/width, and the flanking NORMAL runs stay jar-exact (dy=-3)', () => {
    const svg = render('state one', 'one : H<sub>2</sub>O');
    // jar (`exposant-03-state/in.svg`, node.y=86): H@x=12/y=125.889/14,
    // 2@x=22.15/y=129.556/11, O@x=28.269/y=125.889/14 -- the box stands
    // at y=7 instead of jar's 86, a CONSTANT -79 shift on every baseline.
    expect(svg).toContain('<text x="12" y="46.889" fill="#000" font-size="14">H</text>');
    // The "2" run's own WIDTH is measured at its MUTED size (11): 6.11875, which puts `O` at 28.269.
    expect(svg).toContain('<text x="28.269" y="46.889" fill="#000" font-size="14">O</text>');
    // stdd T4b: jar's 129.556 - 79 -- the descent term of the baseline is the UNMUTED 14/4.5.
    expect(svg).toContain('<text x="22.15" y="50.556" fill="#000" font-size="11">2</text>');
    expect(svg).not.toContain('y="51.222"');
  });

  it('exposant-03-state: a nested <size:20><sup> draws at the CASCADED-then-muted size (20 -> 17), not the line font', () => {
    const svg = render('state one', 'one : <size:20><sup>x</sup></size>');
    // 20 (the <size:20> cascade) muted by 3 (FontPosition.java:51-60) = 17; stdd T4b: the unmuted 20/4.5 descent
    // term, 3/4.5 above the muted reconstruction.
    expect(svg).toContain('<text x="12" y="49.222" fill="#000" font-size="17">x</text>');
  });
});
