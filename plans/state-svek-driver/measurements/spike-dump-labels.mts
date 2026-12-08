/**
 * ssd spike: run each parsed state diagram's root pass through the core svek driver (the STATE simplifier skipped),
 * with state's leaf images (D2), and compare its DOT structurally with state's own last graph. Flat inputs only.
 * Usage: npx tsx plans/state-svek-driver/measurements/spike-core-dot.mts <puml>...
 */
import { readFileSync } from 'node:fs';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { setLayoutInputObserver, type DotInputGraph } from '../../../src/core/graph-layout.js';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { CucaDiagramFileMakerSvek } from '../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { svekDriverSeamsOf } from '../../../src/core/svek/svek-driver-seams.js';
import { stateLeafImageOf } from '../../../src/diagrams/state/state-leaf-image.js';
import { compareStructural, dotInputToStructural } from '../../../tests/oracle/svek-dot.js';
import { themedIncludeStore } from '../../../tests/helpers/theme-packages-store.js';

const verbose = process.argv.includes('-v');
let equal = 0;
let total = 0;
for (const file of process.argv.slice(2).filter((a) => a !== '-v')) {
  let captured: { ast: any; theme: any; measurer: any } | undefined;
  const orig = statePlugin.layoutSync!;
  (statePlugin as any).layoutSync = (ast: any, theme: any, measurer: any) => {
    captured = { ast, theme, measurer };
    return orig(ast, theme, measurer);
  };
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    renderSync(readFileSync(file, 'utf8'), { measurer: new DeterministicMeasurer(), includeStore: themedIncludeStore() });
  } catch {
    // error page
  }
  const stateGraphs = graphs.splice(0);
  (statePlugin as any).layoutSync = orig;
  if (captured === undefined || stateGraphs.length !== 1) {
    setLayoutInputObserver(undefined);
    continue;
  }
  total++;
  try {
    const diagram = captured.ast.diagram;
    const seams = {
      ...svekDriverSeamsOf(captured.measurer),
      leafImageOf: stateLeafImageOf(captured.ast, {
        theme: captured.theme,
        measurer: captured.measurer,
        skinParam: diagram.getSkinParam(),
      }),
    };
    (new CucaDiagramFileMakerSvek(diagram) as any)
      .imageBuilder(seams)
      .buildImage(seams.stringBounder, diagram.getDotStringSkek());
    for (const [n,g] of [["state",stateGraphs[0]!],["core",graphs.at(-1)!]] as const) for (const e of g.edges as any[]) { const { points, ...rest } = e; if (JSON.stringify(rest).includes("abel")) console.log(n, JSON.stringify(rest).slice(0,400)); } const diff = compareStructural(dotInputToStructural(stateGraphs[0]!), dotInputToStructural(graphs.at(-1)!));
    const ok = diff.structurallyEqual && diff.maxSizeDeltaIn < 1e-6;
    if (ok) equal++;
    if (!ok || verbose) console.log(`${file}: ${Object.entries(diff).filter(([, v]) => v === false || (typeof v === 'number' && v > 1e-6)).map(([k, v]) => `${k}=${String(v)}`).join(' ')}`);
  } catch (e) {
    console.log(`${file}: THROW ${String(e).slice(0, 300)}`);
  } finally {
    setLayoutInputObserver(undefined);
  }
}
console.log(`flat ${total} equal ${equal}`);
