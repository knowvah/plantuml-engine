# Batch 5: members

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T17](T17-label-members.md) | Gate rows for #252, #254 and #278 | orchestrator | `tests/fixtures/description-label-members/` and its gate (new) | T16 | [x] |
| [T18](T18-node-style-model.md) | #236, the model: the label as an entity between two links | orchestrator or `typescript-pro` | `src/diagrams/description/{description-node-style,link-entities}.ts` | T16 | [x] |
| [T19](T19-node-style-draw.md) | #236, the image, the ids and the orphan rule | same | `src/diagrams/description/{description-leaf-image,renderer-entity}.ts`, gates | T18 | [x] |

Close: the task contract's batch close, survey included.
