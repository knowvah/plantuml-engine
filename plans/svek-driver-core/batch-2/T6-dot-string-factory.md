# T6: `DotStringFactory`

**Upstream:** `svek/DotStringFactory.java` (690). **Writes:** `src/core/svek/DotStringFactory.ts` (+ siblings such as
`dot-string-factory-solve.ts`), `tests/unit/core/svek/DotStringFactory.test.ts`.

## Steps

1. Constructor (`:77-83`), `getBibliotekon`, `setNewrank`, `isLayoutComplete` (port it; journal what "complete" means
   for a `DotLayoutResult`), `getHorizontalDzeta`/`getVerticalDzeta` (`:117-139`), `getMinRankSep`/`getMinNodeSep`
   (`:269-287`, today `activity-legacy-spacing.ts`).
2. `createDotString` (`:141-233`) → the `DotInputGraph` (D2): graph attributes (nodesep/ranksep from the dzetas,
   `remincross`, `searchsize`, rankdir, splines via `dot-splines.ts`, `newrank`), `manageMinMaxCluster` (`:234-267`), the
   root cluster's `printInternal` through core `Cluster`, `lines0`/`lines1` through `SvekEdge#appendLine`.
3. `getSvg` → `layoutGraph(graph)`; `getGraphvizVersion`/`illegalDotExe`/`getDotExe` have no executor here: port each as
   the constant answer the seam implies, citing why, or journal it unreachable after reading it.
4. `solve` (`:393-493`): node positions (`SvekNode#moveSvek`, polygons `:411-421`), cluster rectangles and titles
   (`getClusterIndex` `:664-676`), every line's `solveLine`, then `alignEdgesAtLabelNodes` (`:500-518`),
   `alignEdgesThroughLabel`, `insertCornersForAlignment`, `rebuildPathWithCorners` (`:519-662`). No engine reaches the
   label-node alignment yet (it serves node-style labels, #236): port it with direct unit tests.
5. `moveDelta` (`:678-690`).

## Acceptance

- Given each legacy activity golden, when a `DotStringFactory` is filled from the engine's nodes and edges and
  `createDotString` runs, then the `DotInputGraph` deep-equals the one the engine hands `layoutGraph` today (the
  snapshot's `dots[0]`).
- Given the solved layout, then node, edge and cluster positions equal the engine copy's geometry
  (`solveActivityLegacy`) to the last digit.
- Given a hand-built graph with a label node between two edges, then `alignEdgesAtLabelNodes` produces the corner
  points `DotStringFactory.java:561-608` computes (expected values derived from the Java in the test's comment).

Observability: N/A. Rollback: Reversible.
