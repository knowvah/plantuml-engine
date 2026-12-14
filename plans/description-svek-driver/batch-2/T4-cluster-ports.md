# T4: clusters that hold ports

**Context.** 42 inputs throw `unported: ClusterDotString#printRanks for a cluster with ports (#335)` (gap 2, D6).

**Upstream (pin):** `svek/ClusterDotString.java:130-140, 172-183, 226-285` (`hasPort`, `printRanks`, the `za` chain,
`empty()`); `svek/ClusterDotStringKermor.java:123, 154, 231-247` (rank
groups with no chain); `svek/SvekNode.java:168-250`
(`appendLabelHtmlSpecialForPort`); `svek/FrontierCalculator.java`; `svek/Cluster.java`
(`manageEntryExitPoint`). `PortoutRanking` is **not** at the pin (D11).

**Writes:** `src/core/svek/cluster-dot-string.ts` (remove the throw at `:203-208`), `src/core/svek/SvekNode.ts` (the
port table: it needs the label width, `getMaxWidthFromLabelForEntryExit`, from the image), and the solve half where a
cluster with ports is refitted (`svek-edge-line.ts`, `cluster-layout.ts`). Tests beside each.

**Read:** `src/core/graph-layout-build-portcluster.ts` and `graph-layout-cluster.types.ts` (`portRanks`,
`portAnchorId`, `portRanksLabelOnEe`); `src/diagrams/description/layout-dot-tree.ts:79-160, 346-395` and
`frontier-cluster-bbox.ts` (the copies); state's entry/exit arm, which is already in core
(`cluster-dot-string.ts#printEntryExit`).

**Interface output (consumed by T11):** the optional image member that gives a port's label width, declared on
`SvekNodeImage`: `getMaxWidthFromLabelForEntryExit?(stringBounder: StringBounder): number`.

## Steps

1. Port the DOT half: with a port, `ee` carries no label and the title moves to `empty()`'s `shape=rect` node; each
   rank's entries are chained and the last one links to `empty()`.
2. Port the node half: wider than 40, the `PORT="P"` table with its flanking cells; otherwise the small `rect`.
3. Under kermor, only the two rank groups are written: no chain and no `empty()` node.
4. Port the solve half, so `ClusterLayout#getRectangleArea` answers what `FrontierCalculator` gives.

## Acceptance
- Given a `component` holding one `portin` and one `portout`, when `printClusters` runs, then `portRanks` is
  `[{rank:'source'}, {rank:'sink'}]` with those ids, and the `DotInputGraph` equals description's own for the same
  source.
- Given a port whose label is wider than 40, then its node is `shape: 'plaintext'` with description's `portPad`.
- Given gap 2's 42 inputs, when `spike-core-dot.mts` runs, then all are EQUAL or differ only by another gap's row.
- Given the state goldens with entry and exit points, then state DOT parity stays EQUAL.

Observability: N/A. Rollback: Reversible.
