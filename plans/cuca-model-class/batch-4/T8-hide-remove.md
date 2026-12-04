# T8: hide, show, remove, restore and portions through the core model

**Upstream:** `net/atmp/CucaDiagram.java` (`showPortion` `:585-595`, `hideOrShowVisibilityModifier` `:597-630`,
`hideOrShow(gender, portions, show)` `:631-635`, `hideOrShow2` `:637`, `removeOrRestore`, `isHidden` `:778-794`,
`isRemoved` `:796-833`, `isNoteWithSingleLinkAttachedTo` `:835-850`, `isStereotypeRemoved`), `cucadiagram/
HideOrShow.java` (incl. `@unlinked`), `abel/Entity.java:457-476` (`isAloneAndUnlinked`), `abel/Link.java`
(`isHidden`, `isRemoved`), `classdiagram/command/CommandHideShow2.java`, `CommandRemoveRestore.java`,
`CommandHideShowByGender.java:150-223` (the class branch, `portion.asSet()`, the entity-named form at `:216`),
`CommandHideShowByVisibility.java`, `command/CommandHideEmptyDescription.java`. Core: `CucaDiagram.ts:175-245`,
`CucaDiagramBase2.ts:197-250`, `HideOrShow.ts`, `Entity.ts`.

**Replaces:** the parse-end folds (`applyDirectives`, `applyHideShowKindDirectives`, `applyHideShowEntityDirectives`,
`applyVisibilityHideShow`, `parser.ts:105-110,480-487`), the layout-time folds (`computeHiddenIds`,
`computeRemovedIds`, `filterRemovedEntities`, `computeRemovedRanks`, `cascadeHidden`, `buildGroupUnlinkedPredicate`,
`foldEffectiveActions`, `directiveAppliesTo`, `memberPortionSuppressed`, `lastGlobalSeq`), and their readers in
`layout.ts:157-158,296-309,404` and `class-elk-layout.ts:119,142-143`. The directive AST types in
`class-hideshow-ast.ts` stay only while a reader needs them (say which).

## Steps

1. Every hide/show/remove/restore form calls the core method the Java command calls, with the arguments it builds:
   `hideOrShow2(what, show)`, `removeOrRestore(what, restore)`, `hideOrShow(gender, portion, show)` (including the
   entity-named form that resolves a quark, `CommandHideShowByGender.java:216`), `hideOrShowVisibilityModifier`.
2. Layout, ELK, note layout and the member rows read core answers through the back-pointers (`class-visibility.ts`):
   hidden, removed, removed links, the removed ranks derived from removed entities, member portions from
   `showPortion`. A node without an entity takes its parent's answer (cmde journal 26).
3. Change only the body of the snapshot's `derivedVisibility` to read the new answers (D5). `compare` must print 0
   except inputs that move toward the jar; journal each with its oracle. #277's rows are expected to move (a TIPS leaf
   now hidden by its own `hide *`), but the draw lands in T9.
4. Delete the fold copies; keep `layout.ts` (487) and `class-directives-removal.ts` (500) under the cap (extract, do
   not grow). Rewrite each unit test that reached a retired fold against `parseClass`, same expectations; hand-built
   ASTs get `tests/helpers/class-model.ts#withClassModel` (cmde `withDescriptionModel` precedent).
5. Fork pin: expect `class-directives-removal.ts` (CucaDiagram, Entity, HideOrShow), `class-directives-hide-cascade.ts`
   Entity, `class-hideshow-ast.ts` and `class-member-portion.ts` CucaDiagram to leave.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then the only differences are journaled moves toward
  the jar.
- Given `hide members` then `show a fields`, then `a`'s fields show and its methods hide; the reverse order hides
  them (`class-member-portion.ts`'s documented case, now through `showPortion`).
- Given `remove $tag` and `hide <<stereo>>` inputs, then the `derived` section equals the T3 capture.
- Given a hidden host with an attached note, then the note is hidden through `isNoteWithSingleLinkAttachedTo`.
- Given the fork pin after this task, then no `src/diagrams/class` entry cites `HideOrShow`.

Observability: N/A. Rollback: Reversible.
