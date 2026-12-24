## Observation: `hyperlinkUnderline false` reaches a font two ways
- **Context**: review of csp (#350), after `SkinParam#useUnderlineForHyperlink` began to answer `null`.
- **Finding**: upstream's `FontConfiguration.create(skinParam, FontParam, …)` passes the skin param's `null`
  (FontConfiguration.java:202-206), and underlined text in such a font is a jar error page. `create(skinParam, style)`
  passes `style.getHyperlinkUnderlineStroke()`, thickness 0 (`:212-222`), and the text draws without a line.
- **Impact**: a font built from a style must read `Style#getHyperlinkUnderlineStroke`.
- **Confidence**: High; ebnf and timing probes against the jar.

## Observation: activity and state still differ on that skinparam
- **Context**: the same probes on the engines outside csp.
- **Finding**: `skinparam hyperlinkUnderline false` with `:a __x__;` in a new-syntax activity diagram is an error page of
  ours, and the jar draws it (`activity-text-sheet.ts` and `activity-creole-sheet.ts` pass `null`). A state's description
  and a transition label keep an underline the jar does not draw (1 and 2 diffs). `entity-state-description.ts` reads the
  skin param where the Java reads the style.
- **Impact**: not from csp, whose commit does not touch these paths. Unfiled and unfixed.
- **Confidence**: High; measured on the mission commit.
