# T3b: pseudostates through the diagram's getters

**Upstream:** `StateDiagram.java:93-189` (`getStart`, `getEnd`, both `getHistorical`, both `getDeepHistory`),
`statediagram/command/CommandLinkStateCommon.java` (`getEntity`, `getStateOrGroup`: which getter each endpoint form
calls, and the `=name=` sync bar, `LeafType.SYNCHRO_BAR`), `CommandCreateState.java` (`<<start>>`, `<<end>>`,
`<<fork>>`, `<<join>>`, `<<choice>>`, `<<junction>>`, `<<history>>`, `<<history*>>` stereotypes to `LeafType`).

**Replaces:** the pseudostate keys in `state-parse-state.ts` (`pseudoTickKey`, `noteScopeId` where it only builds a
pseudostate name), `pseudoKindForId`/`compoundHistoryKind` where they decide creation rather than classification.

## Steps

1. `[*]` as a source calls `getStart`, as a target `getEnd`; `[H]` and `[H*]` call `getHistorical`/`getDeepHistory`
   with no id; `X[H]` and `X[H*]` pass `X` (the overloads that `gotoGroup` into X and `endGroup` out). Read
   `CommandLinkStateCommon.java` for the exact forms before you route them.
2. The projection maps `LeafType` to `StateKind` (`CIRCLE_START` → `initial`, `CIRCLE_END` → `final`,
   `PSEUDO_STATE` → `history`, `DEEP_HISTORY` → `deepHistory`, `STATE_FORK_JOIN`, `STATE_CHOICE`, `SYNCHRO_BAR`,
   `JUNCTION`, …). Take the mapping from where the old code assigned each kind, not from memory.
3. Delete the old pseudostate key machinery once the snapshot is clean.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `state C { [*] --> A }` and a root `[*] --> C`, then the diagram holds `*start*` at root and `*start*C` inside
  C, with the creation ticks the T2 capture recorded.
- Given `C[H] --> A` before C is declared, then C exists as a `STATE` group holding `*historical*C`.
- Given `=bar= --> A`, then a `SYNCHRO_BAR` leaf named `bar` exists and projects to `syncBar`.

Observability: N/A. Rollback: Reversible.
