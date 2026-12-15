# teoz-self-note-stack (#240) observations

## Observation: the note-on-message wrapper chain is folded in four places
- **Context**: making a self note read the tile it wraps (`TileBuilder.java:102-121`).
- **Finding**: the same upstream wrapper rules are folded by (1) the layout `Chain` in `sequence-layout-note.ts`
  (absolute x, post-solve), (2) `ensureOwnBoxClearsSelf` in `sequence-tile-margins.ts` (offsets from `posC`),
  (3) `selfWrapperOffset` in `sequence-layout-self-reach.ts` (offsets from `posC`; split out of
  `sequence-layout-group-clearance.ts` at code review), and (4) `wrappedExtent` in
  `sequence-layout-parallel-disjoint.ts` (symbolic `Anchor` footprints, `&` disjoint push). (1)–(3) share
  `wrapExtent`/`wrapLayoutExtent` (`sequence-note-anchor.ts`); (4) keeps its own module-private `TileFootprints`
  over anchors, and already resets the drawn extent to the layout one at a `top`/`bottom` wrapper. `wrapExtent` and
  (4) carry a comment naming each other.
- **Impact**: a change to any `CommunicationTile*Note*` extent rule must land in `wrapExtent` and in (4).
- **Confidence**: High (read all four; 32 gate rows at 0 diffs).

## Observation: `CommunicationTileSelf.java` line citations in the port are ~7 lines stale at pin `1b659af4e`
- **Context**: citing `getMinX`/`getMaxX`/`getDrawnMinX`/`getDrawnMaxX` for `selfLoopExtent`.
- **Finding**: the port's comments cite `:263-277` and `:293-307`; at the pin `getMinX` is `:256`, `getMaxX` `:265`,
  `getCompWidth` `:272`, `getDrawnMinX` `:286`, `getDrawnMaxX` `:296`. The `CommunicationTileSelfNote*` citations
  in older comments (`:108-114`, `:154-178`, `:170-177`) are likewise off (now `:111-116`, `:176-180`). Corrected
  at code review in every file the mission touched; still stale in `sequence-layout-frame-extent.ts:176,182,259-261`,
  `sequence-layout-width.ts:89` and `sequence-layout-participant-constraints.ts:194`.
- **Impact**: grep the Java by method name, not by a cited line, when reading these classes.
- **Confidence**: High (grep -n at the pin).
