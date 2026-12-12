# T21: `PythonRunner`

**Read** (pin, whole): `tim/PythonRunner.java` (388). D6, D9. The TIM builtins it reuses: port `Feature.ts`,
`Getenv.ts`, `RandomFunction.ts`, `FileExists.ts`, `EaterLog.ts`; the warning type the port uses for deprecation
warnings (`grep -rn "declared without '\\$'" src/core/tim`).

## Steps
1. Port the class: the `puml` module (`version`, `edition` (D9), `args`, `metadata`, `filename`, `dirpath`,
   `filedate`, `xargs`, `feature`, `getenv`, `file_exists`, `log`, `warning`, `random`, `resource`, `theme`, `emit`,
   `macro`, `_text`, the special-character functions), the globals (`math`, `json`, `time`, `datetime`, `color`,
   `emit`, `macro`), `setMaxSteps(10000000)`, `print` dropped (`PythonRunner.java` comment at the `Interp`
   construction).
2. Security-sensitive members (`getenv`, `file_exists`, `resource`) go through the port's existing security seams
   (`src/core/security/`), exactly as the legacy builtins they mirror; the browser has no environment.
3. `run` maps a Python error to `EaterExceptionMessage` with the diagram line (`translate`, `locate`).
4. Tests: each `puml.*` member; `run` returning emitted lines; error location mapping; step limit message.

## Acceptance
- Given `!emit("title " + type(puml.version).__name__)` run through `run`, then `["title str"]`.
- Given a chunk whose third line raises, then `EaterExceptionMessage.at` is that diagram line.
- Given `puml.random(5)` with a seeded env, then the same value `%random(5)` gives at the same draw.

Observability: N/A. Rollback: Reversible.
