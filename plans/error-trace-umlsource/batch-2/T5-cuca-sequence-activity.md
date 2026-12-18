# T5: class, description, state, sequence, activity

## Context

T3's contract. These engines keep their own line state.

| Engine | Where the index comes from |
|---|---|
| class | `mergeStandaloneBraces` drops and joins lines: carry `traceIndexes` beside `positions`, into a `ParseState` field set with `currentLine`. Used by `refuseExecution`, `refuseSyntax`, `buildSyntaxRefusal`, `class-descriptive-leaf-command.ts`. `ast.errorLine` and the two `DiagramRefusal` throws (`class/index.ts`, `class-map-commands.ts`) need it too |
| description | `i`, and `last` for a block (`executionErrorSpan`); also `note-dispatch.ts` |
| state | `origLine` / `origIndex[i]`; the note opener (`state-note-multiline.ts`); the `final` refusal (D5) |
| sequence | `origIndex` in `runDispatchLoop`; the `incomplete` refusal |
| activity | `joinUnbalancedLines`' `origin`, with the index of the **last** joined part; `node-dispatch.ts`, `switch-dispatch.ts`, `swimlane-strategy.ts`. Its `line` is an interior index today: make it the document position |

The per-engine `Error in style definition` refusals at line 0 are shadowed by the core cut; leave them, and journal any
that turn out to be reachable.

## Write-set

`src/diagrams/{class,description,state,sequence,activity}/`, and their tests.

## Acceptance

- Given `inc-mid`, `proc-twice`, `foreach-mid`, `breakline-mid`, `class-proc-twice` and `state-inc` in
  `measurements/probes/`, then the listing and each `[From … (line N) ]` number are the jar's. The assumed type of
  `inc-mid`, `proc-twice` and `breakline-mid` is still wrong until T6.
- Given `activity/jokaxi-40-toko207`, `kedozi-45-begu156`, `nakavu-98-pela661`, `zezaju-29-duni146`, then the page
  matches the jar's (one line short today).
- `listing-probe`: at least 636 `same`, no row lost.

## Quality bar

As T1. Keep `consumed` as it is: T6 changes the score. Observability: N/A. Rollback: Reversible.

Commit: `fix(error): refuse at the exact source line in the uml engines` · `Refs: #287`.
