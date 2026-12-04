# T3: `DotData`, `Bibliotekon`, `ClusterManager`, `ColorSequence`

**Upstream:** `dot/DotData.java` (182), `svek/Bibliotekon.java` (221), `svek/ClusterManager.java` (74),
`svek/ColorSequence.java` (48).

**Writes:** `src/core/dot/DotData.ts`, `src/core/svek/{Bibliotekon,ClusterManager,ColorSequence}.ts`; delete
`src/core/abel/Bibliotekon.ts` and point `src/core/abel/{Link,LinkBase}.ts` (and any other importer) at the real
class; tests `tests/unit/core/dot/DotData.test.ts`, `tests/unit/core/svek/{Bibliotekon,ClusterManager}.test.ts`.

## Steps

1. `DotData`: constructor and every getter (`:54-182`), including `isDegeneratedWithFewEntities` (today a private copy
   in `activity-legacy/layout.ts:32-35`) and `getRootGroup`, `getLinks`, `getLeafs`, the portion shower and entity
   factory getters.
2. `Bibliotekon` whole: `createNode`, `getCluster`, `addLine` and its `first` ordering into `lines0`/`lines1`
   (`:87-114`), `addCluster`, `getNode`, `getNodeUid` (`:124-138`, today `activity-legacy-dot-ends.ts:33-36`),
   `getWarningOrError`, `getMaxX`, `allLines`, `lines0`, `lines1`, `allCluster`, `allNodes`,
   `getAllLineConnectedTo`, `getLine`, `getOnlyOther`, `getLeaf`. It holds `SvekNode`/`SvekEdge`; type those members
   against interfaces T4/T5 satisfy if the classes do not exist yet, and journal it.
3. `ClusterManager` (`:40-74`) whole: the root `Cluster` (core `Cluster.ts`), `getCurrent`, and the open/close group methods (`:50-64`).
4. `ColorSequence` (`:40-48`). `svek-dot-sequence.ts` keeps its own pre-pass for the DOT-text view; read both and
   journal whether the counter values agree (they must: the parity gates normalise ids, the layout uses them).

## Acceptance

- Given links `a->b`, `a->b` (same connections) and `b->c` added through `addLine` in that order, then `lines0()`/
  `lines1()` hold them in upstream's `first` order (assert the exact sequences).
- Given an entity created through `createNode`, then `getNodeUid(entity)` equals the node's uid; for a group with a
  special point, it returns the cluster's special point id (`Bibliotekon.java:126-137`).
- Given a diagram with no group, no link and exactly one leaf, then `DotData#isDegeneratedWithFewEntities(1)` is true
  and `(0)` is false.
- Given the full test suite, then `Link`'s port lookups still pass unchanged (the stub's one member was `getNodeUid`).

Observability: N/A. Rollback: Reversible.
