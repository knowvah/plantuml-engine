/**
 * Unit tests for the shadow-ink reservation mechanism — mission
 * skin-file-loading Batch 2 (D3's rendering half, STATE-scoped).
 *
 * `layout-ink-extent.ts#addStateBoxInk` (private) is exercised through the
 * two public ink-extent entry points it feeds: `computeStateDocumentDims`
 * (the top-level document canvas) and `computeSvekResultGeometry` (a
 * wrapped autonom composite's own DOT-fed node size — the mechanism that
 * closes `nimana-36-veco708`'s size-backlog entry, `oracle/goldens/state/
 * size-backlog.json`'s own note). Both share the SAME `addStateBoxInk`
 * rule, so one set of hand-derived expected values (below) exercises it
 * from both call sites.
 *
 * Since #303 a leaf's ink is core's (its image is walked by the pass's `LimitFinder`), so `addStateBoxInk` is the
 * rule of a composite's own box; a hand-built record without `coreLeaf` takes it, which is what these cases build.
 *
 * Hand-derivation for a single `x=0,y=0,w=100,h=50` box (see
 * `layout-ink-extent.ts#addStateBoxInk`'s own doc comment for the rule):
 *   shadow=0: minX=-1,minY=-1,maxX=max(100,99)=100,maxY=49
 *   shadow=4: maxX=max(100,100-1+8=107)=107, maxY=max(49,49+8=57)=57
 *     -- +7 on X (the shadow rect's own `x+w-1+2*shadow` only barely beats
 *        the pre-existing UNSHADOWED divider-line point `x+w`), +8 on Y
 *        (the divider line never dominates the Y axis at all, matching
 *        `addStateBoxInk`'s own doc comment).
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/**
 * Upstream draws two separate shapes for a described leaf state and `LimitFinder` walks BOTH: the outline `URectangle`
 * (`drawRectangle` — `addPoint(x + w - 1, ...)`) and the divider `ULine` (`drawULine` — `addPoint(x + dx, ...)`, no
 * `-1`), so the line's uninset right edge dominates the rect's inset one. A box that draws NO divider contributes only
 * the rect's corner. Both leaves are core images since #303, walked by the pass's own `LimitFinder`
 * (`state-svek-lines.ts#flatLinesOf`), so the rule is read off the canvas of a rendered source; each canvas is the
 * jar's for that source.
 *
 * Jar-verified on corpus fixtures as well: `jocela-05-niba392` (divider present, `<line x2="65.0625">` equals the
 * rect's own `x+width`) and `bilare-19-fufe539` (`hide empty description` routes every state to
 * `EntityImageStateEmptyDescription.drawU`, no `<line>` at all; document width 361).
 */
describe('a leaf box`s divider line reaches one past its outline', () => {
  const viewBox = (...lines: string[]): string | undefined =>
    / viewBox="([^"]*)"/.exec(
      renderSync(['@startuml', ...lines, 'state S', '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() }),
    )?.[1];

  it('uses the uninset x+w when the box draws a divider', () => {
    // box [7, 57] x [7, 57]: the line ends at 57, + 15.
    expect(viewBox()).toBe('0 0 72 71');
  });

  it('uses the rect-inset x+w-1 for an empty-description box (no divider drawn)', () => {
    // box [7, 57] x [7, 47]: the rectangle ends at 56, + 15.
    expect(viewBox('hide empty description')).toBe('0 0 71 61');
  });
});
