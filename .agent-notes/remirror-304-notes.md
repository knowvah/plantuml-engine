# Re-mirror #304: notes through core `EntityImageNote`

## Observation: a state note is core's image once the seam answers nothing
- **Context**: step 1 of #304 (state). State answered the `leafImageOf` seam with `EntityImageNoteSized` and drew the
  note itself.
- **Finding**: with no seam answer, `GeneralImageBuilder` builds `EntityImageNote` (`GeneralImageBuilder.java:167-168`),
  which sizes the node, draws it, and takes its one link through `foldOpaleNote`. The 299 state corpus rows score the
  same; 9 authored probes went to 0 (separators, creole, `<style>`, wrap, emoji, skinparam, stereotype).
- **Impact**: #209 holds through `tests/fixtures/note-entity-images/state-m209`. State keeps only which pass a note is
  a node of and which link it brings (`state-note-layout.ts`).
- **Confidence**: High

## Observation: a core-drawn node must be marked `coreLeaf` or the ink walk counts it as a box
- **Context**: a note in a concurrent region drew 1px right of the jar after the retirement.
- **Finding**: `layout-ink-extent.ts#addNodeInk` skips a `coreLeaf` node (core's `LimitFinder` walk already measured its
  image) and otherwise folds a state box, whose rectangle ink starts at `x - 1` (`LimitFinder.java:184-188`). A note's
  outline is a `UPath`, folded with no inset (`LimitFinder.java:164-167`). The note geo carried no `coreLeaf`.
- **Impact**: any node whose image core draws needs the flag; the 299 corpus rows did not show it, a probe did.
- **Confidence**: High

## Observation: `corpcmp`'s `changed` is a `compareSvg` count, not a byte comparison
- **Context**: the corpus comparer reported 0 changed rows while a probe's two renders differed byte for byte.
- **Finding**: it compares this tree's render with the base tree's through `compareSvg`; attribute order
  (`fill` before `font-size`) and `style` against attributes are not diffs.
- **Impact**: 0 changed means no row moved against the jar's structure, not that the output is identical.
- **Confidence**: High

## Observation: `scripts/oracle-render.sh` must not write into the directory its inputs are in
- **Context**: rendering fixture oracles with the fixture directory as the out-dir.
- **Finding**: it left `svek-N.dot` files and a nested `tests/fixtures/...` tree there and no `.svg` beside the `.puml`.
- **Impact**: render into a scratch directory and copy the `.svg` files.
- **Confidence**: High

## Observation: the jar rejects `..` links and a url after a free note's alias in a state diagram
- **Context**: authoring state note probes.
- **Finding**: `A .. N1` then `N1 .. N2`, and `note "x" as N [[url]]`, are jar syntax errors in a state diagram; ours
  draws its own error page for both (conformant by the error-page ruling).
- **Impact**: none; probes use `-->` and the `note left of A [[url]]` form.
- **Confidence**: High

## Observation: three `StateNote` fields are written and never read
- **Context**: after the retirement nothing in `src/diagrams/state` reads `StateNote.text`, `.color` or `.link`.
- **Finding**: `state-ast-from-diagram.ts#notesOf` still fills them; tests read `text` to check
  `BlocLines#removeEmptyColumns`.
- **Impact**: for the sweep after #304's class step (rebind those tests to the entity's display first).
- **Confidence**: High

## Observation: core's note skipped the border pull on its notch
- **Context**: step 2 of #304 (description). `unknown/gigetu-10-funi859` (a note above a `folder`) went 0 to 2.
- **Finding**: `EntityImageNote#drawU` moves the notch's two ends by `getMagneticBorder().getForceAt` of the note and
  of the other node (`EntityImageNote.java:241-242`, `:253-254`); a folder's border moves a point above its body down
  under the title tab. Core's port held no `other` and applied no force, with a comment that no image in "this engine"
  had a border: true for legacy activity, its only user then.
