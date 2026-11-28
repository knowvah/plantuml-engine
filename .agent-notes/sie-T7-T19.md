## Observation: upstream's StyleIndex holds styles in EnumMap tree order, not file order
- **Context**: sie T6/T7, comparing the port's index with the old StyleStorage and the jar's dump.
- **Finding**: `LegacyStyleFlattener` walks `MergedStyleNode`'s EnumMap children (SName ordinal), so `getAllStyles()` starts `[activity, activityDiagram]`, not `root`; a `<style>` folds into existing entries in place and appends new queries (StyleIndex.java:154-169).
- **Impact**: dumps and delta fixtures are positional against the skin dump; never compare against file order.
- **Confidence**: High (jar dump equals the port's index entry for entry)

## Observation: the bundled d.ts carries the JSDoc of every public Theme type
- **Context**: sie T13, re-pointing comments that cited the removed StyleSignatureBasic/StyleStorage.
- **Finding**: comment-only edits in `theme*.ts`, `build-theme.ts`, `style-cascade-class-snames.ts`, `ClockwiseTopRightBottomLeft.ts`, `renderer-classifier-rows.ts` change `dist/plantuml-engine.d.ts`.
- **Impact**: a mission that freezes the d.ts must leave those comments alone (6 still name the old classes).
- **Confidence**: High (cmp before/after)

## Observation: RawStyleParser accepts a valueless non-numeric property; old authored oracles show error pages
- **Context**: sie T8, diagram-style-scope `*__malformed-novalue` rows.
- **Finding**: only `isNumeric` PNames (Shadowing, LineThickness, RoundCorner, DiagonalCorner, MinimumWidth, BarWidth, MarkerSize; RawStyleParser.java:236-249) are checked; `BackgroundColor` with no value parses. Both the a720bdd and b066ee08c jars draw these rows; their committed oracles predated that and were re-rendered (flagged). A bare top-level property is now an error.
- **Impact**: any authored oracle older than the a720bdd re-pin that shows a style error page may be stale; re-render before trusting it.
- **Confidence**: High

## Observation: packet cov-err-style crashes the pinned jar (width=NaN), not a style error
- **Context**: sie T15.
- **Finding**: `packetdiagDiagram { FontSize` (no value) parses; PacketBlock.java:272 then builds `XDimension2D(width=NaN)` and the jar crashes; the committed oracle is the pre-re-pin NPE page.
- **Impact**: the row is conformant only by the error-page ruling; its oracle file is stale.
- **Confidence**: High (oracle-render output)
