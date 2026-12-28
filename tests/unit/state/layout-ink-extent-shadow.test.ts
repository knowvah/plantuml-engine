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
import { computeStateDocumentDims, computeSvekResultGeometry } from '../../../src/diagrams/state/layout-ink-extent.js';
import type { StateNodeGeo } from '../../../src/diagrams/state/state-geo-types.js';
import { NO_LINES } from '../../helpers/state-model.js';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** `headerLines` is REQUIRED for this derivation to hold: it is what makes
 *  `renderer-box.ts#renderNormal` draw the divider `<line>` whose uninset
 *  `x + w` ink the `maxX=max(100,99)=100` step above assumes. A leaf WITHOUT
 *  it renders through `renderUnmeasuredFallback` (box + centred text, no
 *  divider) and correctly contributes only the rect's own `x + w - 1` — see
 *  the no-divider describe block at the bottom of this file. */
function leaf(shadowing?: number): StateNodeGeo {
  return {
    id: 's1',
    kind: 'normal',
    display: 's1',
    x: 0,
    y: 0,
    width: 100,
    height: 50,
    children: [],
    headerLines: [{ text: 's1', width: 20 }],
    ...(shadowing !== undefined ? { shadowing } : {}),
  };
}

describe('addStateBoxInk shadow reservation — computeStateDocumentDims', () => {
  it('reserves no extra ink when shadowing is absent', () => {
    expect(computeStateDocumentDims([leaf()], NO_LINES)).toEqual({ width: 122, height: 71 });
  });

  it('reserves no extra ink when shadowing is explicitly 0', () => {
    expect(computeStateDocumentDims([leaf(0)], NO_LINES)).toEqual({ width: 122, height: 71 });
  });

  it('reserves +7 width / +8 height for a shadowing=4 leaf (asymmetric per-axis rule)', () => {
    expect(computeStateDocumentDims([leaf(4)], NO_LINES)).toEqual({ width: 129, height: 79 });
  });

  it('scales the reservation with a different shadowing magnitude (shadowing=1 -> +2/+2)', () => {
    // shadow=1: maxX=max(100,100-1+2=101)=101 (+1 vs baseline 100),
    // maxY=max(49,49+2=51)=51 (+2 vs baseline 49) -> width +1, height +2.
    expect(computeStateDocumentDims([leaf(1)], NO_LINES)).toEqual({ width: 123, height: 73 });
  });
});

describe('addStateBoxInk shadow reservation — computeSvekResultGeometry (the nimana-36-veco708 mechanism)', () => {
  it('reserves no extra ink when shadowing is absent', () => {
    const geom = computeSvekResultGeometry([leaf()], NO_LINES);
    expect(geom.width).toBe(116);
    expect(geom.height).toBe(65);
  });

  it('reserves +7 width / +8 height for a shadowing=4 leaf, growing a wrapped autonom pass own reported size', () => {
    const geom = computeSvekResultGeometry([leaf(4)], NO_LINES);
    expect(geom.width).toBe(123);
    expect(geom.height).toBe(73);
  });
});

describe('addStateBoxInk shadow reservation — composite (children.length > 0) box shares the same rule', () => {
  function composite(shadowing?: number): StateNodeGeo {
    return {
      id: 'c1',
      kind: 'normal',
      display: 'c1',
      x: 0,
      y: 0,
      width: 100,
      height: 50,
      children: [
        {
          id: 'child',
          kind: 'normal',
          display: 'child',
          x: 10,
          y: 10,
          width: 20,
          height: 20,
          children: [],
        },
      ],
      ...(shadowing !== undefined ? { shadowing } : {}),
    };
  }

  it('reserves the composite own shadow ink identically to a leaf box', () => {
    const unshadowed = computeStateDocumentDims([composite()], NO_LINES);
    const shadowed = computeStateDocumentDims([composite(4)], NO_LINES);
    expect(shadowed.width).toBe(unshadowed.width + 7);
    expect(shadowed.height).toBe(unshadowed.height + 8);
  });
});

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
