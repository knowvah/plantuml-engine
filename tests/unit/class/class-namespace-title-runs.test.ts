import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { titleTableOf } from '../../helpers/class-solved.js';
import { computeTitleTableHeight } from '../../../src/core/cluster-title-table.js';

const measurer = new DeterministicMeasurer();

// cdd-T26: `jabama-09-kago823` (`namespace "MyNamespaceName
// <img:HelloWorld.png{scale=1.5}>" as net.f-oo`) — jar-verified
// (test-results/dot-cache/class/jabama-09-kago823/in.svg):
//   <text x="10" y="18.889" ... font-weight="700">MyNamespaceName</text>
//   <text x="140.725" y="18.889" ... font-family="monospace">(Cannot decode)</text>
// i.e. two runs: bold sans "MyNamespaceName " (130.725px) then monospace,
// non-bold "(Cannot decode)" (100.363px), same baseline y, sequential x.
const IMG_LABEL = 'MyNamespaceName <img:HelloWorld.png{scale=1.5}>';

describe('ClusterHeader title table — cdd-T26 DOT-graph sizing', () => {
  it('sizes a markup-free title exactly as one raw measure() call (cidepu-54-bemo048)', () => {
    const dims = titleTableOf(['package pack {', 'class A', '}'], defaultTheme, measurer);
    expect(dims.width).toBe(29);
    expect(dims.height).toBe(9);
  });

  it('sums the bold-name run and the monospace fallback run, not one raw bold measure', () => {
    const dims = titleTableOf([`package "${IMG_LABEL}" as P {`, 'class A', '}'], defaultTheme, measurer);
    expect(dims.width).toBe(Math.floor(130.725 + 3.85 + 104.213)); // jabama-09 svek-1.dot WIDTH="238"
  });
});

describe('computeTitleTableHeight — cdd-T26 array (per-line font size) form', () => {
  it('matches the pre-existing count*fontSize form for a plain number', () => {
    expect(computeTitleTableHeight(1, 0, 0, 14)).toBe(9);
    expect(computeTitleTableHeight([14], 0, 0, 14)).toBe(9);
  });

  it('sums mixed per-line heights (daxeno: [18,14] -> 27, matching svek-1.dot HEIGHT=42 with +15 supp)', () => {
    expect(computeTitleTableHeight([18, 14], 0, 0, 0)).toBe(27);
  });
});
