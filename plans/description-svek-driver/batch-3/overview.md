# Batch 3: the model core reads

Description's commands must build what upstream's build, because core reads the model and not the AST. Description still
lays itself out, so its snapshot stays at 0 diffs.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T8](T8-skin-param.md) | `DescriptionSkinParam` answers `SvekSkinParam` and `LeafImageSkinParam` | orchestrator or `typescript-pro` | `src/diagrams/description/description-skin-param.ts` | T2 | [x] |
| [T9](T9-link-model.md) | Links carry label, arrow, colours, stereotype and note as upstream | same | `src/diagrams/description/{link-entities,parse-state-notes}.ts` | T6, T8 | [x] |
| [T10](T10-groups-pragma.md) | Anonymous groups, `!pragma`, KERMOR group notes | same | `src/diagrams/description/{parse-state-entities,command-table-directives,parse-state-notes}.ts` | T8 | [x] |
| [T11](T11-leaf-image.md) | The `leafImageOf` adapter; core DOT equals description's on every input | same | `src/diagrams/description/description-leaf-image.ts` | T3-T10 | [x] |

Close: the task contract's batch close, survey included.
