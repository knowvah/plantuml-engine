# T4b: groups, namespaces, containers, `}`, `together`, `set separator`, the pragma, `newpage`

**Upstream:** `command/CommandPackage.java`, `CommandPackageEmpty.java`, `CommandEndPackage.java` (`endGroup`),
`command/CommandNamespace.java`, `CommandNamespace2.java`, `CommandNamespaceEmpty.java`,
`descdiagram/command/CommandPackageWithUSymbol.java` (`:180-224`: `gotoGroup`, reopen, `packageStyle`),
`descdiagram/command/CommandTogether.java` (`gotoTogether`), `classdiagram/command/CommandNamespaceSeparator.java`
(`setNamespaceSeparator`), `!pragma useIntermediatePackages` (`getPragma().define`), `descdiagram/command/
CommandNewpage.java:82-93`, `net/atmp/CucaDiagram.java` (`gotoGroup` incl. mute-leaf-to-group, `endGroup`,
`stacks`, `currentTogether` `:188-194`, `getUniqueSequence`).

**Replaces:** `class-container.ts` (`openNamespaceBlock`, `closeContainer`, the stack in `namespaceStack`, the empty
descriptive container collapse driven by `descriptiveContainers`/`pendingContainerTags`, which upstream does through
the group's own type: read the Java before deciding what stays), `class-command-containers.ts` and
`class-command-package.ts` actions, `class-together.ts` (`currentTogether`, `openTogetherBlock`, `closeBraceScope`,
`recordTogetherEvent`, `togetherAt`, `resolveTogetherMembers`), `class-namespace.ts#collapseEmptyNamespace*` if core
answers the same, `ParseState.activeNamespace`, `namespaceStack`, `togetherStack`, `togetherEvents`,
`namespaceSeparator`, `intermediatePackages`, `pages` as a parser-owned list (one diagram per page now, D7).

## Steps

1. Every group opener calls `gotoGroup` with the quark and `GroupType` the Java computes (`PACKAGE`, the USymbol
   container forms, namespaces), reusing an existing group or muting a leaf to a group where the Java does, refusing
   where it refuses. `}` calls `endGroup` (a root `}` behaves as the Java's `CommandEndPackage` does: read it).
2. `together {` calls `gotoTogether`; the projection lists `togethers` from the diagram's records in the order the T3
   capture has them.
3. `set separator`/`set namespaceSeparator` call `setNamespaceSeparator`; the pragma sets the pragma; `newpage`
   builds a fresh diagram (D7) and the projection emits one AST page per diagram.
4. Group attributes the AST needs (usymbol, display, legend through `setLegend` T1, stereotype text) stay on the
   `Namespace` record (D6); what core reads is set on the entity (T6 moves the rest).
5. Packing (`class-namespace-pack.ts`) stays on the projected records until T7 (D9): `Entity#canBePacked` reads links
   and notes.
6. Snapshot, authored gates, fork pin (expect `class-container.ts`, `class-together.ts` CucaDiagram to leave).

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0 beyond T4a's journaled moves.
- Given `package a { class B }` then `package a { class C }` (a reopened group), then one group entity `a` with two
  leaves, and the projection's `Namespace a` lists B then C with the T3 capture's ticks.
- Given `together { class A; class B }`, then both are members of one together and the projection's `togethers` equal
  the T3 capture's.
- Given `class A`, `newpage`, `class A`, then two diagrams exist, each with its own `ent0001` (or the T3 capture's
  ticks if they differ: the jar decides by an oracle of a two-page probe).
- Given `rectangle R {` `}` (an empty descriptive container), then the projection draws what the T3 capture drew.

Observability: N/A. Rollback: Reversible.
