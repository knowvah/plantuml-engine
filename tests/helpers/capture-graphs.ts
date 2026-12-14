/** The graphs `run` hands the layout seam, in order; the observer is always released. */
import { setLayoutInputObserver, type DotInputGraph } from '../../src/core/graph-layout.js';

export function captureGraphs(run: () => void): DotInputGraph[] {
  const graphs: DotInputGraph[] = [];
  setLayoutInputObserver(({ graph }) => graphs.push(graph));
  try {
    run();
  } finally {
    setLayoutInputObserver(undefined);
  }
  return graphs;
}
