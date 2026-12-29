# #303 step 1: state leaf images through core `EntityImage*`

## Observation: core already holds the whole state drawing stack; notes are what keeps state's pass walk alive
- **Context**: Retiring state's leaf sizers and renderers so every state leaf is built by core
  `GeneralImageBuilder#createEntityImageBlockInternal` and drawn by its image.
- **Finding**: `src/core/svek/InnerStateAutonom.ts`, `ConcurrentStates.ts` and `SvekResult.ts` each have a ported
  `drawU`, and core `GroupMakerState` already builds them as the images of a pass's nodes. State's renderer still
  walks the pass itself (`renderer.ts#renderSvekResult`) and draws a composite's box with
  `renderer-composite-box.ts`, because a note's image is `EntityImageNoteSized`, sized by
  `state-note-layout.ts#measureNote` and drawn by `renderer-note.ts` (core `EntityImageNote` differs on 21 of 169
  state notes, `state-leaf-image.ts`).
- **Impact**: After #304 moves state notes, the state pass can draw through `SvekResult#drawU`, which retires
  `renderer-composite-box.ts`, `renderer-box-symbol.ts` (the remaining `EntityImageState#drawSymbol` fork),
  `state-cluster-style.ts`'s fallbacks, `layout-ink-extent.ts`'s composite rules and the `minMaxOf` seam. No umbrella
  (#301-#304) names that step. The #302 state note's line "#303 retires the `minMaxOf` seam" is superseded by this.
- **Confidence**: High

## Observation: a gradient never equals another gradient upstream
- **Context**: 13 rows of `diagram-style-scope.ratchet.test.ts` (`state__gradient-BackgroundColor-*`,
  `state__casc-control-theme`) lost conformance when core `EntityImageState` first drew state leaves.
- **Finding**: `EntityImageState.java:141` draws one shape when `northBackcolor.equals(southBackcolor)`. Only
  `klimt/color/HColorSimple.java:84-90` defines `equals`; an `HColorGradient` compares by identity, so two zones that
  resolve to the same gradient text still draw the `RoundedContainer`. The port compared `asString()`.
- **Impact**: `EntityImageState.ts#sameColor` mirrors the Java equality. The state survey has no gradient row, so only
  the ratchet and the authored row `probe_zone_gradient` see this.
- **Confidence**: High

## Observation: core leaves write the jar's markup shape, state's own drawings do not yet
- **Context**: Rebinding unit tests that matched `stroke="…" stroke-width="…"` on a state box.
- **Finding**: A core-drawn leaf writes `fill="…" style="stroke:…;stroke-width:…;"`, text as `fill` then `font-size`,
  and its group's `data-source-line` and path-qualified `data-qualified-name` (`E.F`, `E..start.E`), as the jar does.
  State's composite box and note still write `stroke`/`stroke-width` attributes and `font-size` before `fill`, and
  the old leaf code named a nested leaf `F` and a scoped start `__init_E`. The conformance comparator treats both
  shapes as equal and does not compare those two group attributes, so surveys do not move on either.
- **Impact**: A test on a leaf's markup matches the `style` form; one on a composite's own box or a note still matches
  attributes until that drawing moves.
- **Confidence**: High

## Observation: a hand-built `StateNodeGeo` leaf can no longer be rendered
- **Context**: `tests/unit/state/renderer.test.ts` and four other files built leaf geometries by hand.
- **Finding**: A leaf's image exists only on the pass's `SvekNode` (`node.getImage()`), which layout builds. The
  geometry of a leaf is now id, kind, display, box, `coreLeaf` and `creationIndex`; `tests/helpers/state-stub-passes.ts`
  is deleted.
- **Impact**: Leaf tests render a source and pin the jar's markup for it. A hand-built record without `coreLeaf` takes
  the composite rules of `layout-ink-extent.ts`.
- **Confidence**: High

## Observation: two pre-existing divergences seen while probing
- **Context**: Authoring probes for empty concurrent regions.
- **Finding**: A composite mixing `--` and `||` separators differs from the jar by 18 diffs (26 before this step).
  `EntityImageMap#drawU` is at CCN 11 against the limit of 10, as it was before.
- **Impact**: Neither is in a #301-#304 member issue.
- **Confidence**: High (measured), mechanism of the separator divergence not read
