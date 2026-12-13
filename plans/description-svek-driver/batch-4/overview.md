# Batch 4: the move

T11 proved that the core driver builds the same graph, so every failure here is in the read-back or the drawing. From
here on the description snapshot may move, and only toward the jar (`jar-ward.mts`).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T12](T12-layout.md) | Lay out through the core maker; read `DescriptionGeometry` back | orchestrator or `typescript-pro` | `src/diagrams/description/{layout,description-svek-read}.ts`, retire `link-order.ts` and the DOT builders | T11 | [x] |
| [T13](T13-edges.md) | Lines drawn by core `drawEdges` | same | `src/diagrams/description/{description-svek-lines,renderer,renderer-draw-sequence}.ts`, retire `renderer-edge.ts`, `link-edge-attrs.ts`, `layout-geo-post.ts`, `link-note-*.ts` | T12 | [x] |
| [T14](T14-clusters-notes.md) | Cluster boxes, port clusters, notes and KERMOR notes from the solved pass | same | `src/diagrams/description/{description-svek-read,renderer-cluster,renderer-note-opale}.ts`, retire `frontier-cluster-bbox.ts`, `layout-cluster-boxes.ts`, `renderer-cluster-note.ts` | T13 | [x] |
| [T15](T15-phantom-uids.md) | Phantom groups and uids from the core diagram | same | `src/diagrams/description/{renderer-uid,namespace-groups}.ts`, `tests/architecture/cuca-model-description.test.ts` | T14 | [x] |
| [T16](T16-elk.md) | The ELK adapter reads the core model; `layout-classify.ts` retires | same | `src/diagrams/description/description-elk-adapter.ts`, retire `layout-classify.ts`, `layout-dot-tree.ts` | T15 | [x] |

T12 to T16 run one at a time. Close: the task contract's batch close, survey included. Journal the component and usecase
verdict counts (before and after) and every `jar-ward.mts` row.
