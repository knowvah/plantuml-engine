# T10: Chen EER lays out and draws through the core driver

**Upstream:** as T9a/T9b. Chen has no groups (`cheneer-dot.ts#getCluster2` throws), uses the `activityDiagram` style
name for links (`cheneer-edge-text.ts:38`), and sets `aspect`/`ratio` (`cheneer-dot.ts#skekGraphAttrs`). Find each of
those in the core classes' upstream source (`DotStringFactory#createDotString`, `GraphvizImageBuilder`'s constructor
`styleName`, `getStyleName`) before deciding how Chen reaches them.

**Writes:** `src/diagrams/cheneer/{layout,renderer,renderer-edge}.ts`; delete `cheneer-dot.ts`, `cheneer-links.ts`,
`cheneer-spacing.ts`, `cheneer-edge-text.ts`, `layout-geometry.ts`, `renderer-svek-result.ts`; tests under
`tests/unit/cheneer/` that import them.

## Steps

1. Same shape as T9a and T9b, in one task (Chen's copy is a subset of legacy activity's). Split it into two commits if
   the snapshot needs a green step between layout and drawing.
2. `ChenEerDiagram`'s diagram type reaches `CucaDiagramFileMakerSvek`'s dispatch: no simplifier runs for it.
3. Regenerate the fork pin (entries only removed) and run the catalog.

## Acceptance

- Given every Chen golden, then the DOT-parity test is EQUAL and size deltas are within `size-backlog.json`.
- Given the snapshot `--engines activity-legacy,cheneer`, then 0 differences.
- Given `cuca-fork-pin.json`, then `src/diagrams/cheneer` has no fork of this layer.

Observability: N/A. Rollback: Reversible.
