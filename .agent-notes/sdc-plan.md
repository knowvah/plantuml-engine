## Observation: upstream's browser build swaps only the graphviz executor
- **Context**: Planning #301 (svek driver into core), deciding whether to keep `layoutGraph(DotInputGraph)` as the seam.
- **Finding**: `svek/CucaDiagramFileMakerTeaVM.java` mirrors `CucaDiagramFileMakerSvek` line for line (same simplifier dispatch, `DotStringFactory`, `DotData`, `GraphvizImageBuilder`), and `DotStringFactory#getSvg` (`:317-331`) swaps only the executor (`GraphVizEngineJs.renderDotToSvg`). Maker choice: `net/atmp/CucaDiagram.java:475`.
- **Impact**: The port's `layoutGraph` seam sits at the same swap point; porting the driver classes does not require DOT text + SVG parsing (sdc D2).
- **Confidence**: High

## Observation: legacy activity and Chen EER are twin copies of the svek driver
- **Context**: Same planning survey.
- **Finding**: `activity-legacy-{links,spacing,edge-text,dot}.ts` and `cheneer-{links,spacing,edge-text,dot}.ts` duplicate `CucaDiagramFileMakerSvek#getOrderedLinks`, the dzetas, `SvekEdge`'s text construction and `GraphvizImageBuilder#buildImage`. The activity-legacy edge text already builds labels in `CreoleMode.SIMPLE_LINE` with the arrow style's `MaximumWidth` (the fix #252/#254 need elsewhere).
- **Impact**: The core port can be lifted from these two and proven on their 291 DOT goldens before state/description/class move.
- **Confidence**: High

## Observation: `src/core/svek/SvekEdge.ts` is over the 500-line hook limit
- **Context**: Same planning survey.
- **Finding**: 585 lines (drawing half only). The complexity hook blocks growing it; new `SvekEdge` code must go in siblings.
- **Impact**: sdc D3 names the siblings; any later task touching `SvekEdge.ts` must shrink it, not grow it.
- **Confidence**: High
