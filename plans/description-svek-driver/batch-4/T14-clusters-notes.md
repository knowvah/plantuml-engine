# T14: clusters and notes from the solved pass

**Upstream (pin):** `svek/Cluster.java:298-420`; `svek/DotStringFactory.java:362-460` (the KERMOR arm of `solve`);
`svek/FrontierCalculator.java`; `svek/image/EntityImageNote.java` (the opale).

**Writes:** `src/diagrams/description/description-svek-read.ts`, `renderer-cluster.ts`, `renderer-note-opale.ts`,
`layout-helpers.ts`. Retire `frontier-cluster-bbox.ts`, `layout-cluster-boxes.ts`, `renderer-cluster-note.ts`, and the
KERMOR node path in `parse-state-notes.ts` (T10 step 3).

**Read:** `src/core/svek/{cluster-layout,cluster-kermor-notes,graphviz-image-builder-opale}.ts`;
`src/diagrams/state/state-svek-pass-read.ts:100-170` (`drawnClustersOf`: why two walks);
`src/diagrams/description/layout-cluster-boxes.ts`.

## Steps

1. A cluster's drawn box is `ClusterLayout#getRectangleArea` after the draw's own refit. Read
   `state-svek-pass-read.ts:112-150` before you count the walks.
2. The opale attachment comes from core `isOpalisable` and the solved line, not from a search over edges
   (`findOpale`, `renderer-draw-sequence.ts:160`).
3. KERMOR notes draw with core `drawKermorNotes`.

## Acceptance
- Given gap 2's 42 inputs, then each cluster's box equals the base's, or moves to the jar's.
- Given the `component__kgn-*` fixtures, then each stays at its base diff count or lower.
- Given a note linked to one node, then its opale points equal the base's.
- Given the snapshot, then every `DIFF` is jar-ward.

Observability: N/A. Rollback: Reversible.
