# The v1.0 final check (#136)

## Observation: a row that a divergence names can hide a defect
- **Context**: Applying the KaTeX and Smetana rulings to the open rows.
- **Finding**: Four component rows named under "KaTeX" also miss the background rectangle that the jar paints behind a
  formula (`ScientificEquationSafe.java:129-133`).
  `unknown/revezi-19-kuki251` has another structure too, but no defect: the route of a note's link decides whether the
  link becomes the pointer of the note (`SmetanaEdge.java:428-431`).
- **Impact**: `accepted-structure.ts` compares what the ruling does not cover. Do not accept a row by its name.
- **Confidence**: High

## Observation: `compareSvg` stops at a different child count
- **Context**: Most formula rows report one difference, `[childCount]`.
- **Finding**: The jar draws several glyph paths for one image, and the comparison goes no deeper into that group.
- **Impact**: One difference does not mean that the rest is equal. `formulaDiffs` compares the shapes in their order.
- **Confidence**: High
