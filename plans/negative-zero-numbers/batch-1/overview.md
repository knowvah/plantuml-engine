# Batch 1: the rule, the gate

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-trim-zeros.md) | `trimZeros` turns `-0` into `0` | inline | `svg-format.ts`, its unit test, one JSDoc in `svg-graphics-core.ts`, `docs/catalog.md` | T0 | [x] |
| [T2](T2-gate.md) | The refusal sweep rejects `-0` in a numeric attribute | inline | `tests/helpers/svg-negative-zero{,.test}.ts`, `refusal-coverage-gate.ts`, `refusal-coverage.test.ts`, `docs/catalog.md` | T1 | [x] |

T2's gate is red without T1, so the tasks are serial. Close with the README gates, tick this table and the README, and
journal the counts and the close sha.
