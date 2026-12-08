# T7: kermor cluster notes in core

**Upstream:** `abel/Entity.java:139-151` (`addNote`, `getNotes`), `svek/ClusterDotStringKermor.java:168-170` (the note
nodes in the cluster), `svek/DotStringFactory.java:454-478` (the `solve` arm), `svek/Cluster.java` (`getColorNoteTop`,
`getColorNoteBottom`, `setNoteTopPosition`, `setNoteBottomPosition` `:291-297`, `moveDelta` `:141-144`, colours `:177-178`; drawing `:316-319`).

**Writes:**
- `src/core/abel/Entity.ts` (`addNote`, `getNotes(Position)`; TOP to `notesTop`, BOTTOM to `notesBottom`, other sides
  dropped).
- `src/core/svek/cluster-dot-string.ts` (the kermor note nodes and colours) and `src/core/svek/cluster-layout.ts`
  (the colours and note positions).
- `src/core/svek/DotStringFactory.ts` (`solve`: replace the `unported:` throw at `:326-328` with the arm).
- `tests/unit/core/svek/kermor-cluster-notes.test.ts`.

## Steps

1. Read the color-sequence allocation in `Cluster`'s constructor for `colorNoteTop`/`colorNoteBottom`, and keep its
   order: every later cluster colour depends on it.
2. The seam carries clusters as `DotInputCluster`s. Find how `svek-dot-emit-clusters.ts:295`
   (`ClusterDotStringKermor.printInternal`) and `graph-layout-build-kermor.ts` already carry the kermor body, and add
   the note nodes there, with their read-back in `graph-layout-svek-read.ts`. If the seam cannot carry them without a
   type change to `DotInputGraph`, that is stop condition 4 (sdc D2).
3. `solve` sets the note positions from the note nodes' solved boxes (`getMinXY`).

## Acceptance
- Given `!pragma kermor true` and a group with a TOP and a BOTTOM note added through `Entity#addNote`, then
  `createDotString` emits the two note nodes inside the cluster, and `solve` sets `noteTopPosition`/
  `noteBottomPosition` to the solved minimum points.
- Given a RIGHT note, then `addNote` drops it (`getNotes(RIGHT)` is empty).
- Given every kermor-free input, then the five-engine snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
