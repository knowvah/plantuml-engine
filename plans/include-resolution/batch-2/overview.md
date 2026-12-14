# Batch 2: the interpreter

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T2](T2-path-system.md) | Port `PathSystem` and its folders | inline | `src/core/nio/`, `tests/unit/core/nio/` | T1 | [x] |
| [T3](T3-include-executor.md) | Folder, identity, selector and line filters | inline | `src/core/tim/{IncludeExecutor,DiagramExtractor,UncommentReadLine,StartUtils,TContext}.ts`, their tests | T2 | [x] |
| [T4](T4-theme-lookup.md) | Themes through the same lookup | inline | `src/core/tim/{EaterTheme,ThemeExecutor,TContext}.ts`, their tests | T3 | [x] |

Serial: T3 and T4 both write `TContext.ts` and the gate's rows.

Close: `sync` agrees on 88 of 93 rows. The `hosted` and `async` rows do not reach their target here, because the walk is
still the old one. A row of those two ways that agreed on the base must still agree, `import-folder` excepted.

Then the README gates, the journal, a tick here and in the README.

Observability and rollback: in each task file.
