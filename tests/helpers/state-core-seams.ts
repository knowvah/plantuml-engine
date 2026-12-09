/**
 * ssd: driver seams for running a captured state layout through core (T5+): the render's bounder and ink walk, state's
 * leaf images (D2), and a stand-in extent (D4) — the box around the pass's node rectangles. The stand-in is not
 * state's extent (T8 reads that back from the result), so a pass whose nodes include a nested group image is compared
 * structurally only.
 */
import type { SvekResult } from '../../src/core/svek/SvekResult.js';
import { MinMax } from '../../src/core/klimt/geom/MinMax.js';
import { svekDriverSeamsOf, type SvekDriverSeams } from '../../src/core/svek/svek-driver-seams.js';
import { stateLeafImageOf } from '../../src/diagrams/state/state-leaf-image.js';
import type { StateLayoutCapture } from './state-layout-capture.js';

/** The box around every node rectangle of the pass. */
export function nodeBoxExtent(result: SvekResult): MinMax {
  let mm = MinMax.getEmpty(false);
  for (const node of result.getDotStringFactory().getBibliotekon().allNodes()) {
    const p = node.getPosition();
    mm = mm.addPoint(p.x, p.y).addPoint(p.x + node.getWidth(), p.y + node.getHeight());
  }
  return mm;
}

/** The seams of one captured state layout. */
export function stateCoreSeams(cap: StateLayoutCapture): SvekDriverSeams {
  return {
    ...svekDriverSeamsOf(cap.measurer),
    leafImageOf: stateLeafImageOf(cap.ast, {
      theme: cap.theme,
      measurer: cap.measurer,
      skinParam: cap.ast.diagram!.getSkinParam(),
    }),
    minMaxOf: nodeBoxExtent,
  };
}
