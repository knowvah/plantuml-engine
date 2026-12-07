# T9b: legacy activity draws through core `SvekResult`

**Upstream:** `svek/SvekResult.java:69-135`, `svek/Cluster.java#drawU`, `SvekEdge.java:882-` (`drawU`, already the core
drawing half).

**Writes:** `src/diagrams/activity-legacy/{renderer,renderer-edge,renderer-cluster,renderer-opale}.ts`; delete
`renderer-svek-result.ts`; tests under `tests/unit/activity-legacy/` that import it.

## Steps

1. The renderer draws the core `SvekResult` returned by the maker and sizes the document from its
   `calculateDimension`. `renderer-edge.ts#edgeInputOf` (the bridge from the copy's edge geometry to `SvekEdgeInput`)
   goes when `SvekEdge` constructs its own input (T5); `renderer-cluster.ts` and `renderer-opale.ts` keep only what is
   cluster- or note-layer work (#302, #304), citing that layer.
2. Regenerate the fork pin (entries only removed) and run the catalog.

## Acceptance

- Given every `oracle/goldens/svg-activity-legacy` row, then its ratchet result is unchanged.
- Given the snapshot `--engines activity-legacy,cheneer`, then 0 differences.
- Given `cuca-fork-pin.json`, then `src/diagrams/activity-legacy` has no fork of `SvekResult`, `SvekEdge`,
  `Bibliotekon` or any class T3-T8 added, or each remaining one is named with its owning umbrella in the journal.

Observability: N/A. Rollback: Reversible.
