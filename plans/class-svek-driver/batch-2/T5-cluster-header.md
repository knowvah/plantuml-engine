# T5: the cluster header's icon and legend

**Gaps:** 6 and 7.

**Upstream (pin):** `svek/ClusterHeader.java:120-200`; `activitydiagram3/ftile/EntityImageLegend.java`;
`svek/DecorateEntityImage.java#add`.

**Writes:** `src/core/svek/ClusterHeader.ts` (236 lines; use a sibling if it needs one), tests in
`tests/unit/core/svek/`.

**Read:** `src/diagrams/class/{class-cluster-header,class-empty-package}.ts` (both build a legend from core annotations
code); `src/core/annotations/` for the legend block; `src/core/svek/DecorateEntityImage.ts`; `docs/catalog.md` for the
visibility icon blocks. The class files stay: they draw the clusters until #302.

## Acceptance
- Given the 5 inputs of gap 6 and the 4 of gap 7, when the spike runs, then all are EQUAL, or differ only by gap 1 or 2.
- Given a package with a legend and a stereotype, then the header's size equals class's title table for the same input.
- Given the description, state and class snapshots, then they show 0 diffs.

Observability: N/A. Rollback: Reversible.