- **Impact**: ported (`OpaleLine.other`); the forces are read off the path before it is moved and reversed. A
  port-only shortcut justified by "no caller needs it" goes stale when the next engine moves onto the class.
- **Confidence**: High

## Observation: a note's one link keeps no arrowhead when its fold is refused
- **Context**: probe `desc-chain` (`note "N2" as N2`, `N2 --> A : labelled`) drew an arrowhead the jar does not.
- **Finding**: `GraphvizImageBuilder` marks the link opale before the layout; `SvekEdge#solveLine` reads
  `link.getType()` for the extremities while the mark is set (`SvekEdge.java:729`; `Link#getType` answers `NONE, NONE`
  when opale, `Link.java:234-236`) and clears the mark after, when the spline is more than one bezier (`:821-822`).
  Core read the decor later, in `svek-edge-input.ts#decorFields`, after the mark was cleared.
- **Impact**: `SvekEdgeLine#getExtremityType` holds the type read at solve time. Jar behaviour that looks like a bug,
  mirrored. A two-node probe did not show it (one bezier folds); it needs a spline bent by a label or a neighbour.
- **Confidence**: High

## Observation: description's legacy leaf sizer died with its notes
- **Context**: pruning after `description-leaf-image.ts` was deleted.
- **Finding**: `measureLeafNode`, `leaf-sizing-folder.ts`, `leaf-sizing-folder-title.ts`, `leaf-sizing-ctx.ts`,
  `leaf-sizing-opts.ts` and `renderer-color-override.ts` had no other caller. What is left of
  `core/svek/image/leaf-sizing*.ts` is reached from class's notes (`buildNoteBody`).
- **Impact**: the class step should take the rest; the comments in those files still name the deleted ones.
- **Confidence**: High

## Observation: an OPEN row with only a ceiling does not say when it reaches 0
- **Context**: `emoji-edge-artwork.authored.test.ts` kept `desc-note-emoji` OPEN at `<= 9` while it drew 0.
- **Finding**: that gate asserts `<= maxDiffs` only; `caller-theme.authored.test.ts` also fails a row that reaches 0.
- **Impact**: after a re-mirror step, check the OPEN rows of the gates that only cap.
- **Confidence**: High

## Observation: class note entities carried no colours, stereotype or url until the class step
- **Context**: letting core's `EntityImageNote` draw class notes; the old class renderer read its own AST records.
- **Finding**: `class-note-entities.ts` created the `NOTE` entity bare. Upstream sets `note.setStereotype`,
  `note.setColors(colors)` (after `applyStereotypeForNote`) and `note.addUrl(url)` (`CommandFactoryNoteOnEntity.java:345-354`),
  and for a free note `setSpecificColorTOBEREMOVED(BACK, …)` and `setStereotype` (`CommandFactoryNote.java:214-225`).
- **Impact**: any consumer of a class note entity before `a2235eb07`'s successor saw none of them.
- **Confidence**: High

## Observation: the single-line `note … of X [[url]] : text` keeps no link
- **Context**: probe `class-url` drew an `<a>` the jar does not.
- **Finding**: the single-line command passes a null url to `executeInternal` (`CommandFactoryNoteOnEntity.java:202`);
  only the block form builds one (`:256-262`).
- **Impact**: a note link on the one-line form is the jar's omission, mirrored.
- **Confidence**: High

## Observation: a block free note's display is its lines, not its text re-split
- **Context**: probe `class-free` went 0 → 79 when class notes moved to core.
- **Finding**: `CommandFactoryNote.java:178-181` builds the display with `lines.subExtract(1,1).expandsNewline(false)
  .removeEmptyColumns().toDisplay()`, one line per source line; `Display.getWithNewlines` over the joined text is one line.
- **Impact**: `class-notes.ts#finalizePendingNote` hands the block's display to `addFreeNote`.
- **Confidence**: High

