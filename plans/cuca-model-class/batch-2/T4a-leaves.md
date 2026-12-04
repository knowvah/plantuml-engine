# T4a: leaves, names, `cleanId`, the creation counter, phantom groups, endpoint entities

**Upstream:** `classdiagram/command/CommandCreateClass.java:179-213` (`cleanId`, `quarkInContextSafe(false, ...)`,
`reallyCreateLeaf` or `muteToType`, `checkIfPackageHierarchyIsOk`, `setLastEntity`), `CommandCreateClassMultilines
.java`, `objectdiagram/command/CommandCreateEntityObject{,Multilines}.java`, `CommandCreateMap.java`,
`CommandCreateJson{,SingleLine}.java`, `classdiagram/command/CommandCreateElementFull2.java`,
`descdiagram/command/CommandCreateElementParenthesis.java`, `CommandCreateElementMultilines.java` (TYPE0/TYPE1), the
endpoint half of `CommandLinkClass.java:318-343` (`firstWithName` for `::` names, `quarkInContextSafe(true, ...)` for
both ends **before** either is created, then `reallyCreateLeaf` for a data-less quark), `net/atmp/CucaDiagram.java`
(`quarkInContext`, `quarkInContextSafe` `:249-286`, `reallyCreateLeaf` `:218-245`, `cpt1`,
`eventuallyBuildPhantomGroups` `:325-336`), `plasma/Quark.java`, `plasma/Plasma.java:57-108`.

**Replaces:** `class-ensure-classifier.ts` (`resolveClassifierRef`, `registerPendingLeaf`, `materializeClassifier`,
`existingGroupAlias`, `ensureClassifier` as a creator), `class-existing-entity.ts`, the resolver half of
`class-namespace-resolve.ts` (`qualifiedId`, `leafName`, `countByName`, `firstWithName`, `tryReuseExisting`,
`resolveQualified`, `resolveReference`, `ensureNamespaceChain`, `eventuallyBuildPhantomGroups`; keep the pure grammar
helpers `GENERIC_*`, `splitTopLevelCommas`, `splitOnSeparator` if a grammar still needs them), `class-namespace.ts`
(`quarkNameOf`, `registerInNamespace`, `makeClassifier` as a creator), `ParseState.classifierIndex`,
`creationCounter`, `lastEntity`.

## Steps

1. `parseClass` builds one `ClassDiagram` per page through `createClassDiagram` (T2) and stores it on `ParseState`.
2. **The counter first** (cms D6 lesson): make the creation tick read and advance the diagram's `cpt1`. Run the
   snapshot: still 0.
3. Each create action resolves with `diagram.cleanId` and `quarkInContextSafe`/`quarkInContext`, with the reuse flag
   the Java command passes, and creates with `reallyCreateLeaf` (the `LeafType` the command's Java computes, the
   `USymbol` for descriptive leaves, D3), or takes the existing entity and calls `muteToType` where the Java does.
   A refusal the Java returns (`muteToType` false, `checkIfPackageHierarchyIsOk`, a `Failable` separator error)
   becomes the parse's `executionRefusal` with the Java's message and score.
4. Link endpoints: both ends through `quarkInContextSafe(true, ...)` first, then `reallyCreateLeaf` for each data-less
   quark, in the Java's order (`:328-343`). This replaces `registerPendingLeaf`'s emulation (cdd3-T9 S-1b): core's
   `Quark#child` registers at resolution time.
5. Bind each `Classifier` record to its entity in the diagram's side table (D6). `state.lastEntity` readers read
   `diagram.getLastEntity()`.
6. Write `classAstFromDiagram`: leaves and groups in quark order, ids and `quarkName` as the T3 capture has them,
   `namespace`/`parentId` from the quark parent, `creationIndex` from the uid tick, phantom groups as core's
   `eventuallyBuildPhantomGroups` made them, each record's `entity` filled. `parseClass` returns the projection.
7. Delete what became dead; keep `parser.ts`, `class-parse-state.ts` and `class-namespace-resolve.ts` under 500 lines.
8. #203 (D8): run the two rows. Both should now be 0 mismatches: core keys a quark's name at creation
   (`Plasma.java:63-71`). If not, diagnose before T4b.
9. Regenerate the fork pin; journal which forks left (expect `class-namespace-resolve.ts` Plasma/CucaDiagram,
   `class-parse-state.ts` CucaDiagram, `class-relationship-id-grammar.ts` CucaDiagram if its copy goes).

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0, or each difference is journaled with
  the jar's oracle and moves toward it (#203's rows, a refusal the jar makes).
- Given `class a.b.C`, `set namespaceSeparator ::`, `class x::y::D`, `class e.f`, `C --> D` (#203), then one entity
  `C` exists (the `a.b.C` leaf) and the comments match the jar: `cluster a | cluster b | cluster x | cluster y |
  class C | class D | class e.f | link C to D`.
- Given `set namespaceSeparator none`, `class p.Q`, `set namespaceSeparator .`, `class r.S`, `Q --> S`, then a new
  leaf `Q` exists beside `p.Q`, as the jar draws.
- Given `VCAN_DRV -- PCAN_DRV` at root then `package PCAN_DRV { PCAN_DRV -- Bus_Control }` (`bejusa-95-gafo325`),
  then the inner endpoint is `PCAN_DRV.PCAN_DRV`, as the T3 capture has it.
- Given a class note that embeds `{{ class X }}`, when the outer diagram renders, then outer and inner uid sequences
  are each what they were at T3 (no shared diagram).

Observability: N/A. Rollback: Reversible.
