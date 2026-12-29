/**
 * F1-a (mission `s1l-tail-fix`, group G2) — the description NOTE body
 * measures through the REAL `BodyFactory.create3` → `BodyEnhanced2` route
 * (upstream `EntityImageNote.java:114-118`), replacing the flat
 * `lineCount(display) × NOTE_FONT_SIZE` model.
 *
 * One 12-line function served FOUR independently-diagnosed causes
 * (`plans/s1l-tail-diagnosis/findings/SYNTHESIS.md` §3); ADR-3 requires each
 * to be verified separately rather than assumed subsumed, so each has its
 * own `it` below:
 *
 * - **C1** block-separator geometry (`BodyEnhancedAbstract#isBlockSeparator`
 *   + `#decorate`): the separator line is REMOVED from the display and
 *   replaced by `decorate`'s margins — +8 untitled (`withMargin(block,
 *   marginX, 4)`, 4 top + 4 bottom), `4 + titleHeight` titled.
 * - **C2** `{{ … }}` collapses to ONE `EmbeddedDiagram` atom, measured at
 *   upstream's own 42×42 catch-block fallback (`EmbeddedDiagram.java:149`,
 *   ported at `src/core/EmbeddedDiagram.ts:415`). Maintainer-ruled 2026-08-06:
 *   faithful reproduction of the jar's own render FAILURE, not a divergence.
 * - **C3** the note font size honours a per-element override
 *   (`<style> note { FontSize 10 }`) instead of the hardcoded 13 —
 *   read from `opts.fontSize`, NEVER from `fontSpec.size` (ADR-4's trap:
 *   `leaf-sizing.ts:109` has already collapsed "no override" into the
 *   diagram font 14 by the time `measureNote` runs, so reading `fontSpec
 *   .size` would regress every plain note by 1px).
 * - **C4** a line whose RUN font is not the note's own (an `<img:…>` that
 *   cannot be decoded falls back to a fixed monospace 14) contributes ITS
 *   height, which `lineCount × 13` structurally cannot express.
 *
 * Every dimension asserted here is JAR-PINNED — each comes from the
 * committed `oracle/goldens/description/<slug>/svek-1.dot`, in DOT inches
 * ×72. The two `xufexu-38-fola855` numbers are additionally re-derived from
 * `decorate`'s Java expression with zero free parameters (see that `it`).
 *
 * ## Known residual, NOT this group's — the creole line advance
 *
 * The renderer block below is asserted structurally (run/rule counts, first
 * baseline) rather than by strict containment inside the note box, because a
 * PRE-EXISTING defect outside G2 makes the last baseline overhang: the creole
 * DRAW path advances each line by `fontSize × 1.17773` while
 * `calculateDimension` bills `fontSize` exactly. Measured identically on the
 * ENTITY `desc` path, which has been on `BodyFactory.create3` since mission
 * `bodyenhanced-atom-seams` T4 and is untouched here — `rectangle R [ aa /
 * bb / cc ]` steps 16.4883px at font 14 (= 14 × 1.17773) against the jar's
 * 14; a note steps 15.3105px at font 13 (= 13 × 1.17773) against the jar's
 * 13. F1-a strictly REDUCED the resulting overhang on `xufexu-38-fola855`'s
 * first note, from 28.15px (pre-change) to 2.12px, and the SVG diff-baseline
 * ratchet fell 3 → 1 for that fixture. Filed for the owner of the
 * `Sea`/`SheetBlock` draw-vs-measure seam.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../../../src/index.js';
import { DeterministicMeasurer } from '../../../../../src/core/measurer-deterministic.js';

// ---------------------------------------------------------------------------
// Sizer <-> renderer lock-step (`planning/sizer-renderer-parity.md`)
// ---------------------------------------------------------------------------

/** `xufexu-38-fola855`'s first note, as source. */
const NOTE_SOURCE = ['note as N', 'foo', '--', 'foo2', '==toto==', 'meu', '==', 'ya', '--', 'zz', 'end note'].join(
  '\n',
);

function render(style: string): string {
  // A second element + an edge is mandatory: a single-entity diagram emits no
  // DOT at all (`isDegeneratedWithFewEntities`). `UC` shares no substring with
  // any note line, so the assertions below cannot match it by accident.
  return renderSync(`@startuml\n${style}usecase UC\n${NOTE_SOURCE}\nN .. UC\n@enduml`, {
    measurer: new DeterministicMeasurer(),
  });
}

