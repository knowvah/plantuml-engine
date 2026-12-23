## Observation: the `compare` corpus had no link in a node-style transition label
- **Context**: Review of the state theme field deletion (#313).
- **Finding**: `theme-snapshot.mts compare` reported no unexpected move over 12,704 inputs, yet a `[[url]]` in a
  `stateDiagramEdgeLabelStyle node` label had lost the `HyperLinkColor` of `root`, `element` and `stateDiagram`. No corpus
  document or fixture combined the two.
- **Impact**: When a theme field with a wide cascade goes, list the queries its readers stood in for and render one document
  per query against the jar. 0 differences only covers what the inputs combine.
- **Confidence**: High

## Observation: `FontConfiguration.create(skinParam, style)` takes the underline from the style
- **Context**: Checking a comment that cited `SkinParam#useUnderlineForHyperlink` for a state description's link.
- **Finding**: Since upstream `9529bad5339` (2026-12-07, issue #3109) it reads `style.getHyperlinkUnderlineStroke()`
  (`FontConfiguration.java:212-222`). Only the `FontParam` overload (`:202-206`) and `Entity.java:491-492` still read the skinparam.
- **Impact**: Comments and code that cite the skinparam for a styled text are out of date.
- **Confidence**: High
