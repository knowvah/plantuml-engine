# T13: lines drawn by core

**Upstream (pin):** `svek/SvekResult.java:69-102` (the line loop); `svek/SvekEdge.java:254-345, 856-980`.

**Writes:** `src/diagrams/description/description-svek-lines.ts` (new), `renderer.ts`, `renderer-draw-sequence.ts`
(`drawEdges`, `buildEdgeMagnets`), `layout-ink-shift.ts` (the lines' ink comes from the core walk). Retire
`renderer-edge.ts`, `link-edge-attrs.ts`, `layout-geo-post.ts`, `link-note-box.ts`, `link-note-block.ts`, and the
edge types in `layout-helpers-types.ts`. Rewrite the tests that reached them.

**Read:** `src/diagrams/state/{state-svek-lines,state-svek-caller-theme}.ts`; `src/core/svek/svek-result-edges.ts`;
`src/diagrams/description/{renderer-edge,description-caller-tier,link-colors}.ts`;
`plans/state-svek-driver/decision-journal.md` rows 19, 22 and 23.

## Steps

1. Draw the lines in `Bibliotekon#allLines` order with one shared id set, at upstream's place in the sequence
   (clusters, nodes, lines).
2. Compare the inputs first: for each snapshot input, the old `SvekEdgeInput` and core's `edgeInputsOf` must agree field
   by field, or the difference is journaled with the Java line. Then switch.
3. The caller's theme must reach what it reaches today: arrow colour, label font, label background.
4. `description-elk-adapter.ts` imports `arrowLabelFontConfig` from `renderer-edge.ts`: move it to the adapter's side.
5. Once description no longer passes a text label, `SvekEdgeTextLabel` (`svek-edge-label.ts`) may have no caller left.
   Check class, then remove it or hand it to #336.

## Acceptance
- Given every description snapshot input, then each `DIFF` is jar-ward, and no conformant row is lost.
- Given a hidden link, then only its comment is drawn, and the document size still counts it (`LimitFinder.java:79`).
- Given a self-link on a group, then its x shift equals the jar's (`SvekEdge.java:888-894`).
- Given a caller theme with an arrow colour, then the line and head take it, as they do on the base.
- Given the retirements, then `STEP_COUNTS.description` loses `layout-geo-post`'s `GraphvizImageBuilder` row, and
  `grep -rn computeMergedLabelBox src/diagrams/description` finds nothing.

Observability: N/A. Rollback: Reversible.
