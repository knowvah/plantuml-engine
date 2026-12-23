# Batch 2: the move

Class draws at 1x and core scales it. This closes #344, #198 and #406.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T3](T3-export-through-core.md) | Class exports through `exportTo`; the member gate rows | inline | `src/diagrams/class/{layout,index,renderer,class-cluster-header,class-geo-geometry-types}.ts`, `src/core/{assemble-svg,svg-format}.ts`, tests | T2 | [x] |
| [T4](T4-delete-scaler.md) | Delete the geometry scaler and the factor resolver | inline | `src/diagrams/class/class-scale-geo*.ts`, `class-layout-scale-resolve.ts`, their tests | T3 | [x] |

Close: the task contract's batch close. Scaled multi-page inputs may still be open: T5 closes them. Journal each.
