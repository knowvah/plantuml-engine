# Batch 3b: resolver and compiler

Continues the batch before it; same rules.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T10 | `Scope`, `Resolver` | typescript-pro | `src/core/sanskrit/{Scope,Resolver}.ts`, tests | T9b | [x] |
| T11a | `Op`, `Code`, `CodeGen` part 1 (module, names, functions, classes) | typescript-pro | `src/core/sanskrit/{Op,Code,CodeGen*}.ts`, tests | T10 | [x] |
| T11b | `CodeGen` part 2 (statements, expressions, calls, comprehensions) | typescript-pro | `src/core/sanskrit/CodeGen*.ts`, tests | T11a | [x] |

See the previous part's overview for the interface outputs.
