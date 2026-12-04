# T9a: legacy activity lays out through the core driver

**Upstream:** `svek/CucaDiagramFileMakerSvek.java:59-87`, `GraphvizImageBuilder.java:207-320`,
`net/atmp/CucaDiagram.java:470-490` (the maker choice; the ELK branch stays, it is #305's).

**Writes:** `src/diagrams/activity-legacy/layout.ts`; delete `activity-legacy-dot.ts`, `activity-legacy-dot-ends.ts`,
`activity-legacy-links.ts`, `activity-legacy-spacing.ts`, `activity-legacy-edge-text.ts`, `layout-geometry.ts`,
`CucaDiagramSimplifierActivity.ts`, `GroupMakerActivity.ts` (if T8 did not already); rewrite the unit tests under
`tests/unit/activity-legacy/` that import them against the core classes, asserting the same values.

## Steps

1. `layoutActivityLegacy` keeps the ELK branch first (`CucaDiagram.java:478-479`), then calls core
   `CucaDiagramFileMakerSvek#getTextBlock`, which runs the simplifier, the builder and `solve`. The engine-specific
   inputs the copy passed (`ActivityLegacySkinParam`, the measurer/`StringBounder`, `NodePolygonStore`) reach the core
   classes through the diagram's skin param and the `StringBounder`, as upstream's do. A value the copy passed that
   upstream reads from somewhere core cannot reach is stop condition 4.
2. What the renderer reads from `ActivityLegacyGeometry` it now reads from the `SvekResult` (`Bibliotekon` nodes,
   lines, clusters). Keep the renderer compiling with a thin read of the core objects in this task; T9b replaces the
   drawing.
3. `layout-elk.ts` may import from deleted modules (`dotShapeOf`, edge texts): point it at the core classes.
4. Regenerate the fork pin (entries only removed) and run the catalog.

## Acceptance

- Given every legacy activity golden, when the DOT-parity test runs, then every golden is EQUAL and size deltas are
  within `size-backlog.json`.
- Given the snapshot `--engines activity-legacy,cheneer`, then 0 differences.
- Given `grep -rlE "GraphvizImageBuilder|DotStringFactory|SvekNode|Bibliotekon|CucaDiagramFileMakerSvek"
  src/diagrams/activity-legacy`, then every hit imports the core module it cites.
- Given a legacy activity whose note embeds another legacy activity (`{{ }}`), then both render as before (no shared
  `Bibliotekon` or counter across the two makers).

Observability: N/A. Rollback: Reversible.
