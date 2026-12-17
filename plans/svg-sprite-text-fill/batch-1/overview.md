# Batch 1: mirror `SvgNanoParser.java:310`

One task, inline: one function, one test file, one gate. No parallelism (nothing independent to split).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | Unset `<text>` fill draws black; six authored rows at 0 | inline | `src/core/klimt/sprite/svg-nanoparser-shapes.ts`, `tests/unit/core/klimt/sprite/SvgNanoParser.test.ts`, `tests/fixtures/svg-sprite-text-fill/`, `tests/oracle/svg-conformance/svg-sprite-text-fill.authored.test.ts` | T0 | [x] |

Spec: [T1-text-fill.md](T1-text-fill.md). Close the batch with the README gates.

Observability: N/A. Rollback: Reversible (per task, in the spec).
