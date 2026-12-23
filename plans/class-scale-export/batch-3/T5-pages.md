# T5: each page exports itself

**Context (D3).** The pages are stacked in one geometry and sliced for the draw. The slice sets `rawWidth` and
`rawHeight` to the already margined size, so the margin is added twice, even at 1x.

**Upstream (pin):** `NewpagedDiagram.java` `getExporter(num)`;
`descdiagram/command/CommandNewpage.java:83-95`.

**Writes:** `src/diagrams/class/class-layout-multipage.ts`, `src/diagrams/class/class-geo-geometry-types.ts`,
`src/core/later-pages.ts`, `tests/unit/class/csq-later-pages.test.ts`, `tests/unit/class/class-page-finish.test.ts`,
`tests/fixtures/class-scale-export/pages/`, the authored gate.

**Read:** `src/core/preprocessor-first-page.ts#pageAfter`; `src/index.ts:280-297`; the matching hunks of
`measurements/spike.patch`.

## Steps

1. Red: copy `probes/pages` with its oracles. `<name>.puml` holds the pages. `<name>.pageN.puml` is page N alone, its
   earlier lines blanked with `'` so that line numbers agree, and holds the `dpi` the jar would hand on. Render with
   `renderPagesSync` and compare page N with `<name>.pageN.svg`, comments included.
2. `ClassPageBoundary` carries the page's raw size, document margin and scale. `sliceClassGeometryPage` restores them.
   Type them on the interface; the spike's casts do not belong in the source.
3. `laterPage` hands on the last `dpi` set before the page, from the first page's theme too. The page's own `dpi` wins.
   Correct the module comment that says the first page's factor scales the stack.

## Acceptance
- Given an unscaled titled diagram with `newpage`, then both pages have 0 diffs (5 each today).
- Given `scale 2` on page 1 only, then page 2 is drawn at 1x. Given it on page 2 only, then page 1 is.
- Given `dpi 150`, then a page with `dpi 200`, then a page with none, then the third page is drawn at 200.
- Given `!theme cerulean` on page 1, then page 2 takes its `dpi 100` and nothing else of it.
- Given the snapshot, then 0 are further.

Observability: N/A. Rollback: Reversible.
