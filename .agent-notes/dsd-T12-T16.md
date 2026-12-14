## Observation: the solved pass has two frames
- **Context**: description (dsd T12) reads the pass back in the jar's svek frame.
- **Finding**: `layoutGraph` subtracts an `originShift` from every position. State's composites expect that; the
  subtraction rounds, and a document width the jar truncates can lose a pixel (`mevupe`). `SvekDriverSeams.svekFrame`
  leaves the result where it was read, with a zero `originShift`.
- **Impact**: class (#336) should pass `svekFrame` too, and then state's use of the shifted frame can go.
- **Confidence**: High

## Observation: `muteToType` makes a second layout of one diagram differ
- **Context**: laying one parsed diagram out twice.
- **Finding**: the first layout mutes an empty package to a leaf for good (`GraphvizImageBuilder.java:426`), so the second
  prints it among the root's leaves. `src/index.ts` lays each parse out once.
- **Impact**: a caller that keeps an AST and lays it out again gets another element order. Parse again instead.
- **Confidence**: High

## Observation: an edge's `from` and `to` in a description DOT are uids now
- **Context**: the five-engine snapshot and tests that read `DotInputGraph`.
- **Finding**: they were AST ids. `tests/helpers/dot-graph-names.ts` renames a graph by entity name for a test.
- **Impact**: use that helper (`description-layout.ts#graphOf`) rather than asserting uids.
- **Confidence**: High

## Observation: `description-*-caller-*` is where a caller's theme still reaches core's drawing
- **Context**: core draws the lines from the style; `RenderOptions.theme` is not a style (#312).
- **Finding**: `description-caller-links.ts` and `description-caller-note.ts` override the inputs core builds.
- **Impact**: #312 retires both.
- **Confidence**: High
