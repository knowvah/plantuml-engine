# T8: hide, show, remove, restore through the core model (member #273)

**Upstream:** `net/atmp/CucaDiagram.java` (`hideOrShow2` `:637-640`, `removeOrRestore` `:642-645`, `isHidden`,
`isRemoved`, `isRemovedIgnoreUnlinked`, `isNoteWithSingleLinkAttachedTo`, `isStereotypeRemoved`, `:770-860`;
`hideOrShow(gender, portion)` `:631`, `showPortion`), `cucadiagram/HideOrShow.java` (`@unlinked` `:77-86`),
`abel/Entity.java:457-476` (`isAloneAndUnlinked`), `abel/Link.java` (`isHidden`), `classdiagram/command/
CommandHideShow2.java`, `CommandRemoveRestore.java`, `CommandHideShowByGender.java`. Core: `CucaDiagram.ts:175-245`,
`CucaDiagramBase2.ts:197-250`, `HideOrShow.ts`, `Entity.ts:137-155`.

**Replaces:** the layout-time fold in `element-grammar.ts` (`effectiveHiddenIds`, `effectiveRemovedIds`,
`markUnlinked`, `isApplyableEntity` `:335`, the `isHidden` and `isNoteWithSingleLinkAttachedTo` copies `:292,396`),
the parse-time `removed` markers (`element-grammar.ts:131,211`), `DescriptionDiagramAST.hideShowRules`/
`removeUnlinked`/`stereotypeVisibilityRules` as inputs to a fold, and their readers in `layout.ts:144,165,228,402`,
`description-elk-adapter.ts:208,275,535-583`, `layout-dot-tree.ts:423`.

## Steps

1. `hide X`/`show X` call `diagram.hideOrShow2`, `remove X`/`restore X` call `diagram.removeOrRestore`, `hide|show
   stereotype` (and the other portions) call `diagram.hideOrShow(gender, portion, show)`, with the arguments the Java
   commands build. Core evaluates lazily at `isHidden`/`isRemoved` time, as the old fold did at layout time.
2. The projection sets `hidden`/`removed` on nodes and links from `Entity#isHidden`, `CucaDiagram#isRemoved`,
   `Link#isHidden`, and the stereotype visibility from `showPortion`. Layout, ELK and the DOT tree read those flags.
   If the AST still needs the rule lists for something other than the fold, keep them and say what reads them.
3. Change the snapshot's `derivedVisibility` body to read the projection's flags (D5). `compare` must print 0 **except**
   `hnh-desc-hide-unlinked-note` and any other `hide @unlinked` input, where `@unlinked` now hides (#273): journal each
   with the jar's oracle.
4. Delete the fold copies; keep `layout.ts` and `description-elk-adapter.ts` under the cap (extract, do not grow).
   Rewrite `tests/unit/description/hidden-note-delegation.test.ts` and any other reader against `parseDescription`,
   same expectations.
5. #273: move `hnh-desc-hide-unlinked-note` into `ZERO` in `hidden-note-host.authored.test.ts` when it reaches 0 diffs;
   check the issue's own repro (`component A, B, C; A --> B; hide @unlinked`) against the oracle.
6. Regenerate the fork pin: `ast.ts` HideOrShow/CucaDiagram, `element-grammar.ts` and `command-table-directives.ts`
   CucaDiagram should leave.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then the only differences are `hide @unlinked` inputs,
  each journaled as moving toward the jar.
- Given #273's repro, then C is hidden (its comment stays, its shape goes) and `compareSvg` against the oracle gives 0.
- Given `remove $tag` and `hide <<stereo>>` inputs, then the `derived` section equals the T3 capture.
- Given a hidden host with an attached note, then the note is hidden through `isNoteWithSingleLinkAttachedTo`, as in
  the T3 capture.
- Given the fork pin after this task, then no `src/diagrams/description` entry cites `HideOrShow`.

Observability: N/A. Rollback: Reversible.
