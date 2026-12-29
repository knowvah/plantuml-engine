/**
 * `core/svek/SvekResult.ts#svekDimension` — T3a/jititi.
 *
 * Jar: `SvekResult#calculateDimension` (`svek/SvekResult.java:130-135`)
 * always evaluates `minMax.getDimension().delta(15, 15)`, even when nothing
 * was drawn. `TextBlockUtils.getMinMax(this, stringBounder, false)` walks a
 * `LimitFinder` seeded at the infinity sentinel (`MinMaxMutable.getEmpty(
 * false)`); `LimitFinder#getMinMax` (`klimt/drawing/LimitFinder.java:
 * 217-221`) converts that sentinel to `MinMax.getEmpty(true)` = `(0,0,0,0)`
 * — NOT a value that skips `.delta(15, 15)`. `XDimension2D#delta` (`klimt/
 * geom/XDimension2D.java:73-77`) is unconditional. So an empty ink box's
 * dimension is `(15, 15)`, never `(0, 0)`.
 */
import { afterEach, describe, it, expect, vi } from 'vitest';
import { ClusterLayout } from '../../../../src/core/svek/cluster-layout.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { svekDriverSeamsOf } from '../../../../src/core/svek/svek-driver-seams.js';
import { SvekResult, svekDimension, INK_DELTA, type InkExtent } from '../../../../src/core/svek/SvekResult.js';
import { captureStateLayout } from '../../../helpers/state-layout-capture.js';

const EMPTY_BOX: InkExtent = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

describe('svekDimension', () => {
  it('returns {width:15, height:15} for an empty ink box (no ink drawn) — jititi', () => {
    // Not {0, 0}: `MinMax.getEmpty(true)` gives (0,0,0,0), and `.delta(15,15)`
    // still runs on it (`SvekResult.java:135` is unconditional).
    expect(svekDimension(EMPTY_BOX)).toEqual({ width: INK_DELTA, height: INK_DELTA });
  });

  it('applies INK_DELTA on top of a finite ink box (regression guard, unchanged arithmetic)', () => {
    const box: InkExtent = { minX: 0, minY: 0, maxX: 100, maxY: 50 };
    expect(svekDimension(box)).toEqual({ width: 100 + INK_DELTA, height: 50 + INK_DELTA });
  });

  it('a partially-infinite box (only one axis empty) still floors that axis to the (0,0,0,0) sentinel', () => {
    // Not reachable from `newInkBox()`'s all-or-nothing accumulation in
    // practice (every `addPoint` call updates all four fields together), but
    // `svekDimension` must not silently propagate a mixed NaN/Infinity —
    // Java's own `MinMax.getEmpty(true)` collapses the WHOLE box to zero the
    // instant `LimitFinder#getMinMax` sees `isInfinity()` (which checks
    // `minX` alone, `klimt/geom/MinMaxMutable.java:47-49`).
    const box: InkExtent = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    expect(svekDimension(box)).toEqual({ width: INK_DELTA, height: INK_DELTA });
  });
});

/**
 * `Cluster#drawU` refits its frame onto the entry and exit points on its border each time it draws
 * (`svek/Cluster.java:342`, `fitToEntryExitPoints`), so `SvekResult#drawU`'s cluster loop does (`SvekResult.java:71-74`):
 * once in `calculateDimension`'s ink walk, once in the render.
 */
describe('SvekResult#drawU, a cluster with a border point', () => {
  /** `state/bitaxo-18-tamo974`: `C` is a cluster of the root pass and `d` sits on its top border. */
  const ENTRY_POINT = [
    '@startuml',
    'hide empty description',
    'state A',
    'state B {',
    '}',
    'state C {',
    '  state d <<entrypoint>>',
    '}',
    '@enduml',
  ].join('\n');

  /** The root pass of `source`, measured (one ink walk) and then drawn once more. */
  function drawnTwice(source: string) {
    const cap = captureStateLayout(source)!;
    const seams = svekDriverSeamsOf(cap.measurer);
    const block = new CucaDiagramFileMakerSvek(cap.ast.diagram!).getTextBlock(seams);
    if (!(block instanceof SvekResult)) throw new Error('the diagram has no svek pass');
    const dim = block.calculateDimension(seams.stringBounder);
    seams.inkWalk((ug) => block.drawU(ug));
    const clusters = block.getDotStringFactory().getBibliotekon().allCluster();
    return { dim, clusters };
  }

  afterEach(() => vi.restoreAllMocks());

  it('draws the frame cut at the centre of the entry point, as the jar does', () => {
    const { clusters } = drawnTwice(ENTRY_POINT);
    const c = clusters.find((cluster) => cluster.getGroup().getName() === 'C')!;
    // Jar (`in.svg`): `<rect x="169" y="39.611" width="70" height="101.72" .../>` under `<!--cluster C-->`; the
    // document margin adds nothing at the left and top (`CucaDiagram.java:741-745`).
    const box = c.getRectangleArea()!;
    expect(box.x).toBeCloseTo(169, 3);
    expect(box.y).toBeCloseTo(39.611, 3);
    expect(box.width).toBeCloseTo(70, 3);
    expect(box.height).toBeCloseTo(101.72, 3);
  });

  it('refits the cluster once per walk', () => {
    const fit = vi.spyOn(ClusterLayout.prototype, 'fitToEntryExitPoints');
    const { clusters } = drawnTwice(ENTRY_POINT);
    const c = clusters.find((cluster) => cluster.getGroup().getName() === 'C')!;
    expect(fit.mock.contexts.filter((cluster) => cluster === c)).toHaveLength(2);
  });
});

/**
 * `Cluster#drawU` draws its group's kermor notes first (`svek/Cluster.java:315-320`), so they are ink of the pass:
 * `calculateDimension`'s `moveDelta` (`SvekResult.java:128-133`) brings the note, not the frame, to (6, 6).
 */
describe('SvekResult#drawU, a group note under !pragma kermor', () => {
  /** `tests/fixtures/state/kermor-note-top.puml`. */
  const KERMOR_NOTE = [
    '@startuml',
    '!pragma kermor true',
    'state P {',
    '  state A',
    '}',
    'A --> B',
    'note top of P : on the group',
    '@enduml',
  ].join('\n');

  it('moves the pass by the ink of the note, as the jar does', () => {
    const cap = captureStateLayout(KERMOR_NOTE)!;
    const seams = svekDriverSeamsOf(cap.measurer);
    const block = new CucaDiagramFileMakerSvek(cap.ast.diagram!).getTextBlock(seams);
    block.calculateDimension(seams.stringBounder);
    if (!(block instanceof SvekResult)) throw new Error('the diagram has no svek pass');
    const p = block
      .getDotStringFactory()
      .getBibliotekon()
      .allCluster()
      .find((c) => c.getGroup().getName() === 'P')!;
    // Jar (`kermor-note-top.svg`): the note's outline starts at `M6,6` and `<rect x="19" y="54" width="66"
    // height="83" .../>` is the frame under `<!--cluster P-->`.
    const box = p.getRectangleArea()!;
    expect(box.x).toBeCloseTo(19, 3);
    expect(box.y).toBeCloseTo(54, 3);
    expect(box.width).toBeCloseTo(66, 3);
    expect(box.height).toBeCloseTo(83, 3);
  });
});
