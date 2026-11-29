# T7a: a state box paints from its zones (#244)

**Writes:** `src/diagrams/state/state-render-colors.ts`, `state-bucket-colors.ts`, `renderer-box.ts`,
`renderer-box-zones.ts`, `renderer.ts`, their tests.

## Steps

1. Read `EntityImageState.java` whole (`:120-160`: `styleName`, `styleDescription`, the two back colours,
   `RoundedContainer`), `EntityImageState2.java`, `EntityImageStateEmptyDescription.java` (`:72`, which reads the
   name zone through `EntityImageStateCommon.java:113-116`), and `EntityImageStateCommon.java:75-90` (the name font,
   `getHorizontalAlignment`, `wrapWidth`).
2. Replace the reads of `STATE_NAME_BUCKET`, `STATE_DESCRIPTION_BUCKET`, `STATE_BODY_BUCKET`, the `state*ByStereo`
   colour maps (keeping D4's caller tier), `stateRoundCorner`, `stateCascadeRoundCorner`, `stateLineThickness`,
   `stateName/DescriptionHyperlink*` and `stateNameHorizontalAlignment` with T5's queries on `state.entity`,
   applying the entity's `Colors` and the D4 helper.
3. Remove `renderer-box.ts:201,273`'s hard-coded text colour (#244's port note), reading the zone's `FontColor`.

## Acceptance

- Given `name_description_body` and the #244 probes, then their paint attributes (fill, stroke, text fill) match the
  jar; size residuals may remain until T7b (pin today's counts).
- Given a leaf under `hide empty description` with `state { name { FontColor red } }`, then its name text is `#F00`.
- Given modes 2-5 of the snapshot, then no element changes whose mode-1 render did not (stop condition 8).

Observability: N/A. Rollback: Reversible.
