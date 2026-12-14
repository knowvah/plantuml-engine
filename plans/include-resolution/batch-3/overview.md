# Batch 3: the prefetch walk

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T5](T5-walk-folders.md) | The walk carries a `PathSystem` | inline | `src/core/{include-resolver,include-prefetch-walk,include-targets}.ts`, their tests | T4 | [x] |
| [T6](T6-computed-and-cycle.md) | Computed targets, and a selector above its own file | inline | the same files | T5 | [x] |
| [T7](T7-docs.md) | Documentation | inline | `DIVERGENCES.md`, `README.md`, `docs-site/guide/api.md`, JSDoc | T6 | [x] |

Serial: the tasks share files.

Close: 88, 88 and 81 of 93 rows agree. Then the README gates with `test:e2e` and `docs:build`, the journal, a tick here
and in the README.

Observability and rollback: in each task file.
