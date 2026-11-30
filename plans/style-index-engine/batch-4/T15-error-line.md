# T15: a style error points at its own line

**Java (96380842043):** `command/CommandStyleMultilinesCSS.java` (the `try`/`catch (StyleParsingException e)` →
`CommandExecutionResult.errorAt(..., body.getAt(line))`), `command/CommandExecutionResult.java` (`errorAt`,
`getErrorLocation`), `command/PSystemCommandFactory.java` (`errorLocation` replaces the block's first line;
`traceUpTo` cuts the trace at it; `getSyntaxErrorMessage` for a lone `<style>`, already ported by the re-pin, check
it). Read them with `git -C ~/git/knowvah/plantuml show 96380842043 -- <path>`, then at HEAD.

**Writes:** `src/core/style-command.ts`, `src/core/command/CommandExecutionResult.ts`, the error-page builder that
takes the trace (find it: `grep -rn "styleCutOf\|skinCutOf" src/core`), `oracle/goldens/svg-{chart,packet}/
authored-baseline.json` (the `cov-err-style` rows), tests.

Notes:
- The port hoists `<style>` out of the body (`style-command.ts` header). The error line is the block's opening line
  plus 1 plus `getLine()` (the body starts after `<style>`), when `0 <= line < body.size()`; otherwise the old
  behaviour (the exception propagates, the block's first line). Quote each branch.
- `CommandStyleSingleLineCSS` and `CommandStyleImport` did not change in that commit: check, and leave them.
- The `StyleExtractor` factories (json family, files) still catch and log (`JsonDiagramFactory.java:99-103`): no change.

## Acceptance
- Given `tests/fixtures/chart/cov-err-style.puml` and `tests/fixtures/packet/cov-err-style.puml`, then each is
  conformant: `Error in style definition: Unexpected character '{'`, `(line 3)`, trace ending at `foo { { }`.
- Given every `style_error_*` row of the `style-2997` gate, then it is `ZERO` (an error pair, same message and line).
- Given the full survey, then 0 lost.

Observability: N/A. Rollback: Reversible.
