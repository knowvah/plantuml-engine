# Batch 7: retire the cascades

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T15 | Delete the class cascade files; keep the shared writers | typescript-pro | `src/core/style-cascade-*.ts`, `style-map-theme.ts`, `build-theme.ts`, `skinparam-supersedes-cascade.ts` | T13, T14 | [x] |
| T16 | Fitness test, fork pin, dead fields | orchestrator | `tests/architecture/class-style-queries.test.ts`, `cuca-model-class.test.ts` | T15 | [x] |

Serial.
