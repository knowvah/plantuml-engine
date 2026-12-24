> **Superseded (2026-12-23, #350):** the name `CucaSkinParam` is gone. The class is core's `SkinParam`; the finding holds.

## Observation: a class AST built by hand has no skin params in core
- **Context**: rewriting class unit tests against the core classes.
- **Finding**: the core skin param (`CucaSkinParam`) reads the diagram the parser built. A `skinparam` or `<style>` line
  reaches it only when it is in the source and is parsed; a `Theme` override passed to the layout does not. A test that
  builds a `ClassDiagramAST` by hand goes through the test helper `asParsed`.
- **Impact**: write skin params into the test's source.
- **Confidence**: High

## Observation: a `LinkConstraint` keeps its points in the jar's frame
- **Context**: `{xor}` lines between two links (`svek-edge-constraint.ts`).
- **Finding**: `LinkConstraint.x1..y2` are written by the ink walk and read by the draw. `moveDelta` runs between them,
  so the points are not in the frame of the drawing. Core stores them with `DotStringFactory#getOriginShift`.
- **Impact**: a caller that renders one geometry twice must restore this state: `svek-draw-state.ts` does, for `Kal` too.
- **Confidence**: High

## Observation: `!pragma layout smetana` links are another class upstream
- **Context**: the link comments of three Smetana fixtures.
- **Finding**: `SmetanaEdge.java:131-200` draws them: no comment, no id, no `data-source-line`, extremities before the
  path. A diff count can rise when this is right, because the shapes then pair with the jar's and each coordinate counts.
- **Impact**: read the element order, not the count, on a Smetana row (ruling 2026-08-09).
- **Confidence**: High

## Observation: a hidden link still makes its note opale
- **Context**: `note "x" as N` with `N -[hidden]- A`.
- **Finding**: `onlyOneLink` skips only an invisible link (`isInvis`), not a hidden one, so the note keeps its pointer
  (`class-svek/opale-hidden-link`).
- **Impact**: `[hidden]` and `isInvis` are different flags in this layer.
- **Confidence**: High

## Observation: colours relative to the background need it in a fragment
- **Context**: class draws its lines into a klimt fragment.
- **Finding**: `renderDrawableToFragment` had no back colour, so `automatic` colours resolved against white.
- **Impact**: pass the document's back colour to every fragment.
- **Confidence**: High

## Observation: measurement scripts that no longer run or mislead
- **Context**: closing the batch.
- **Finding**: `plans/class-svek-driver/measurements/spike-core-dot.mts` compares core with class's own graph builder, so
  it runs only at or before `d838f922c`. `scripts/oracle-render.sh` draws page 1 of a `newpage` source only.
- **Impact**: check out that commit to rerun the spike; compare later pages by `@startuml` blocks.
- **Confidence**: High
