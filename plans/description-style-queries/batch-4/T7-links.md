# T7: links

**Read first:** `SvekEdge.java:255-345,810-910` (label font and the link's `Colors`, `Rainbow.build`, `strokeOfLink`,
the lollipop colour, `getDefaultStyleDefinition`), `GraphvizImageBuilder.java:120-130,230-240`, `Rainbow.java:80-95`,
`SkinParam.java:971-978` (`maxMessageSize`); the decisions.md inventory "Links" row; ssq journal 37-38.

**Do:**
1. Red: probes for a stereotyped link's `LineColor`, `LineThickness`, `FontColor` and `HeadColor` from a `<style>` tag
   (T3), a cardinality `FontSize`, an `arrow { MaximumWidth }`, on both the dot and the `!pragma layout elk` paths.
2. Green: `edgeLineColor`, `strokeFields`, `edgeLabelFont`, `cardinalityFontConfig`, `labelFields`, `buildInput`'s
   label alignment and the ELK adapter read `link.arrowStyle`/`cardinalityStyle`; `tagStyle`
   (`descriptionArrowTagCascade`) and `descriptionCascadeArrowColor` leave the drawn path (the arrow style already
   carries the stereotype tier, `SvekEdge.java:816-821`). Values with no style source upstream (the lollipop colour
   is `skinParam` at `SvekEdge.java:266-268`) stay: journal each.
3. `layout.ts:255,385-386` (DOT label sizing fonts) use the same style fonts as the renderer.
4. Caller tier (D4) on every moved read, pre-dsq expression as caller value; a caller-set
   `descriptionArrowTagCascade` keeps its tier through it.
5. Measure: snapshot, gate, svg-conformance whole (DOT-parity gates stay EQUAL), `tests/unit/description`.

## Acceptance
- Given the T7 tree, then nothing under `src/diagrams/description` reads `descriptionCascadeArrowColor`, and
  `descriptionArrowTagCascade` is read only by the caller tier.
- Given the link probes on dot and ELK, then each is ZERO.
- Given the DOT-parity gates, then every row stays EQUAL.

Observability: N/A. Rollback: Reversible.
