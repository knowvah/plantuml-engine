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
