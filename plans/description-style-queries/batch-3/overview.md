# Batch 3: leaves and clusters (#250)

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T5 | Leaves read only their own styles (title/stereo/body), with the entity's colours; the leaf theme fallbacks go | typescript-pro (foreground) | `renderer-entity.ts`, `description-entity-image.ts`, `description-cluster-header.ts`, `layout.ts`, `description-entity-style.ts` | T4 | [x] |
| T6 | Clusters read `Cluster#getStyle` and `ClusterHeader`'s styles, including `Shadowing` (#250); the cluster theme fallbacks go | typescript-pro (foreground) | `renderer-cluster.ts`, the cluster call sites of `description-elk-adapter.ts` | T5 | [x] |

Serial. T5 and T6 may land as one unit when the snapshot cannot separate them (push-forward; journal it).

Batch close: README gates, survey, census; the description-style gate's #250 rows should be ZERO after T6.
