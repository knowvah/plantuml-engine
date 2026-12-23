## Observation: four passes, not three, edited attribute-like text
- **Context**: cse-T1, routing the string passes through `inTags`.
- **Finding**: `formatShiftedCoordinates` had the same defect as the shift and scale passes: an unscaled class member
  `x="3.14159"` was printed `x="3.142"`. It runs on every document, not on scaled ones only.
- **Impact**: any new pass over a serialized body must edit through `serialized-markup.ts#editAttributes`. The fifth,
  `applyColorMapperToFragment`, had the same defect and goes through it since the review (rows `*-mono-text`).
- **Confidence**: High (gate row `engines/unscaled-text`).
