/**
 * `Entity#getStateDescription` (`Entity.java:614-633`) against state's own copy of the block
 * (`state-composite-sizing.ts#measureLines`): both measure a composite's description lines the same.
 * The core side is pinned to a literal block in `tests/unit/core/abel/Entity-hierarchy.test.ts`.
 */
import { describe, expect, it } from 'vitest';

import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { clusterFonts, clusterStyleOf } from '../../../src/diagrams/state/state-cluster-style.js';
import { stateCreoleOpts } from '../../../src/diagrams/state/state-creole-opts.js';
import { stateCreoleBlock } from '../../../src/diagrams/state/state-sizing-creole.js';
import { splitStateDisplayLines } from '../../../src/diagrams/state/state-sizing.js';
import { captureStateLayout } from '../../helpers/state-layout-capture.js';

const SOURCE = '@startuml\nstate S {\n  state A\n}\nstate T {\n  state B\n}\nT : first line\nT : 2nd\n@enduml';

describe('Entity#getStateDescription against state description block', () => {
  it('measures the two description lines of T as state does', () => {
    const cap = captureStateLayout(SOURCE)!;
    const sb = new MeasurerStringBounder(cap.measurer);
    const t = cap.ast.states[1]!;
    const fonts = clusterFonts(clusterStyleOf(t, cap.theme, true), cap.theme);
    const lines = (t.description ?? []).flatMap(splitStateDisplayLines);
    const want = stateCreoleBlock(lines, fonts.description, cap.measurer, stateCreoleOpts(cap.theme, false));
    const dim = t.entity!.getStateDescription(cap.ast.diagram!.getSkinParam()).calculateDimension(sb);
    expect(lines).toEqual(['first line', '2nd']);
    expect([want.width, want.height]).toEqual([48.212501525878906, 28]);
    expect([dim.getWidth(), dim.getHeight()]).toEqual([want.width, want.height]);
  });
});
