# Batch 4: entity attributes, json, notes

Run in order. After this batch the `Map<Entity, State>` side record from T3a is gone: every field the projection writes
comes from the diagram.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T7a](T7a-attributes.md) | Display, stereotype, stereotags, colours, url on `Entity` | typescript-pro | `state-commands.ts`, `state-commands-declarations.ts`, `state-parse-state.ts`, `state-ast-from-diagram.ts` | T5 | [x] |
| [T7b](T7b-body-json.md) | Body lines through the `Bodier`; json leaves through `BodierJSon` | typescript-pro | `state-commands*.ts`, `state-json-commands.ts`, `state-ast-from-diagram.ts` | T7a | [x] |
| [T8](T8-notes.md) | Notes as `NOTE` entities and their links | typescript-pro | `ast-notes.ts`, `state-notes.ts`, `state-commands-notes.ts`, `state-note-multiline.ts`, `state-link-note-merge.ts`, `state-ast-from-diagram.ts` | T7b | [x] |

All paths are under `src/diagrams/state/`.

## Batch close

Task contract "Batch close", with the survey. Journal the AST snapshot total and the state fork count.
