# csq T13: lollipops, association diamonds, association points

## Observation: a polygon's ink is 10 px wider than its points on each side
- **Context**: `p_lollipop_assoc` was 168 wide, the jar's 178.
- **Finding**: `LimitFinder#drawUPolygon` pads both sides by `HACK_X_FOR_POLYGON` (`LimitFinder.java:169-177`). The class
  ink walk measured `<> X` and `diamond X` as plain boxes; `class-ink-shapes.ts#addDiamondInk` now pads them.
- **Impact**: any leaf drawn as a `UPolygon` needs the padding.
- **Confidence**: High

## Observation: an image's ink is its raster's width minus two
- **Context**: a lollipop label with a sprite made the document 1 px too high.
- **Finding**: `UImage#getWidth` is the raster's width minus one (`UImage.java:86-92`) and `LimitFinder#drawImage`
  subtracts one more (`LimitFinder.java:194-197`). The core port used the unrounded box of the text line. It now reads
  the raster size when the image has one. `unwind2-S7/d-actor` (description) reached 0 through this.
- **Impact**: pass `rasterDims` to `UImage.build` whenever a raster exists.
- **Confidence**: High

## Observation: `diamond X` is the activity diagram's diamond
- **Context**: `skin rose` draws `<> X` with a stroke of 1 and `diamond X` with 1.5.
- **Finding**: `EntityImageBranch.java:60-63` queries `ACTIVITYDIAG_ACTIVITY_DIAMOND` in every diagram, while
  `EntityImageAssociation.java:66-72` queries the diagram's own `diamond`.
- **Impact**: the two leaves share `kind: 'association'`; tell them apart with `isBranchLeaf`.
- **Confidence**: High

## Observation: a lollipop keeps the quotes of its name
- **Context**: `A -() "Long label"`.
- **Finding**: the jar draws the quotes, and splits the name at `\n`. The style's `LineThickness` and `LineStyle` never
  reach the circle (`getUStroke`, `EntityImageLollipopInterface.java:73-75`).
- **Impact**: the port no longer strips them.
- **Confidence**: High

## Observation: `strictuml` stops a lollipop's shadow but not a diamond's
- **Context**: `p_lolli_strict`.
- **Finding**: only the lollipop asks `skinParam.shadowing(stereotype)` (`EntityImageLollipopInterface.java:101-107`).
- **Impact**: `ShapeLeafStyle.castsShadow` carries the answer.
- **Confidence**: High

## Observation: `EntityImageLollipopInterfaceEye1/Eye2` are never drawn
- **Context**: the task's reading list names them.
- **Finding**: `GlobalConfig.USE_INTERFACE_EYE1/2` are both `false` (`GlobalConfig.java:45-46`).
- **Impact**: nothing to port.
- **Confidence**: High
