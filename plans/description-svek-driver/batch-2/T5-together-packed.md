# T5: `together`, packed groups, and the two group types

**Context.** Gaps 8, 9 and 11 (D6). `compareStructural` does not compare `together`, so the spike gave no count for it:
this task's own tests are the only guard until T12's snapshot.

**Upstream (pin):** `svek/Cluster.java:533-600` (`printTogether`, `printCluster2`, `addTogetherWithParents`);
`svek/ClusterDotString.java:70-88` (`isPacked`: the body is printed with no cluster around it);
`svek/GraphvizImageBuilder.java:417-445` (`printGroups`, `printGroup`); `abel/Together.java:39-51`.

**Writes:** `src/core/svek/{DotStringFactory,cluster-dot-string,GraphvizImageBuilder,SvekNode}.ts` and tests.

**Read:** `src/core/graph-layout.types.ts:100-105, 377-440` (`together`, `DotInputTogether`);
`src/diagrams/description/together.ts` and `description-packed-groups.ts` (the copies).

## Steps

1. `SvekNode#appendShape` and `printClusters` set `together` on nodes and clusters; `createDotString` lists every block
   with its `parentId`, in `printCluster2`'s order (nodes first, then children, parents added before).
2. A packed cluster is left out of `clusters`; its nodes and children belong to its parent.
3. Remove `printGroup`'s throw for `DOMAIN` and `REQUIREMENT`: upstream skips only `CONCURRENT_STATE` (`:434-436`).

## Acceptance
- Given the sources in `tests/unit/description/together.test.ts`, when the core driver builds the DOT, then
  `togethers`, and every node's and cluster's `together`, equal description's own.
- Given `gerebe-26-neli152`, `dei-domain-group` and `dei-requirement`, when `spike-core-dot.mts` runs, then each is
  EQUAL.
- Given the five engines, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
