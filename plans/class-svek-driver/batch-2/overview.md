# Batch 2: what core lacks

Core only: class still lays out through its own path, so its snapshot must show 0 diffs, as must the other four engines.
Each task is proved with unit tests and with the spike's rows of its gap turning EQUAL.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T3](T3-roles.md) | Role labels: the block, its room, and both labels at one end | orchestrator or `typescript-pro` | `src/core/svek/{RoleLabels,GraphvizImageBuilder,svek-edge-texts,svek-edge-input,SvekEdge}.ts` | T2 | [x] |
| [T4](T4-kal.md) | `Kal` and `LineOfSegments` | same | `src/core/svek/{Kal,LineOfSegments}.ts` (new), `src/core/abel/Kal.ts`, `src/core/svek/{SvekNode,SvekEdge,SvekResult,svek-edge-line}.ts` | T3 | [x] |
| [T5](T5-cluster-header.md) | The cluster header's visibility icon and legend | same | `src/core/svek/ClusterHeader.ts` | T4 | [x] |
| [T6](T6-edge-drawing.md) | `LinkConstraint`, corner radius, lollipop impact, the reversed spline | same | `src/core/cucadiagram/LinkConstraint.ts`, `src/core/svek/{SvekEdge,svek-edge-solve,svek-result-edges}.ts`, `src/core/klimt/shape/DotPath.ts` | T5 | [x] |
| [T7](T7-width-protected.md) | `sameClassWidth`; group inheritance | same | `src/core/svek/{GraphvizImageBuilder,SvekResult,EntityImageProtected}.ts`, `src/core/dot/Neighborhood.ts`, `src/core/skin/CucaSkinParam.ts` | T6 | [x] |

The tasks share `SvekEdge.ts`, `SvekResult.ts` and `GraphvizImageBuilder.ts`, so they run one at a time. A test helper
`tests/helpers/class-core-dot.ts`, modelled on `tests/helpers/description-core-dot.ts`, comes with T3.

Close: the task contract's batch close, survey included. Journal the spike totals.
