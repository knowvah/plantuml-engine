# Batch 2: writers and types

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| [T3](T3-writers.md) | Nothing fills the fields from a document | inline | `src/core/skinparam-*.ts`, `style-map-*.ts`, tests | T2 | [x] |
| [T4](T4-public-type.md) | The fields leave `Theme` and the config table | inline | `theme-graph-colors-{a,c}.ts`, `theme-config-graph.ts`, tests | T3 | [x] |
| [T5](T5-doc-comments.md) | Correct the doc comments the frozen d.ts kept wrong | inline | doc comments in five `src/core` files | T4 | [x] |

Serial: T4 needs every writer gone to compile, and T5 edits the same files as T4.

Observability: N/A. Rollback: Reversible. Each task file says the same.