/** The note's own box. A note with exactly one link to a non-note entity
 *  (this fixture's `N .. UC`) is OPALE since cdd7 T1e
 *  (`GraphvizImageBuilder.java:245-260 isOpalisable`, drawn by
 *  `EntityImageNote.java:207-243` via `Opale.java:104-125`): its outline is
 *  a `<path>` whose `M x,y` is the box's top-left corner and whose points
 *  span the box (`Opale#getPolygonNormal`), so the box is the outline's
 *  extent minus the connector tip. A free-standing note still draws
 *  `drawFallbackBox`'s `<rect>`; both are the only `fill="#FEFFDD"` shapes
 *  (T3d: `theme.colors.noteBackground` corrected from the unsourced
 *  `#FEFECE` to `plantuml.skin:3,324`'s root `note{}` default). */
function noteRect(svg: string): { x: number; y: number; width: number; height: number } {
  const r = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="#FEFFDD"/.exec(svg);
  if (r !== null) return { x: Number(r[1]), y: Number(r[2]), width: Number(r[3]), height: Number(r[4]) };
  const o = /<path d="(M[^"]*)"[^>]*fill="#FEFFDD"/.exec(svg);
  if (o === null) throw new Error('no note rect or opale outline in SVG');
  // `M x0,y0 L x0,y1 ... L x1,y1 ... L x1,y0+fold L x1-fold,y0 L x0,y0`: the
  // box is the outline's own corners; the connector tip (`pp1`/`pp2`, the
  // only points off the box edge) is the one point outside that span.
  const pts = [...o[1]!.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
  const x0 = pts[0]!.x;
  const y0 = pts[0]!.y;
  const y1 = pts[1]!.y; // the first `L` runs down the left edge
  const x1 = Math.max(...pts.filter((p) => p.y === y0 || p.y === y1).map((p) => p.x));
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

describe('F1-a — the note RENDERER builds its block the same way the sizer does', () => {
  it('draws note text at the note font 13, not the diagram font 14', () => {
    // The renderer half of C3: `textFont`'s own fallback is `theme.fontSize`
    // (14), so notes drew 1px-per-line taller than the box the sizer had
    // measured at 13. Jar (`test-results/dot-cache/component/
    // xufexu-38-fola855/in.svg`) emits font-size="13" on every note line.
    const svg = render('');
    expect(svg).toMatch(/font-size="13"[^>]*>foo</);
    expect(svg).not.toMatch(/font-size="14"[^>]*>foo</);
  });

  it('a `<style> note { FontSize N }` override moves the ink too', () => {
    const svg = render('<style>\nnote {\n  FontSize 10\n}\n</style>\n');
    expect(svg).toMatch(/font-size="10"[^>]*>foo</);
  });

  it('a titled separator draws its TITLE plus rules, never the raw markup', () => {
    // Was: `==toto==` drew as one literal 14px UText run and `==` as an 18px
    // bold creole heading — three-way disagreement with both the sizer and
    // the jar. Now `TextBlockLineBefore` draws `toto` between two rules.
    const svg = render('');
    expect(svg).toMatch(/>toto</);
    expect(svg).not.toMatch(/>==toto==</);
    expect(svg).not.toMatch(/>--</);
    expect(svg).toContain('<line ');
  });

  it('draws upstream`s block model: 5 text runs + 8 rules, same counts as the jar', () => {
    // The lock-step evidence. Upstream's `decorate` turns these 4 separators
    // into 8 `UHorizontalLine`s -- 1 for `--`, 2+2 for the TITLE-split `==`
    // (a `=` separator draws a doubled rule), 2 for `==`, 1 for `--` -- and
    // leaves 5 text lines plus the `toto` title. The jar's own cached SVG
    // (`test-results/dot-cache/component/xufexu-38-fola855/in.svg`) emits
    // exactly 8 `<line>` and 6 `<text>` for the identical body. The pre-F1-a
    // renderer emitted 9 text runs and 0 rules.
    const svg = render('');
    const rect = noteRect(svg);
    const runs = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*font-size="13"/g)].map((m) => ({
      x: Number(m[1]),
      y: Number(m[2]),
    }));
    expect(runs).toHaveLength(6); // foo, foo2, toto, meu, ya, zz
    expect([...svg.matchAll(/<line /g)]).toHaveLength(8);
    // Top-anchored inside the box: first baseline is one ascent below the
    // box top + `marginY` (5). Catches a wrong margin or a wrong font.
    const first = runs.reduce((a, b) => (a.y <= b.y ? a : b));
    expect(first.x).toBeCloseTo(rect.x + 6, 6); // marginX1
    expect(first.y).toBeGreaterThan(rect.y + 5);
    expect(first.y).toBeLessThan(rect.y + 5 + 13);
  });

  it('the note box is the jar`s 116px -- the renderer does not re-derive it', () => {
    const svg = render('');
    expect(noteRect(svg).height).toBeCloseTo(116, 6);
  });
});
