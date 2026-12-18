# T9: the link commands

**Context.** `state-transitions.ts` is a hand regex for both directions. Its label tail `(.*)` takes an empty label (#291),
and `[h]` is a state name, not the history circle.

**Task.** Port whole, from `$J/statediagram/command/`: `CommandLinkStateCommon` (`getStatePattern`, `getEntity` with
`[*]`, `[H]`, `[H*]`, `=bar=` and their qualified forms, `getDirection`, the node-style branch `:323-386`, `LinkArg`
length, `applyStyle`, the stereotype), `CommandLinkState`, `CommandLinkStateReverse`. Eligible on TWO only. The record
(D4) is the `Transition` layout reads today, with its scope from `StateDiagram#getLinkScope`.

**Write-set:** three files in `src/diagrams/state/command/` (split `CommandLinkStateCommon` if it passes 500 lines), tests.
**Read-set:** `src/diagrams/state/{state-transitions,state-node-style,state-link-add,state-pseudokind,state-parse-resolve,state-transition-label-node}.ts`,
`src/core/link-style-regex.ts`,
`tests/unit/state/{state-node-style,state-nonode,state-links-through-diagram,state-direction-reversal}.test.ts`,
`tests/fixtures/state-node-label/`.

**Decisions:** D3, D4. **Interface inputs:** T7's `StateRecords`.

**Acceptance.**
- Given `A --> B :` or `A --> B :  `, then both commands return `NOT_OK` (#291); the same for `B <-- A :`.
- Given `A --> B : go`, then one link with label `go` and length 2; given `A <-- B`, then the direction is the Java's.
- Given `A --> [h]` and `A --> S[H*]`, then the targets are history and deep-history leaves in the right group.
- Given `A -[node]-> B : x`, then a `STATE_TRANSITION_LABEL` leaf and two links exist, as `state-node-style.test.ts` asserts.
- Given `"x y" --> XY`, then `NOT_OK`, as the jar.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
