# Batch 5: downstream forks, retire the copies

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T9](T9-downstream-entity.md) | Layout helpers call core `Entity` methods through `State.entity` | typescript-pro | `state-composite-classify.ts`, `state-composite-detect.ts`, `state-composite-description-block.ts`, `state-entity-position.ts`, `ast.ts` | T8 | [x] |
| [T10](T10-retire.md) | Delete what is left of the copies; the fitness test | orchestrator | retired helpers, `tests/architecture/cuca-model-state.test.ts` | T9 | [x] |

All paths are under `src/diagrams/state/` unless they say otherwise.

## Batch close

Task contract "Batch close", with the survey. The state fork count of this layer must be 0.
