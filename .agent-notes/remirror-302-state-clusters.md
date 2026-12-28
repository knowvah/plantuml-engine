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
- **Impact**: #303 retires the `minMaxOf` seam; the cluster half of `StateNodeGeo` and `clusterTextOf`
  (`state-composite-cluster.ts`) go with it. Check the five copied fields for readers then.
- **Confidence**: Medium (the five fields were not traced)

## Observation: non-state groups keep the group style's title alignment in `buildCluster`
- **Context**: `svek-result-cluster.ts#titleAlignmentOf`.
- **Finding**: Upstream's `clusterHeader.getTitleHorizontalAlignment()` is the title style's alignment for every
  diagram (`ClusterHeader.java:75-99`). `buildCluster` reads it that way for a state group with no `USymbol` only;
  the other callers (legacy activity, description's core pass) keep the group style's alignment they were conformant
  with.
- **Impact**: #302 steps 2 and 3 (description, class) should move their groups to the title style and drop the
  branch, with their own surveys.
- **Confidence**: High
