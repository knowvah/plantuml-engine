## Observation: a node-style label is styled as a state diagram's, whatever the diagram
- **Context**: porting #236, the link label drawn as an entity, to description.
- **Finding**: `EntityImageTransitionLabel.java:70` hard-codes `SName.stateDiagram`. `<style> componentDiagram { arrow
  {...} }` does not reach the label in a component diagram; `stateDiagram` or a bare `arrow` does. Jar-verified by
  `tests/fixtures/component-node-label/component-arrow-style.puml`.
- **Impact**: do not pass the diagram's own `SName` to `transitionLabelStyleQuery`.
- **Confidence**: High

## Observation: only a state label node gets the orthogonal rebuild
- **Context**: `splines=ortho` with node-style labels.
- **Finding**: `DotStringFactory#alignEdgesAtLabelNodes` looks for names starting `transition_`; description's label is
  named `edge_label_N` (`CommandLinkElement.java:464`), so the jar leaves its lines as graphviz routed them.
- **Impact**: the two `ortho-*` rows are at 0 diffs without it.
- **Confidence**: High

## Observation: a note on a node-style label has no jar output
- **Context**: `A -[node]-> B : go` followed by `note on link`.
- **Finding**: `isRemoved` and `isOrphanedTransitionLabel` ask each other without end (`CucaDiagram.java:796-831`), and
  the jar overflows its stack. We render an error page too.
- **Impact**: no fixture can hold one until a re-pin changes it.
- **Confidence**: High

## Observation: a caller's theme does not reach the label entity
- **Context**: `RenderOptions.theme` with node-style labels.
- **Finding**: the label is a core image, styled by the style tree; a caller's theme is not a style yet (#312).
- **Impact**: #312 closes it, as for every core image. State's label has the caller tier until #303.
- **Confidence**: High
