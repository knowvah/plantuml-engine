/**
 * What the svek driver reads from outside a diagram: the measuring seams upstream's `FileFormatOption` gives
 * (`getDefaultStringBounder`), and the diagram typed with the skin param the driver reads.
 *
 * Port-only: upstream measures text and ink through one `StringBounder`; here the string measurer is a separate
 * seam (the `note on link` merge, `svek-edge-texts.ts`) and the ink walk of `SvekResult#calculateDimension` is
 * injected (`TextBlockUtils.getMinMax`, which needs the driver bounder).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/CucaDiagramFileMakerSvek.java:63-64
 */
import type { CucaDiagram } from '../cucadiagram/CucaDiagram.js';
import { driverBounderFor, runInkWalk } from '../klimt/drawing/ink-walk.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { MeasurerStringBounder } from '../measurer-bounder.js';
import type { StringMeasurer } from '../measurer.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import type { InkWalk } from './SvekResult.js';

/** The measuring seams of one render. */
export interface SvekDriverSeams {
  readonly stringBounder: StringBounder;
  readonly measurer: StringMeasurer;
  readonly inkWalk: InkWalk;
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
