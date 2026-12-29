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
