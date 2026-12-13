# T19: the label entity drawn (#236, image)

**Upstream (pin):** `svek/image/EntityImageTransitionLabel.java`; `svek/GeneralImageBuilder.java` (its
`STATE_TRANSITION_LABEL` arm); `net/atmp/CucaDiagram.java:778-831` (`isOrphanedTransitionLabel`).

**Writes:** `src/diagrams/description/{description-leaf-image,renderer-entity}.ts`; `tests/fixtures/component-node-label/` and
its authored gate (new), shaped as `state-node-label.authored.test.ts`.

**Read:** `src/core/svek/image/EntityImageTransitionLabel.ts`; `src/core/cucadiagram/CucaDiagram.ts:185-225`;
`src/diagrams/state/state-transition-label-node.ts`;
`tests/oracle/svg-conformance/state-node-label.authored.test.ts`.

## Steps

1. Draw the leaf with the core image, its text block in the merged `ARROW + componentDiagram` font.
2. The orphan rule is already in core (`CucaDiagram.ts:192-222`, `isOrphanedTransitionLabel`); #236 still names a
   state file that no longer exists. Check that description's own removed and hidden sets
   (`description-visibility.ts`) ask the core diagram for the label entity.
3. Gate rows: the issue's two repros; `component/node-style-edge-label-{decorations,per-link,skinparam}.puml`; and the
   two diagrams of `src/test/java/nonreg/svg/ComponentEdgeLabelOrthoTest.java`, all from the pin. Add a usecase
   diagram, `left to right direction`, a multi-line label, and a `hide`d host.

## Acceptance
- Given the issue's skinparam repro, then the document height is the jar's (250) and the row has 0 diffs.
- Given the five upstream fixtures, then each row is in `ZERO`.
- Given a label whose host is removed, then the label and both links leave the graph.
- Given state, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
