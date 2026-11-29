# T4b: groups, `}`, `together`, separator, phantom groups, `newpage`, packing

**Upstream:** `descdiagram/command/CommandPackageWithUSymbol.java:187-216` (`quarkInContext(false, cleanId(code or
getUniqueSequence("##")))`, `USymbols.fromString(symbol, actorStyle, componentStyle, packageStyle)`, `gotoGroup`, then
stereotype and colours on `getCurrentGroup()`), `CommandArchimatePackage.java:141-152`, `command/CommandEndPackage.java:73`
(`endGroup`), `CommandTogether.java:80` (`gotoTogether`), `command/CommandNamespaceSeparator.java`,
`CommandNewpage.java:82-93`, `net/atmp/CucaDiagram.java` (`gotoGroup` incl. the existing-leaf mute `:351-359`,
`eventuallyBuildPhantomGroups`), `AbstractEntityDiagram.java:85-107` (T1).

**Replaces:** `containerStack`, `findReopenedGroup`, `muteLeafToGroup`, `together.ts`'s own group bookkeeping,
`namespace-pack.ts` (whole file), `startNewPage`/`finalizePage`'s copies (`parse-state.ts`), the `set separator` state.

## Steps

1. `package|node|folder|frame|cloud|database|rectangle|… X {` calls `gotoGroup` with the Java's `GroupType` and
   `USymbol`; an existing leaf mutes to a group as `CucaDiagram.java:351-359` does (no `setDisplay`). `}` is
   `endGroup()`. Unnamed groups take `getUniqueSequence("##")`, which ticks `cpt1`: check the snapshot's
   `creationIndex` values.
2. `together {` is `gotoTogether()`; read how the projection must still produce today's `DescriptionTogether` records
   (`ast.ts` `togethers`).
3. `set separator` calls `setNamespaceSeparator`; phantom packages come from `eventuallyBuildPhantomGroups` at
   projection time (cms journal 9: `StateDiagram` made it public; do the same through `DescriptionDiagram`).
4. `newpage` (D7): finish the page (`makeDiagramReady`, `checkFinalError`, project), then a fresh diagram from the
   factory. Compare today's `uidCounter` reset against the snapshot; a difference is decided by the jar on a two-page
   probe.
5. `checkFinalError` packs (`packSomePackage`, T1) when `useIntermediatePackages` is false; the projection hoists the
   packed group's child into its slot as `namespace-pack.ts` did (D4). Delete `namespace-pack.ts`; rewrite
   `tests/unit/description/namespace-pack.test.ts` against `parseDescription` with the same expectations.
6. Regenerate the fork pin: `namespace-pack.ts` Entity and the `namespace-groups.ts` Plasma copy should leave.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `component A` then `package A { }`, then A is a group whose display is still `A`, and its uid is unchanged.
- Given `!pragma useIntermediatePackages false` and `package a.b.c { [x] }`, then the projected tree equals the T3
  capture (one cluster titled from the packed chain).
- Given a two-page source (`newpage`), then each page's uids start where the T3 capture's did, and page 2 sees none of
  page 1's entities.
- Given the fork pin after this task, then no `src/diagrams/description` entry cites `Entity` for `namespace-pack.ts`.

Observability: N/A. Rollback: Reversible.
