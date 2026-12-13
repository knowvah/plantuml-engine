# T11: the leaf image adapter, and equal DOT everywhere

**Context.** The last step before the move. When it closes, the core driver produces description's own graph for every
input, so batch 4 can only fail in the read-back.

**Upstream (pin):** `svek/GraphvizImageBuilder.java:357-402` (`printEntities`, `printEntityInternal`);
`svek/IEntityImage.java`; `svek/SvekNode.java:132-165`.

**Writes:** `src/diagrams/description/description-leaf-image.ts` (new); `tests/architecture/svek-driver.test.ts`
(`SEAM_SUPPLIERS` gains description's module at T12, not here); `plans/description-svek-driver/measurements/spike-core-dot.mts`;
tests in `tests/unit/description/description-leaf-image.test.ts`.

**Read:** `src/diagrams/state/state-leaf-image.ts` (the pattern); `src/diagrams/description/layout-dot-tree.ts:108-265`
(`buildPortNode`, `buildAnchorNode`, `buildDotNodes`); `layout-helpers-shape-endpoint.ts:100-212`;
`layout-leaf-type.ts:27-58`; survey section 2.

**Interface output (consumed by T12):** `descriptionLeafImageOf(ast, theme, measurer): LeafImageOf`.

## Steps

1. Each leaf answers `calculateDimension`, `getShapeType`, `getShield`, `getOverscanX`, its ports (MAP, JSON) and its
   port label width (T4) from description's sizers. `drawU` throws `UnportedError('description leaf drawU', '#303')`.
2. A `NOTE` must satisfy core's opale fold (`graphviz-image-builder-opale.ts` reads `EntityImageNote`), as
   `StateNoteImage` does.
3. Switch the spike to the real skin param (T8) and the real adapter, and delete its stand-ins.

## Acceptance
- Given each of the 1,294 inputs that reaches description's layout, when the spike runs, then every one is EQUAL or has
  no graph on both sides. There is no DIFF and no THROW. Journal the totals.
- Given each flat golden, then every `DotInputNode`'s width, height, shape, shield margins and ports equal
  `buildDotNodes`'s.
- Given a MAP leaf with two rows, then the image answers both encoded port ids.

Observability: N/A. Rollback: Reversible.
