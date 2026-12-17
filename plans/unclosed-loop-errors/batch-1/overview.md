# Batch 1: pin the rows

One task, inline: one test file and its fixtures. No parallelism (nothing independent to split).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | Upstream T03 + authored nested/mixed rows held by `unclosed-loops.test.ts` | inline | `tests/unit/core/tim/unclosed-loops.test.ts`, `tests/fixtures/python/probes/`, `tests/fixtures/vega-preproc/`, `plans/unclosed-loop-errors/measurements/fixtures/` (moved out) | T0 | [x] |

Spec: [T1-unclosed-rows.md](T1-unclosed-rows.md). Close the batch with the README gates.

Observability: N/A. Rollback: Reversible (per task, in the spec).
