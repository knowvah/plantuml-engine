/**
 * cdd5-T3e (badge-leaftype-spot-unported, `diagnosis/S1-text.md`):
 * dataclass/struct/exception/metaclass/stereotype/record each have their
 * OWN `getCircledChar`/`spotStyleSignature` arm upstream
 * (`EntityImageClassHeader.java:209-260`), but the port's badge mapped
 * every one of them to the class letter ('C') and fill (`#ADD1B2`,
 * `spotClass`) until this task. `protocol` was already wired for its own
 * letter ('P') but not its own (root-fallback) fill.
 *
 * The captured glyph OUTLINES for D/M/S/X (this family's letters) were
 * already jar-verified byte-exact in `class-badge-t21.test.ts`/
 * `class-badge-letters-n33.test.ts` -- these tests exercise the KIND ->
 * letter/fill/bucket DISPATCH this task adds, not the glyph table itself.
 */
import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderFixtureClass } from '../../oracle/svg-conformance/render-fixture-class.js';

const measurer = new DeterministicMeasurer();

// ---------------------------------------------------------------------------
// jar-scraped byte-exact rows (no dot-engine geometry involved -- single or
// disconnected classifiers only, so the port's PRE-EXISTING position match
// is undisturbed; only fill+glyph were wrong).
// ---------------------------------------------------------------------------

/** All badge `<ellipse cx cy fill>` occurrences, in draw order -- used for
 *  the multi-classifier oracle-scrape comparisons below (jar-verified
 *  `cx`/`cy`/`fill` values, independent of this port's `stroke`/`style`
 *  attribute SERIALIZATION, which already differs from the jar's own
 *  `style="stroke:...;"` form for unrelated reasons). */
function badgeEllipses(svg: string): Array<{ cx: string; cy: string; fill: string }> {
  return [...svg.matchAll(/<ellipse cx="([^"]*)" cy="([^"]*)"[^>]*fill="([^"]*)"/g)].map((m) => ({
    cx: m[1]!,
    cy: m[2]!,
    fill: m[3]!,
  }));
}

describe('girapu-90-pise235 — metaclass + stereotype badges exact scrape', () => {
  it('meta1 draws the M badge, ste1 draws the S badge, at the oracle position/fill', () => {
    const svg = renderFixtureClass(
      ['@startuml', 'metaclass meta1 {', '}', '', 'stereotype ste1 {', '}', '', '@enduml'].join('\n'),
      measurer,
    );
    const [meta1, ste1] = badgeEllipses(svg);
    // jar-scraped: `<ellipse cx="22" cy="23" ... fill="#CCC"/>` /
    // `<ellipse cx="128.21" cy="23" ... fill="#F7F"/>`.
    expect(meta1).toMatchObject({ cx: '22', cy: '23', fill: '#CCC' });
    expect(ste1).toMatchObject({ cx: '128.21', cy: '23', fill: '#F7F' });
  });
});
