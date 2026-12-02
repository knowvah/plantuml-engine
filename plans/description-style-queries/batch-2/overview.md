# Batch 2: core query sites

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T4 | Port the query parts of `EntityImageDescription`, `Cluster#getStyle`, `ClusterHeader#getStyle`, the cardinality style into core (D3); no reader moves | orchestrator or typescript-pro | core `svek/image/EntityImageDescription*.ts`, `svek/Cluster.ts`, `svek/ClusterHeader.ts`, `style/style-reads.ts`, `description-entity-style.ts` | T1 | [x] |

Batch close: README gates and the survey (`verdict-diff.mjs <base>`: 0 lost). T4 must not move any output: snapshot 0
in all modes.
