# Batch 5: downstream forks, retire the copies

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T10](T10-downstream.md) | Layout/ELK/uid helpers call core through the back-pointers | typescript-pro | `description-elk-adapter.ts`, `ast-link.ts`, `renderer-uid.ts`, `layout-classify.ts`, `tests/helpers/description-model.ts` (new) | T9 | [x] |
| [T11](T11-retire.md) | Delete the dead copies; the fitness test | typescript-pro | dead files under `src/diagrams/description/`, `tests/architecture/cuca-model-description.test.ts` | T10 | [x] |

## Batch close

Task contract "Batch close", with the survey. Journal the description fork count (target 0).
