# Batch 4b: formatting, libraries, Java suites, residuals

Continues the batch before it; same rules.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T16 | `Fmt` (format specs, `%`-formatting, float repr) | typescript-pro | `src/core/sanskrit/Fmt*.ts`, tests | T2, T15 | [x] |
| T17 | `MathLib`, `JsonLib`, `TimeLib`, `DatetimeLib` | typescript-pro | `src/core/sanskrit/{MathLib,JsonLib,TimeLib,DatetimeLib*}.ts`, tests | T16 | [x] |
| T18a | Port the `sanskrit` Java test suites; add `uncaught/` and `cases/` to the ratchet | test-automator or typescript-pro | `tests/unit/core/sanskrit/*.test.ts`, ratchet lists | T17 | [x] |
| T18b | Empty the scripts ratchet: fix every residual at its origin | typescript-pro | `src/core/sanskrit/**`, ratchet list | T18a | [x] |

See the previous part's overview for the interface outputs.