## Observation: a `<style>` block written inside a note body is note text in the jar
- **Context**: a probe with `<style>`…`</style>` lines between `note … of A` and `end note` (73 diffs before, 68 after).
- **Finding**: `CommandStyleMultilinesCSS` is an ordinary multi-line command (`CommonCommands.java:88`), so the open
  note block consumes those lines first; this port extracts style blocks in a pre-pass and drops them from the note.
- **Impact**: a preprocessor divergence, not the note layer's; no issue filed yet.
- **Confidence**: High

## Observation: core's creole skipped `StripeSimple#manageCellAlignment`
- **Context**: probe `class-cellalign` went 0 → 6 when class's own note table sizer was retired; `class-linealign`
  was 12 before and after.
- **Finding**: `StripeSimple#analyzeAndAdd` strips one leading `<l>`/`<left>`/`<c>`/`<center>`/`<r>`/`<right>` marker
  from every line it is given and sets the stripe's alignment (`StripeSimple.java:148`, `:160-197`). Core's
  `StripeTable` stripped only its own `<r>` (`StripeTable.java:154-157`) and core's plain stripes none; class's retired
  `note-layout-measure-table.ts` had the cell half. `AtomTable.java:136-139` moves only a RIGHT cell in its column.
- **Impact**: ported as `legacy/stripe-cell-alignment.ts`, used by the table cell and the plain stripe; a plain stripe
  now answers `getCellAlignment()`, which `SheetBlock1#getCoef` reads.
- **Confidence**: High

## Observation: class's own shadow filter def was referenced by nothing
- **Context**: `renderer-document.ts#hasAnyShadow` wrote a `classShadow` filter def when a note cast a shadow.
- **Finding**: every class shape is a core fragment that carries its own filter def; `svg-defs.ts` collapsed the
  byte-identical `classShadow` def into it, and no shape referenced `url(#classShadow)`.
- **Impact**: `class-shadow.ts` is deleted; `activity-shadow.ts` and `sequence-shadow.ts` comments still name it.
- **Confidence**: High

## Observation: `fixtests.mjs` removes whole tests for one stale import
- **Context**: rebinding `tests/unit/class` after the class step.
- **Finding**: a type-only import of a deleted module (`NoteGeo` in `renderer.test.ts`) took 24 statements with it,
  and `ele-class-open.test.ts` was deleted for one removed getter.
- **Impact**: fix stale imports by hand first; review its diff before keeping it.
- **Confidence**: High

## Observation: the engine AST records and many theme fields are written and never read in `src`
- **Context**: after the class step of #304, looking for what the retired renderers used to read (2026-12-29).
- **Finding**: a TypeScript language-service pass (`findReferences`, counting a reference that is neither the
  declaration nor a write) over the theme and AST type files listed about 290 properties with no read under `src/`:
  about 206 in `src/core/theme*.ts`, the rest in the class, description and state AST and geometry types (`ClassNote`'s
  `target`, `position`, `text`, `color`, `tags`, `stereotype`, `url`; `StateNote.text`/`.color`; most of
  `DescriptiveLink` and `Transition`). The pass has false positives: it listed `ClassDiagramAST.diagram`, which is read
  through an intersection type. Tests read many of these fields.
- **Impact**: `Theme` is caller-facing (`caller-theme.authored.test.ts`), so removing a theme field is an API change;
  the AST fields need the parser tests rebound to the entity model. Neither was done under #304; no issue filed.
- **Confidence**: Medium (the count), High (the note fields, checked by hand)

## Observation: 177 comments in 79 `src` files name a file this branch deleted
- **Context**: `git diff --diff-filter=D --name-only b3082ccb4 HEAD -- src`, basenames grepped over `src`.
- **Finding**: most sit beside the theme fields above (`theme-graph-colors-a.ts` 20, `-b.ts` 12) and describe a
  consumer that no longer exists. Seven that described #304 itself as pending were corrected with the class step.
- **Impact**: rewording them belongs with the decision on those fields; left for a dedicated clean-up.
- **Confidence**: High
