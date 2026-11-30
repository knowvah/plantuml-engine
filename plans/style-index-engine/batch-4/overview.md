# Batch 4: #2997, style errors at their own line, boolean Shadowing

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T14](T14-gate.md) | The `style-2997` authored gate: upstream's 24 fixtures + probes, jar oracles | orchestrator | `tests/fixtures/style-2997/*`, `tests/oracle/svg-conformance/style-2997.authored.test.ts` | T13 | [x] |
| [T15](T15-error-line.md) | `errorAt`: a style error points at its own line; `cov-err-style` conformant | typescript-pro | `src/core/style-command.ts`, `src/core/command/CommandExecutionResult.ts`, the error-page trace cut, baselines | T14 | [x] |
| [T16](T16-shadowing.md) | `Shadowing true|yes|false|no` in `<style>`; non-numeric values are `NaN` | typescript-pro | `src/core/style/Style.ts`, `src/core/style/ValueImpl.ts`, tests | T14 | [x] |

T15 and T16 write disjoint files; run them serially anyway (one writer at a time).

## Batch close

Task contract "Batch close", with the survey.
