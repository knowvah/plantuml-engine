# T4a: leaves, names, `cleanId` and the creation counter

**Upstream:** `descdiagram/command/CommandCreateElementFull.java` (`:309-340`: `quarkInContext(false, cleanId(code))`,
the `isGroup` refusal, PORTIN/PORTOUT at root, `reallyCreateLeaf` or the existing entity), `CommandCreateElementMultilines
.java:211-214`, `CommandCreateElementParenthesis.java:195-208`, `CommandArchimate.java:140-148`,
`CommandArchimateMultilines.java:151-157`, `net/atmp/CucaDiagram.java` (`quarkInContext`, `quarkInContextSafe`,
`reallyCreateLeaf`, `cpt1`), `plasma/Quark.java`, `plasma/Plasma.java`.

**Replaces:** `parse-state.ts` (`emitNode`, `reuseLeaf`, `nodesById`, `qualifiedNodesById`, `parentArrayById`,
`uidCounter`/`nextCreationIndex`, `lastEntityId`), the leaf half of `namespace-groups.ts` (`countQuarksByName`,
`scopedKey` as a resolver; keep any pure string helper layout still needs).

## Steps

1. `makeInitialState` builds one `DescriptionDiagram` (T2's factory) and stores it on `ParseState`. Never a module
   variable.
2. **The counter first** (cms D6 lesson): make `nextCreationIndex(state)` read and advance the diagram's `cpt1`. Run the
   snapshot: still 0.
3. Each element-create action resolves its id with `diagram.cleanId` and `quarkInContext`/`quarkInContextSafe` and
   creates with `reallyCreateLeaf` (LeafType and `USymbol` per the command's Java, D3), in the Java's order. Keep each
   `DescriptiveNode` record bound to its entity in the diagram's `Map<Entity, DescriptiveNode>` (D6) for the fields the
   entity does not hold. `lastEntityId` reads `diagram.getLastEntity()`.
4. Write `descriptionAstFromDiagram`: walk the root group's children in quark order (`Entity#leafs`, `Entity#groups`),
   ids from quark names, scoped keys from the quark path, `creationIndex` from the uid number, and fill each node's
   `entity`. `parseDescription` returns the projection.
5. Delete what became dead and keep `parse-state.ts`/`parser.ts` under 500 lines.
6. Regenerate the fork pin. Journal which forks left (expect none yet unless `namespace-groups.ts` loses its `Plasma`
   copy here).

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `[A]` then `component A` then `A --> B`, then one entity A exists (`ent0001`) and the projection lists A then B
  with the T3 capture's `creationIndex` values.
- Given `node srv1 { portin br0 }` and `node srv2 { portin br0 }` (the I1b collision), then two `br0` entities exist
  under different parents and a dotted endpoint `srv2.br0` resolves to the second.
- Given a component note that embeds `{{ component X }}`, when the outer diagram renders, then the outer and inner uid
  sequences are each what they were at T3 (no shared diagram).

Observability: N/A. Rollback: Reversible.
