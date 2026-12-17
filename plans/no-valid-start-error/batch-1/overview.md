# Batch 1: port the unclosed type and the image

Serial: T2 consumes T1's `readBlockUmls`. Inline, one commit each; no parallelism (two small dependent tasks).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | `unclosedDiagramType` at the end of the split; `readBlockUmls` | inline | `src/core/BlockUmlBuilder.ts`, `tests/unit/core/BlockUmlBuilder-unclosed-type.test.ts`, `docs/catalog.md` | T0 | [x] |
| T2 | `noValidStartSvg`, the three `src/index.ts` sites, 12 jar rows, Welcome pins flipped | inline | `src/core/error/error-diagrams.ts`, `src/index.ts`, `tests/fixtures/no-valid-start/*`, `tests/integration/no-valid-start.test.ts`, `tests/unit/core/error/no-valid-start-message.test.ts`, `tests/integration/sequence.test.ts`, `tests/e2e/rendering.spec.ts`, `tests/helpers/error-diagram.ts`, `docs/catalog.md` | T1 | [x] |

Close the batch with the README gates, `npm run test:e2e` included.
