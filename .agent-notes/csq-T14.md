# csq T14: state residuals

## Observation: `<plain>` keeps the face of the style's font
- **Context**: carrying `FontStyle bold` to the text of a state.
- **Finding**: bold and italic have two sources in the jar: the run's own style flags, and the face of the font itself.
  `DriverTextSvg.java:91-109` writes weight 700 for a bold run, else the face's weight when it is not 400. `<plain>`
  clears the run's flags only. Putting the style's bold in the run's flags loses it under `<plain>`.
- **Impact**: the face travels on the zone text (`StateZoneText.fontFace`) and is applied at draw, not merged into a run.
- **Confidence**: High

## Observation: a shadowed polygon widens the canvas, not the layout
- **Context**: `p_state_choice_big`, a `<<choice>>` with `Shadowing 25`.
- **Finding**: `LimitFinder` gives a polygon no shadow, but `SvgGraphics#svgPolygon` makes `2 * deltaShadow` past each
  point visible (`SvgGraphics.java:129-133,710-712`). Below about `Shadowing 5` the document margin hides the difference.
- **Impact**: `renderer.ts#choiceCanvas` takes the maximum of both. Class does the same in `class-group-extent.ts`.
- **Confidence**: High

## Observation: `<<sdlreceive>>` has no divider
- **Context**: `p_state_font` was 1 px too wide.
- **Finding**: the ink walk counted a divider line for every leaf with a header. `USymbolFrame.java#drawFrame` draws a
  rectangle and a notch only.
- **Impact**: `layout-ink-extent.ts#rendersDivider` excludes it.
- **Confidence**: High
