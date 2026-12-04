# T1: port `AbstractClassOrObjectDiagram` into core

**Upstream:** `objectdiagram/AbstractClassOrObjectDiagram.java` (365 lines), whole. Its callers:
`classdiagram/command/CommandLinkClass.java` (`associationClass` mode form, `insertBetween`),
`CommandDiamondAssociation.java`, `CommandLinkLollipop.java` (`getNbOfHozizontalLollipop`), the four-entity
`associationClass` from `CommandLinkClass`. Core it builds on: `src/core/classdiagram/AbstractEntityDiagram.ts`,
`src/core/cucadiagram/CucaDiagram{,Base,Base2}.ts` (`addLink`, `removeLink`, `getLinks`, `reallyCreateLeaf`,
`quarkInContext`, `cleanId`, `getUniqueSequence`, `getCurrentGroup`), `src/core/abel/{Link,LinkBase,LinkArg,
LinkType,NoteLinkStrategy}.ts`.

**Replaces (later, T5):** the AST rewrites in `class-assoc-couple.ts`, `class-assoc-double-couple.ts`,
`class-assoc-subsume.ts`, `class-assoc-circle-group.ts`. Read them now: their doc comments name the corpus rows that
proved each branch (the subsumed link's `getEntity1()`, the `length` 1/2 choice, the HALF_PRINTED note strategies);
those rows become T1's test inputs where a hand-built diagram can express them.

## Steps

1. Port every member in Java order, upstream names and spelling (`getNbOfHozizontalLollipop`, `associed`). The inner
   `Association` class becomes a module-private class taking the diagram as its first constructor argument (the Java
   inner class's `AbstractClassOrObjectDiagram.this`). Mirror mutation (`removeLink`, `setLength`, `getInv`,
   `setInvis`) and document it.
2. Split into a second file only if the 500-line cap needs it (cms/cmde `*Base` precedent), never by inventing new
   abstractions.
3. `docs/catalog.md` first: no core module may already port these methods under another name.
4. Unit tests on a minimal concrete subclass (a test-local `class T extends AbstractClassOrObjectDiagram`, as cmde T1
   tested `AbstractEntityDiagram`): exact link lists (endpoints, `LinkType` parts, lengths, quantifiers, invisible
   flag, notes moved by `addNoteFrom`) for each branch.
5. `npm run catalog`. The fork pin must not grow (`tests/helpers/cuca-forks.ts` counts a core subclass import as
   consuming its cited class, cmde journal 7).

## Acceptance

- Given entities A, B, C and an existing `A -- B` link of length 2, when `associationClass(loc, 1, A, B, C, t,
  label)` runs, then the links are `A->apoint`, `apoint->B`, `apoint->C`, the old link is removed, the point is a
  `POINT_FOR_ASSOCIATION` leaf in A and B's shared parent, and its uid is the next `cpt1` tick.
- Given the same couple twice with different associated classes, then the second call builds the second point,
  sets the first association's three lengths per `:237-247` when its link had length 1, and adds the invisible `lnode` link (`:333-337`).
- Given four entities, when the four-entity overload runs twice on the same couples, then the second returns the
  error `Cannot link two associations points`.
- Given a link A-B and a node N, when `insertBetween(loc, A, B, N)` runs, then two links replace it with quantifier 1
  on the first and quantifier 2 on the second, and `LinkArg.build`'s third argument is
  `classAttributeIconSize() > 0`.
- Given a current group that is not root, when `setLegend` runs, then the legend lands on the group, not the diagram.

Observability: N/A. Rollback: Reversible.
