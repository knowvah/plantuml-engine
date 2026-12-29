/**
 * Class's own ink, `class-ink-box.ts#buildInkBox`, as the document it makes without a line — G2 N5.
 *
 * Jar-verified formula (see the module's own doc comment + `plans/
 * g2-class-svg/ledger.md` N5 for the full derivation, including the
 * debug-instrumented local oracle build trace): ink-extent walk +
 * `.delta(15,15)` + `CucaDiagram` margin (0,5,5,0) + `SvgGraphics
 * #ensureVisible`'s truncating `(int)(v+1)`. The classifier-box ink rule is
 * NOT the classic symmetric `-1`-inset `URectangle` rule — `EntityImageClass`
 * ALSO draws an invisible full-box `UEmpty` reservation that dominates the
 * rect's own max corner by 1px (see `addRectInk`'s own doc comment).
 */
import { describe, it, expect } from 'vitest';
import { classDocumentDims, classInkShift } from '../../helpers/class-ink.js';
import type { NoteGeo } from '../../../src/diagrams/class/note-layout-types.js';

describe('classDocumentDims', () => {
  it(
    'returns 21x21 for an empty diagram (no ink at all) — T3a/jititi: jar still ' +
      'runs the SvekResult/TextBlockExporter/SvgGraphics recipe over zero ink ' +
      '(`SvekResult.java:130-135` `minMax.getDimension().delta(15,15)` is ' +
      'unconditional, not skipped for an empty `LimitFinder` walk — `MinMax' +
      '.getEmpty(true)` is `(0,0,0,0)`, not a sentinel that bypasses `.delta`), ' +
      "then `CucaDiagram` margin (0,5,5,0) then `SvgGraphics#ensureVisible`'s " +
      'truncating `+1`: 0+15=15, +0+5=20, floor(20+1)=21. Jar-verified ' +
      '`unknown/jititi-15-maxe512` (`class A / class B / remove *; restore A`, ' +
      'post-cdd5-T5d cascade fix all three entities removed): real jar SVG ' +
      '`width="21px" height="21px" viewBox="0 0 21 21"`.',
    () => {
      const dims = classDocumentDims([]);
      expect(dims).toEqual({ width: 21, height: 21 });
    },
  );

  it('notes contribute PLAIN ink (no x-hack) -- Opale.java draws a UPath, not a UPolygon (G2/N14)', () => {
    // G2/N14 CORRECTION: `Opale.java#drawU` draws its outline via `UPath`
    // (every `getPolygonNormal`/`Left`/`Right`/`Up`/`Down` branch), never a
    // `UPolygon` -- so `LimitFinder` dispatches to the PLAIN bbox rule, no
    // `HACK_X_FOR_POLYGON` x-padding. Jar-verified wrong by exactly 10px
    // against `fezugi-39-fujo327` before this fix (see
    // layout-ink-extent.ts's own doc comment for the full derivation).
    const notes: NoteGeo[] = [
      { uid: 'ent0001', id: 'n0', kind: 'note', x: 0, y: 0, width: 50, height: 30, lines: ['hi'], lineWidths: [] },
    ];
    const dims = classDocumentDims([], notes);
    // Ink span (unpadded): [0,50] x [0,30].
    // width = 50+15+5+1 floored = 71; height = 30+15+5+1 floored = 51.
    expect(dims.width).toBe(71);
    expect(dims.height).toBe(51);
  });
});

describe('classInkShift', () => {
  // G2 N11: `SvekResult#calculateDimension`'s own `moveDelta(6 - minMax
  // .getMinX(), 6 - minMax.getMinY())` side effect (svek/SvekResult.java:
  // 133) -- the uniform translate this port's class layout never applied
  // to already-laid-out positions (see `layout-ink-extent.ts`'s own doc
  // comment for the full derivation and jar citation).

  it('returns {dx:0, dy:0} for an empty diagram (no ink at all)', () => {
    const shift = classInkShift([]);
    expect(shift).toEqual({ dx: 0, dy: 0 });
  });
});
