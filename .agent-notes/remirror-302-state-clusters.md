# #302 step 1: state clusters through core `Cluster#drawU`

## Observation: the state string cluster renderers were dead before they were deleted
- **Context**: Moving state's cluster drawing to core (`core/svek/cluster-draw-state.ts`, `svek-result-cluster.ts`).
- **Finding**: With clusters drawn by `state-svek-lines.ts#drawPassCluster`, a probe throw placed in
  `renderer-composite-box.ts#renderComposite` for a cluster or frame geometry was never reached by the state survey
  (299 rows) or by `tests/unit/state`, `tests/oracle/svg-conformance` and `tests/unit/core/xdot-export`. The only
  callers left were two hand-built geometries in `tests/unit/state/renderer.test.ts`.
- **Impact**: A hand-built `StateNodeGeo` with `clusterHeaderHeight` set can no longer be rendered: the renderer asks
  the pass's core `ClusterLayout` for the cluster, and `tests/helpers/state-stub-passes.ts` has none. Cluster tests
  render a source.
- **Confidence**: High

## Observation: `PassAccumulator.clusters` was written and never read
- **Context**: Retiring the two `ClusterHeader` forks (`state-composite-header.ts`,
  `state-composite-description-block.ts`).
- **Finding**: Since ssd T10 the pass's DOT is core's (`ClusterDotString`, `ClusterHeader`). State still filled a
  `DotInputCluster` per cluster (label width and height, `innerMarginLevels`, `portRanks`, `nodeIds`) that nothing
  read. Removing it changed no state DOT (`dotEqual` identical on all 299 rows).
- **Impact**: `resolveMember` and `resolveClusterComposite` no longer take a parent cluster id; `addScopeNotes` takes
  no cluster.
- **Confidence**: High

## Observation: what state still measures for a cluster, and why
- **Context**: Deciding which cluster geometry fields to drop.
- **Finding**: `layout-ink-extent.ts` reads a cluster's `headerLines`, `clusterHeaderHeight`, `shadowing`, `usymbol`
  and `inkOverflow` off `StateNodeGeo`, because the pass's ink is still state's geometry walk (the `minMaxOf` seam in
  `svek-driver-seams.ts`). `bodyLines`, `color`, `url`, `stereotype` and `stateColors` are still copied onto a
  cluster's geometry by `state-composite-geo.ts#materializeCluster` and were not traced to a reader for a cluster.
- **Impact**: Superseded 2026-12-28: #303 step 1 moved the leaves only. The `minMaxOf` seam, the cluster half of
  `StateNodeGeo` and `clusterTextOf` (`state-composite-cluster.ts`) go when the state pass draws through core
  `SvekResult#drawU`, after #304's state notes (`remirror-303-state-images.md`). Check the five copied fields then.
- **Confidence**: Medium (the five fields were not traced)
