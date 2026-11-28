# T1: port `StateDiagram.java`, and check core is complete for state

**Upstream:** `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/StateDiagram.java` (282
lines), `StateDiagramFactory.java` (122; `createEmptyDiagram`, the command list), `net/atmp/CucaDiagram.java`.

**Writes:** `src/diagrams/state/StateDiagram.ts`, `tests/unit/state/StateDiagram.test.ts`; a core file only if step 1
finds a gap.

## Steps

1. **Step 1 of the umbrella.** List every `diagram.*`, `ent.*`, `link.*` and `group.*` call in
   `statediagram/command/*.java` (the planning grep is in decisions.md D1) and every `CucaDiagram`/`Entity` method
   `StateDiagram.java` calls (`quarkInContext`, `reallyCreateLeaf`, `gotoGroup`, `getUniqueSequence2`, `createGroup`,
   `setConcurrentSeparator`, `getParentContainer`, `getGroupType`). For each, confirm the core port exists and read
   its body against the Java. Port a missing one into core under its upstream name, with a test. Journal the list and
   the verdict (at planning: none missing).
2. Port `StateDiagram.java` whole: `CONCURRENT_PREFIX = "CONC"` (`:58`), the constructor and
   `setNamespaceSeparator(".")` (`:60-63`), `getRequiredPass` (`:66-68`), `checkConcurrentStateOk` and its internal
   (`:70-91`), `getStart`/`getEnd` (`:93-121`), both `getHistorical` (`:123-155`), both `getDeepHistory` (`:157-189`),
   `concurrentState` (`:191-206`), `endGroup` (`:208-215`), the hide-empty-description pair (`:217-227`),
   `checkFinalError` with `isCompatible` and `getGroupParentIfItIsConcurrentState` (`:229-266`), `ensureParentState`
   (`:268-280`), and `getDotStrings` if upstream's base needs it (check `CucaDiagramBase2.ts:27`).
3. The skin param (decisions.md D2): log every `ISkinParam` member the model calls while you run the tests below and a
   handful of state fixtures through it; pick `SkinParamFresh` or a minimal state skin param, and journal the list.
4. A `createStateDiagram(source, preprocessing)` factory beside it (`StateDiagramFactory.java#createEmptyDiagram`).
   Not wired into `parseState` yet.

## Acceptance

- Given `state A` then `state B` created through `quarkInContext` + `reallyCreateLeaf` on a fresh diagram, then
  `leafs()` returns A then B, and their uids are consecutive (`ent0002`, `ent0003` or whatever the core counter gives
  at the start; assert the exact values).
- Given `gotoGroup("C", STATE)`, `getStart()` inside it, then the start leaf's quark name is `*start*C` and its parent
  is C; at root it is `*start*`.
- Given a `--` separator inside group C, when `concurrentState(…, '-', ONE)` runs twice, then C holds two
  `CONCURRENT_STATE` groups named by `getUniqueSequence2("CONC")`, and `endGroup()` closes both levels.
- Given a link from a leaf inside a concurrent region to a leaf outside it, then `checkFinalError()` returns
  `State within concurrent state cannot be linked out of this concurrent state (between X and Y)`.
- Given `state A.B.C` resolved through `quarkInContext`, when `ensureParentState` runs, then `A` and `A.B` are `STATE`
  groups whose display is their quark name.

Observability: N/A. Rollback: Reversible.
