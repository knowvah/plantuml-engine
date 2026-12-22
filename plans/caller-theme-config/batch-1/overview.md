# Batch 1: config lines

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| [T1](T1-fixtures.md) | Jar oracles for caller themes, and their gate | orchestrator | `tests/fixtures/caller-theme/`, `caller-theme.authored.test.ts` | T0 | [x] |
| [T2](T2-insert.md) | Insert config lines; named themes use them | typescript-pro | `theme-config.ts`, `BlockUmlBuilder.ts`, `preprocessor.ts`, `include-resolver.ts`, `index.ts`, `build-theme.ts` | T1 | [x] |
| [T3](T3-fields.md) | Root and colour fields to lines | typescript-pro | `theme-config-fields.ts` and its test | T2 | [x] |
| [T4](T4-graph-elements.md) | Graph and element fields to lines | typescript-pro | `theme-config-{graph,elements}.ts` and tests | T3 | [x] |
| [T5](T5-partial-switch.md) | `Partial<Theme>` uses them; Stage 4 keeps the unmapped fields | typescript-pro | `theme-config.ts`, `build-theme.ts`, integration tests | T4 | [x] |

Serial. After this batch no render is tagged with a caller theme, and the whole tier is dead code.
