/**
 * What the svek driver reads from outside a diagram: the measuring seams upstream's `FileFormatOption` gives
 * (`getDefaultStringBounder`), and the diagram typed with the skin param the driver reads.
 *
 * Port-only: upstream measures text and ink through one `StringBounder`; here the ink walk of
 * `SvekResult#calculateDimension` is injected (`TextBlockUtils.getMinMax`, which needs the driver bounder), and the
 * string measurer the bounder wraps travels with it (no core svek class reads it directly).
 *
 * Two more port-only seams carry an engine's own images until core holds them, each with its retiring issue:
 * {@link LeafImageOf} (ssd D2, retired by #303) and {@link MinMaxOf} (ssd D4, retired by #302/#303). State
 * and description supply them (`tests/architecture/svek-driver.test.ts` pins it).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:63-64
 */
// Code review: port-only accessors (walkPasses, getFrameCorrection, getTopParent, getLayoutResult) are not covered by
// the svek-driver fitness test. Revisit if an engine other than state calls them or when #302/#303 retire them.
import type { Entity } from '../abel/Entity.js';
import type { CucaDiagram } from '../cucadiagram/CucaDiagram.js';
import { driverBounderFor, runInkWalk } from '../klimt/drawing/ink-walk.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { MeasurerStringBounder } from '../measurer-bounder.js';
import type { StringMeasurer } from '../measurer.js';
import type { MinMax } from '../klimt/geom/MinMax.js';
import type { SvekNodeImage } from './SvekNode.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import type { InkWalk, SvekResult } from './SvekResult.js';

/**
 * Port-only (ssd D2): a leaf's image from its engine, for an engine whose leaf images core does not hold yet. Consulted
 * by `GraphvizImageBuilder#printEntityInternal` after the entity's own override (`getSvekImage`), and by `#degenerated`
 * for a diagram of one root leaf, each before core `GeneralImageBuilder`; `undefined` lets core build the image.
 * Retired
 * by #303 (the engines' leaf images in core).
 */
export type LeafImageOf = (ent: Entity) => SvekNodeImage | undefined;

/**
 * Port-only (ssd D4): the ink extent of a solved pass, for an engine whose leaf and cluster images cannot draw yet.
 * `SvekResult#calculateDimension` takes it in place of the ink walk of `drawU` (`TextBlockUtils.getMinMax`,
 * `SvekResult.java:126-135`) and still moves the pass once. Retired by #302/#303.
 */
export type MinMaxOf = (result: SvekResult) => MinMax;

/** The measuring seams of one render. */
export interface SvekDriverSeams {
  readonly stringBounder: StringBounder;
  readonly measurer: StringMeasurer;
  readonly inkWalk: InkWalk;
  /** {@link LeafImageOf}; absent for an engine whose leaf images core builds. */
  readonly leafImageOf?: LeafImageOf;
  /** {@link MinMaxOf}; absent for an engine whose pass draws. */
  readonly minMaxOf?: MinMaxOf;
  /**
   * Port-only: the solved pass stays in the jar's svek frame. Absent, positions are that frame less `originShift`
   * (`graph-layout.ts#shiftToOrigin`), which an engine that reads the layout result itself still expects (state's
   * composites); the subtraction rounds, and a document width the jar truncates can then lose a pixel.
   */
  readonly svekFrame?: boolean;
}

/** The optional engine seams of `seams`, as `GraphvizImageBuilder` takes them: only those the engine supplies. */
export function engineSeamsOf(seams: SvekDriverSeams): Pick<SvekDriverSeams, 'leafImageOf' | 'minMaxOf' | 'svekFrame'> {
  return {
    ...(seams.leafImageOf === undefined ? {} : { leafImageOf: seams.leafImageOf }),
    ...(seams.minMaxOf === undefined ? {} : { minMaxOf: seams.minMaxOf }),
    ...(seams.svekFrame === undefined ? {} : { svekFrame: seams.svekFrame }),
  };
}

/** A cuca diagram whose skin param the svek driver can read (`ISkinParam` upstream). */
export type SvekDiagram = Omit<CucaDiagram, 'getSkinParam'> & { getSkinParam(): SvekSkinParam };

/**
 * The seams of a render measured by `measurer`: the `MeasurerStringBounder` and the ink walk over the driver
 * bounder, as `fileFormatOption.getDefaultStringBounder()` is one bounder for the whole render.
 * @see CucaDiagramFileMakerSvek.java:63-64
 */
export function svekDriverSeamsOf(measurer: StringMeasurer): SvekDriverSeams {
  return {
    stringBounder: new MeasurerStringBounder(measurer),
    measurer,
    inkWalk: (draw) => runInkWalk(draw, driverBounderFor(measurer), measurer),
  };
}
