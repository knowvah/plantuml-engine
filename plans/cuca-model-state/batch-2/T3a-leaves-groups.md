# T3a: leaves, groups, names and the creation counter

**Upstream:** `statediagram/command/CommandCreateState.java` (the leaf path, `:190-240`),
`CommandCreatePackageState.java` (the group path), `CommandEndState.java`, `CommandAddField.java` (an implicit create),
`net/atmp/CucaDiagram.java` (`quarkInContext`, `quarkInContextSafe`, `reallyCreateLeaf`, `gotoGroup`, `endGroup`,
`cpt1`), `plasma/Quark.java`, `StateDiagram.java:268-280` (`ensureParentState`).

**Replaces:** `state-parse-resolve.ts` (`resolveExistingState`, `resolveOrCreateDottedPath`, `globalByName`, the
`quarkInContextSafe` copy), `state-parse-phantom.ts` (`eventuallyBuildPhantomGroups`), the scope stack's `stateIndex`.

## Steps

1. `initParseState` builds one `StateDiagram` (T1's factory) and stores it on `ParseState`. Never a module variable.
2. **The counter first** (decisions.md D6): make `nextCreationIndex(ps)` read and advance the diagram's `cpt1`. Run the
   snapshot: still 0.
3. `ensureState`/`declareState` resolve the id with the diagram (`cleanId`, `quarkInContext`/`quarkInContextSafe`) and
   create with `reallyCreateLeaf` or `gotoGroup`, in the order the command's Java does. A composite opened by
   `state X {` is `gotoGroup(…, GroupType.STATE)`; `}` is `endGroup()`. Dotted ids go through
   `ensureParentState`. Each `State` record now hangs off its `Entity` (keep a `Map<Entity, State>` on `ParseState`
   for the fields the diagram does not hold yet; T7a removes it).
4. Write `stateAstFromDiagram`: walk `diagram.getRootGroup()` and its children in quark order (`Entity#leafs`,
   `Entity#groups`, `Entity.java:649-657`), take `creationIndex` from the entity uid's number, and fill each `State`'s
   `entity`. `parseState` returns the projection.
5. Delete what became dead (`globalByName`, the dotted-path resolver, the phantom builder) and shrink
   `state-parse-state.ts`/`state-parse-resolve.ts` below 500 lines.
6. Regenerate the fork pin: the `Quark` fork and the `CucaDiagram` forks of `state-parse-resolve.ts`/
   `state-parse-state.ts` should leave it. Journal which forks left.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `state A.B` then `B --> C` under the default separator, then the projected tree nests B under A and the
  transition's `from` resolves to A.B's entity (the `countByName == 1` reuse, `CucaDiagram.java:263-284`).
- Given `set separator none` then `state A.B`, then one leaf named `A.B` exists at root.
- Given a state note that embeds `{{ state X }}`, when the outer diagram renders, then the outer and inner uid
  sequences are each what they were at T2 (no shared diagram).
- Given the fork pin after this task, then no `src/diagrams/state` entry cites `Quark`.

Observability: N/A. Rollback: Reversible.
