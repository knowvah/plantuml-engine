/**
 * ssd T5: run each state input's simplifier through core (`CucaDiagramSimplifierState`, state's leaf images, a
 * node-box extent) and compare each nested pass's DOT with state's own pass at the same position.
 * Usage: npx tsx plans/state-svek-driver/measurements/spike-core-passes.mts <puml>...
 */
import { readFileSync } from 'node:fs';
import { setLayoutInputObserver, type DotInputGraph } from '../../../src/core/graph-layout.js';
import { CucaDiagramSimplifierState } from '../../../src/core/dot/CucaDiagramSimplifierState.js';
import { DotMode } from '../../../src/core/svek/DotMode.js';
import { svekDriverSeamsOf } from '../../../src/core/svek/svek-driver-seams.js';
import { MinMax } from '../../../src/core/klimt/geom/MinMax.js';
import { stateLeafImageOf } from '../../../src/diagrams/state/state-leaf-image.js';
import { compareStructural, dotInputToStructural } from '../../../tests/oracle/svek-dot.js';
import { captureStateLayout } from '../../../tests/helpers/state-layout-capture.js';

const tally = new Map<string, number>();
const bump = (k: string) => tally.set(k, (tally.get(k) ?? 0) + 1);
for (const file of process.argv.slice(2)) {
  const stateGraphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => stateGraphs.push(graph));
  const cap = captureStateLayout(readFileSync(file, 'utf8'));
  setLayoutInputObserver(undefined);
  if (cap?.ast.diagram === undefined || stateGraphs.length < 2) continue;
  const diagram = cap.ast.diagram as any;
  const seams = {
    ...svekDriverSeamsOf(cap.measurer),
    leafImageOf: stateLeafImageOf(cap.ast, { theme: cap.theme, measurer: cap.measurer, skinParam: diagram.getSkinParam() }),
    minMaxOf: (r: any) => {
      let mm = MinMax.getEmpty(false);
      for (const n of r.getDotStringFactory().getBibliotekon().allNodes()) {
        const p = n.getPosition();
        mm = mm.addPoint(p.x, p.y).addPoint(p.x + n.getWidth(), p.y + n.getHeight());
      }
      return mm;
    },
  };
  const core: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => core.push(graph));
  try {
    new CucaDiagramSimplifierState().simplify(diagram, seams, DotMode.NORMAL);
    const nested = stateGraphs.length - 1;
    if (core.length !== nested) {
      bump('pass count differs');
      console.log(`${file}: core ${core.length} nested vs state ${nested}`);
      continue;
    }
    core.forEach((g, i) => {
      const d = compareStructural(dotInputToStructural(stateGraphs[i]!), dotInputToStructural(g));
      const hasGroup = g.nodes.some((n) => diagram.leafs().find((e: any) => e.getUid() === n.id)?.getSvekImage() !== undefined);
      const key = !d.structurallyEqual ? 'structural' : d.maxSizeDeltaIn < 1e-6 ? 'equal' : hasGroup ? 'size (outer)' : 'size (inner)';
      bump(key);
      if (key === 'structural' || key === 'size (inner)')
        console.log(`${file} pass ${i + 1}: ${key} ${Object.entries(d).filter(([, v]) => v === false || (typeof v === 'number' && v > 1e-6)).map(([k, v]) => `${k}=${String(v)}`).join(' ')}`);
    });
  } catch (e) {
    bump('throw');
    console.log(`${file}: THROW ${String(e).slice(0, 200)}`);
  } finally {
    setLayoutInputObserver(undefined);
  }
}
console.log([...tally].map(([k, v]) => `${k} ${v}`).join(', '));
