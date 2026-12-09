/**
 * ssd T10: `SvekResult#walkPasses` visits each nested pass at the corner its `drawU` draws it, and the composite
 * driver hangs each pass's core lines there (`state-svek-composite.ts#withCompositeLines`).
 *
 * The corners are read off the core images themselves: an `InnerStateAutonom` draws its pass at
 * `(MARGIN, getSpaceYforURL)` from the node's corner (`InnerStateAutonom.java:165`), and `ConcurrentStates` draws each
 * inner one `separator.move` after the other (`ConcurrentStates.java:122-133`).
 */
import { describe, expect, it } from 'vitest';
import { InnerStateAutonom } from '../../../src/core/svek/InnerStateAutonom.js';
import { ENTITY_IMAGE_MARGIN } from '../../../src/core/svek/IEntityImage.js';
import { SvekResult } from '../../../src/core/svek/SvekResult.js';
import type { SvekNodeImage } from '../../../src/core/svek/SvekNode.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { layoutCompositeThroughCore } from '../../../src/diagrams/state/state-svek-composite.js';
import { captureStateLayout } from '../../helpers/state-layout-capture.js';

const measurer = new DeterministicMeasurer();
const SB = new MeasurerStringBounder(measurer);

/** Every pass the walk meets from the root's corner, with its group's name. */
function corners(root: SvekResult): Array<{ group: string; x: number; y: number }> {
  const out: Array<{ group: string; x: number; y: number }> = [];
  root.walkPasses(0, 0, SB, (pass: SvekNodeImage, x, y) => {
    if (pass instanceof SvekResult) out.push({ group: pass.getTopParent().getName(), x, y });
  });
  return out;
}

/** The root `SvekResult` of a composite source, laid out through the core driver. */
function rootOf(source: string): SvekResult {
  const cap = captureStateLayout(source)!;
  return layoutCompositeThroughCore(cap.ast, defaultTheme, measurer).root;
}

describe('SvekResult#walkPasses', () => {
  it('visits the root at the start corner, then a nested pass at its node corner plus the InnerStateAutonom offset', () => {
    const root = rootOf('@startuml\nstate A {\n  state B {\n    X --> Y\n  }\n}\n@enduml');
    const seen = corners(root);
    // The root is never moved by core (state moves it); A sits at its corner (0, 0), its pass 5 right and 29 down
    // (one 14pt title line: `MARGIN + text + MARGIN_LINE`, then `MARGIN_LINE`); B's node sits at (7, 7) of A's moved
    // pass, so B's pass is at 5 + 7 + 5, 29 + 7 + 29.
    expect(seen).toEqual([
      { group: '', x: 0, y: 0 },
      { group: 'A', x: 5, y: 29 },
      { group: 'B', x: 17, y: 65 },
    ]);
    const nodeA = root.getDotStringFactory().getBibliotekon().allNodes()[0]!;
    const imageA = nodeA.getImage() as InnerStateAutonom;
    expect(imageA).toBeInstanceOf(InnerStateAutonom);
    expect([nodeA.getMinX() + ENTITY_IMAGE_MARGIN, nodeA.getMinY() + imageA.getSpaceYforURL(SB)]).toEqual([5, 29]);
  });

  it('walks a concurrent owner: its own pass, then each region one separator move further', () => {
    const root = rootOf('@startuml\nstate C {\n  P --> Q\n  --\n  R --> S\n}\n@enduml');
    // `--` is a HORIZONTAL separator: the region is drawn one own-pass height lower, at the same x.
    expect(corners(root)).toEqual([
      { group: '', x: 0, y: 0 },
      { group: 'C', x: 5, y: 29 },
      { group: 'CONC1', x: 5, y: 180 },
    ]);
  });
});
