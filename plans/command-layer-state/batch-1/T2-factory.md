# T2: `PSystemCommandFactory`, `ProtectedCommand`, `errorAt`

**Context.** Core has the command base classes but no factory. Eight engines copied the loop.

**Task.** Port, per D2:
- `$J/command/PSystemCommandFactory.java`: `createSystem` (`:144-180`: the passes, `startingPass`, the walk restarted per
  pass), `finalizeDiagram`'s `checkFinalError` (`:182-202`), `executeFewLines` (`:204-232`), `traceUpTo` (`:239`),
  `getSyntaxErrorMessage` (`:254`, already `parse-refusal.ts#syntaxErrorMessageOf`), `getCandidate` (`:317`).
- `$J/command/ProtectedCommand.java:54-77`: a throw inside `execute` becomes
  `You should send a mail to plantuml@gmail.com with this log (V<version>) <throwable>`. `claim` runs outside it.
- `$J/command/CommandExecutionResult.java`: `errorAt(error, location)` and `getErrorLocation()`.

A refusal goes through `refuse`: a syntax error at `refusedAt(source, i)`; an execution error at
`refusedAt(source, i, last)`, `last` being the command's last line, or the error location's line when the result has one;
a final error at `finalRefusedAt(source)`. `consumed` counts the trace, as `TimingDiagramFactory.ts` does. The style hook
(`executeDeclarationsBefore`) runs on the first pass only, with one last call after the pass
(`parser.ts#parseState` does that today). Start and end directives in a hand-built source are skipped.

**Write-set:** `src/core/command/{PSystemCommandFactory,ProtectedCommand,CommandExecutionResult}.ts`,
`tests/unit/core/command/{PSystemCommandFactory,ProtectedCommand}.test.ts`.
**Read-set:** `src/diagrams/timing/TimingDiagramFactory.ts`, `src/core/klimt/sprite/ListSpriteDiagramFactory.ts`,
`src/core/{parse-refusal,command/multiline-candidate,style/style-dispatch}.ts`, `src/diagrams/state/parser.ts`.

**Decisions:** D2, D3, D8. **Interface outputs:** the batch overview's contract.

**Acceptance.** Use a small fake system with two passes.
- Given a command eligible on TWO only, when the source is parsed, then it claims its line on ONE and TWO and executes
  once, on TWO.
- Given two commands that match a line, then the first registered runs.
- Given a multi-line command whose `executeNow` returns an error, then the refusal is `execution`, names the closing
  line, and its `consumed` counts through that line. Given an unclosed multi-line command, then later commands are tried.
- Given a command that throws `Error('boom')`, then the refusal's message starts with
  `You should send a mail to plantuml@gmail.com with this log (V` and ends with `boom`.
- Given a line no command claims, then the refusal is `syntax` with `Syntax Error?` at that line.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
