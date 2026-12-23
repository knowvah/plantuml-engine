# T14: clusters, neighbourhoods and notes from the solved pass

**Upstream (pin):** `svek/Cluster.java#drawU`; `svek/SvekResult.java:69-90`;
`svek/GraphvizImageBuilder.java:132-165, 280-300, 367-385` (the opale choice); `svek/image/EntityImageNote.java`;
`net/atmp/CucaDiagram.java:778-794` (a note's hidden host).

**Writes:** `src/diagrams/class/{class-svek-read,renderer-group,renderer-note-dispatch,renderer-leaf,note-opale}.ts`.
Retire `class-dot-clusters` (but for ELK), `class-geo-builders-port`, `class-kal-overlap`'s last readers,
`class-edge-group-inheritance`, `class-leaf-magnetic-border`, `note-freestanding`, `note-hidden`,
`renderer-note-connector`.

**Read:** `src/core/svek/{cluster-layout,cluster-kermor-notes,graphviz-image-builder-opale}.ts`;
`src/diagrams/description/{description-svek-pass,renderer-note-opale}.ts`; T7's interface output.

## Steps

1. A cluster's drawn box is `ClusterLayout#getRectangleArea` after the draw's own refit: each walk refits a cluster with
   ports. Read `description-svek-pass.ts` before you count the walks.
2. Core's opale choice drives the note: an opale line draws nothing itself, and the note's outline points at the solved
   line's end (D10). Class keeps drawing the body.
3. A node's neighbourhood draws right after the node, through T7's function, as a fragment in the class document.
4. KERMOR group notes draw before their cluster, through core `drawKermorNotes`.

## Acceptance
- Given `class-style/p_port_style`, then the cluster's box equals the base's, or moves to the jar's.
- Given the three `hidden-note-host/hnh-note-to-note*` probes and `hnh-hidden-link-remove`, then each has fewer diffs
  than its row in `hidden-note-host.authored.test.ts`, and the row is lowered.
- Given `skinparam groupInheritance 2`, then the drawn polygon and lines equal the base's.
- Given the snapshot, then every `DIFF` is jar-ward.

Observability: N/A. Rollback: Reversible.
