# T9: transitions read the state arrow style (#292)

**Writes:** `src/diagrams/state/state-link-style.ts`, `state-renderer-transitions.ts`, `state-label-style.ts`,
`state-transition-label-node.ts`, `state-dot-graph.ts`, `state-composite-edge-label.ts` if it sizes labels, tests.

## Steps

1. Read `SvekEdge.java:800-910` (`getDefaultStyleDefinition`, `drawU`: line colour, thickness, the per-tag
   stereotype tier), `GraphvizImageBuilder.java:224-240` (`labelFont`), `EntityImageTransitionLabel.java:60-90`, and
   the #292 ruling on the issue.
2. Read each link's style as `StyleQueries.ARROW.add(SName.stateDiagram).withStereotype(link stereotype)` on the
   link's builder (the core `SvekEdge`/`EntityImageTransitionLabel` query, D3). Replace `STATE_ARROW_BUCKET`,
   `stateArrowLineColor`, `stateArrowHeadColor`, `stateArrowTagCascade`, `stateArrowLineThickness`, `arrowThickness`
   and the class-scoped `arrowFont*` in state with it. Label sizing in `state-dot-graph.ts` uses the same font.
3. Leave `computeArrowFontOverride` (`style-map-theme.ts:66`) for the other engines; state stops reading its output.

## Acceptance

- Given `m292_arrow_font_style` and its node-style probe, then each renders at 0 diffs (`font-weight="700"`), and the
  `snl-style-statediagram-arrow` row of `state-node-label.authored.test.ts` moves to zero.
- Given the DOT-parity gates, then each stays EQUAL.
- Given the snapshot, then every mode-1 difference is a row moving toward the jar, journaled.

Observability: N/A. Rollback: Reversible.
