# T3c: concurrent regions through the diagram

**Upstream:** `StateDiagram.java:191-215` (`concurrentState`, `endGroup`), `:70-91` (`checkConcurrentStateOk`),
`statediagram/command/CommandConcurrentState.java`, `abel/Entity.java` (`setConcurrentSeparator`, `overrideImage`
`:395-405`, `leafs` `:649-657`), `svek/ConcurrentStates.java:63-89`.

**Replaces:** `Scope.regions`, `regionCreationIndexes`, `regionCursor`, `hasConcurrency` (`state-parse-state.ts`),
`assertConcurrentStateOk` (`state-parse-helpers.ts`), the region bookkeeping in `state-composite-concurrent.ts` that
copies the diagram's.

## Steps

1. A `--` or `||` line calls `diagram.concurrentState(location, direction, pass)`. Pass TWO and THREE revisit regions
   pass ONE built: read how `CucaDiagram#gotoGroup` finds the existing `CONCn` group on a later pass (its quark already
   has data) and drop the cursor once the diagram answers it.
2. The projection builds `concurrentRegions`, `concurrentRegionCreationIndexes` and `concurrentSeparator` from the
   composite's `CONCURRENT_STATE` children and `getConcurrentSeparator()`. Region 0 (before the first separator) is the
   composite's own `children`, as the old code documents.
3. `assertConcurrentStateOk` becomes `diagram.checkConcurrentStateOk(quark)`, with the same refusal text and line.
4. With this task the scope stack has no state left: delete `Scope`/`makeScope`/`scopeStack` or reduce them to what
   T4 still needs for link placement (decisions.md D5), and journal which.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `state C { A -- B }` then `C { A --> X }` on a later line, then the second visit adds to the region pass ONE
  built, and no empty region appears.
- Given a state created in one region of C and then named again from another region, then `parseState` refuses (or
  not) exactly as the T2 capture recorded, with the same message and line (`checkConcurrentStateOkInternal`,
  `StateDiagram.java:76-91`). The link-out-of-region refusal is `checkFinalError` and needs links: T4.
- Given `state-concurrent-global-id.test.ts`, then it passes, rewritten against `StateDiagram` if it reached the scope
  stack.

Observability: N/A. Rollback: Reversible.
