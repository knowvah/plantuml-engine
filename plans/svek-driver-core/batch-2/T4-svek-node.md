# T4: `SvekNode`

**Upstream:** `svek/SvekNode.java` (513). **Writes:** `src/core/svek/SvekNode.ts` (+ a sibling if the hook forces),
`tests/unit/core/svek/SvekNode.test.ts`.

## Steps

1. Port the class whole: constructor (uid from `ColorSequence`, shape type and dimension from the `IEntityImage`,
   `getDimImage` `:114-118`), `appendShape` (`:132-172`) producing the `DotInputNode` the seam takes (D2) with every
   branch of `appendShapeInternal`/`appendHtml`/`appendLabelHtml*`/`appendTr`/`appendTd` (`:193-344`; port, record and
   HTML-port shapes), `getLayoutWidth`, `shield`, `getMaxWidthFromLabelForEntryExit`, the geometry getters,
   `moveDelta`/`resetMove`, `setPolygon`/`getPolygon`, `getOverscanX`, `addImpact`/`drawKals`/`fixOverlap`/`fixHoverlap`/
   `drawList` (the `Kal` path), `getMagneticBorder`, `getBestMatch`.
2. Where the port already builds the same node (`activity-legacy-dot.ts` node records, `cheneer-dot.ts#printEntities`,
   `graph-layout-node-corner.ts`, `graph-layout-polygon.ts`), call the core helper rather than copy it, and cite both.
3. `moveSvek`'s read of the solved position comes from `DotLayoutResult` through `graph-layout-svek-read.ts` (D2),
   not from SVG text.

## Acceptance

- Given a legacy activity golden leaf (pick `oracle/goldens/activity-legacy/<slug>` with an octagon and a rectangle
  leaf), when `appendShape` runs, then the `DotInputNode` equals the one `buildActivityLegacyDot` produces for that
  leaf today (uid, shape, width, height, attributes).
- Given a Chen EER entity with ports, then the HTML-port node equals `buildChenDot`'s.
- Given a solved layout, when the position is read and `moveDelta(dx, dy)` applied, then `getMinX`/`getMinY` equal
  the engine copy's node geometry plus `(dx, dy)`.

Observability: N/A. Rollback: Reversible.
