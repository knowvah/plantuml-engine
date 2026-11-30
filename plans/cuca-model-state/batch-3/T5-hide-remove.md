# T5: hide, show, remove and restore through the core model

**Upstream:** `net/atmp/CucaDiagram.java` (`hideOrShow2`, `removeOrRestore`, `isHidden`, `isRemoved`,
`isRemovedIgnoreUnlinked`, `isNoteWithSingleLinkAttachedTo`, `:611-631`, `:762-853`), `cucadiagram/HideOrShow.java`,
`abel/Entity.java:429-460` (`isHidden`, `isRemoved`, `isAloneAndUnlinked`), `abel/Link.java:458-460` (a link with a
hidden end is hidden), `classdiagram/command/CommandHideShow2.java`, `CommandRemoveRestore.java`,
`statediagram/command/CommandHideEmptyDescription.java`.

**Replaces:** the directive fold in `state-directives.ts` (`removeDirectives`/`hideDirectives` evaluated at export),
`state-hidden.ts` (`markHidden`, `collectHidden`), `state-orphan-label.ts`.

## Steps

1. The `hide X`/`show X`/`remove X`/`restore X` actions call `diagram.hideOrShow2` and `diagram.removeOrRestore` with the
   same arguments the Java commands build. `hide empty description` calls `setHideEmptyDescription`. Read how the old
   code orders directives against declarations (it evaluated at export, `CucaDiagram.java:769-781`); the core methods
   are evaluated lazily too, at `isHidden`/`isRemoved` time, so the order should hold. Prove it with the snapshot.
2. The projection drops removed entities and the links touching them where the old AST dropped them, and sets the
   hidden flags where the old geometry got them. If `layout.ts` called `markHidden` on the geometry, it now reads the
   flag the projection set (from `Entity#isHidden`, `Link#isHidden` or their port).
3. Delete `state-hidden.ts` and `state-orphan-label.ts`, and the copied half of `state-directives.ts`. Regenerate the
   fork pin.
4. Rewrite the unit tests that reached the old fold (`state-tag-remove.test.ts`, `hidden-note-delegation.test.ts`,
   `state-node-label-orphan.test.ts`) against `parseState`, asserting the same values.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given `remove $tag` with tagged states (`Entity#stereotags`), then the same states and links are gone as in the T2
  capture.
- Given `hide @unlinked` in a state diagram, then the result equals the T2 capture (whatever it is: description's
  #273 is not this engine's member).
- Given the fork pin after this task, then no `src/diagrams/state` entry cites `HideOrShow`, and `state-directives.ts`
  cites no `CucaDiagram` line it does not import.

Observability: N/A. Rollback: Reversible.
