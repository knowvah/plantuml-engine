# T11: the leaf-image adapter, and the spike at 0

**Context (D2).** The spike sizes each leaf from class's own DOT node, so it cannot see a wrong size. This task replaces
that stand-in with the real adapter.

**Upstream (pin):** `svek/GeneralImageBuilder.java:100-240` (which image each leaf type gets); `svek/SvekNode.java`
(shape, shield, margins, ports); `svek/image/EntityImageClass.java#calculateDimensionSlow`, `#getShield`, `#getPorts`,
`#getMagneticBorder`.

**Writes:** `src/diagrams/class/class-leaf-image.ts` (new, with siblings under 500 lines), a seam supplier entry in
`tests/architecture/svek-driver.test.ts` if the pass module does not exist yet, `measurements/spike-core-dot.mts`, tests.

**Read:** `src/diagrams/description/description-leaf-image.ts`; `src/core/svek/SvekNode.ts:30-90` (`SvekNodeImage`);
`src/diagrams/class/{layout,class-layout-helpers,class-dot-graph,class-dot-width-floors,class-entity-port,
class-leaf-magnetic-border,class-hidetext-shield,class-hexagon-leaf,note-layout}.ts`; survey section 2.

## Steps

1. One `SvekNodeImage` per leaf type of survey section 2: size, shape, shield, ports, magnetic border, `addImpact` for a
   half lollipop.
2. The class width reads the entity's kals and the skin param's `paramSameClassWidth` when asked (D2). Core asks each
   node its size twice: once when the node is created, before the lines exist, and once for the DOT. Read
   `SvekNode.java` for which one upstream uses, and test a qualified class wider than its text.
3. Make the spike use this adapter, compare node sizes, shapes, shields and port rows one by one, compare `newpage`
   pages one by one, and handle an embedded diagram's own graph.

**Interface output (T12):** `classLeafImageOf(ctx): LeafImageOf`, where `ctx` holds the AST index by entity, the theme,
the measurer and the style reads that `preMeasureClassifiers` takes today.

## Acceptance
- Given every input of `/tmp/csd-inputs.txt`, when the spike runs, then no row is `DIFF` or `THROW`, except the #199
  emoji inputs, whose sizes equal the jar's DOT.
- Given the four `newpage` inputs, then each page's graph is EQUAL.
- Given a qualified class whose kals are wider than its text, then its width is `getKalWidth() * 1.3`.
- Given the class snapshot, then it shows 0 diffs.

Observability: N/A. Rollback: Reversible.
