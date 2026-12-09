# T10c: concurrent states, composite edges and notes; remove the old pipeline

**Upstream:** `svek/ConcurrentStates.java`, `GroupMakerState.java:120-133` (the concurrent arm), `SvekEdge.java:279-388`,
`GraphvizImageBuilder.java:132-147, 251-265, 334-355` (the opale fold and the note lines).

**Writes:** `src/diagrams/state/{layout,state-svek-geometry,renderer}.ts`. Retire:
- `state-composite-concurrent.ts` (its passes; any drawing half stays);
- `state-composite-edge-label.ts`;
- `state-note-lines.ts` (the note connector lines come from the core opale fold and lines);
- `state-note-attach.ts`;
- `state-svek-draw-order.ts`;
- `hasAnyComposite` and the two-pipeline split in `layout.ts`.

Remove `ast.ts`'s `SvekEdge` copy (the merge-related fields D6 replaced). Lower `STEP_COUNTS.state` to empty.

## Steps

1. A `CONCURRENT_STATE` region is a bare builder image. Its parent is `ConcurrentStates` inside `InnerStateAutonom`.
   Read the region offsets from `ConcurrentStates#drawU`'s `separator.move(dim)` walk.
2. Notes in composites (`addScopeNotes`, `sweepOrphanNoteEdges` today) become `NOTE` leaves of the pass that owns
   them, through the model (`DotData`'s leaves). Check `state-note-layout.ts`: only its parse and sizing halves may
   stay.
3. `grep -rn layoutGraph src/diagrams/state` is empty. `ast.ts` no longer cites `SvekEdge.java`, because the code it
   copied is gone. Never just delete a citation.

## Acceptance
- Given every state golden, then `state-dot-parity` is EQUAL, and no backlog entry rose.
- Given every state snapshot input, then `jar-ward.mts` exits 0, and no conformant row is lost (state 297 conformant at
  base).
- Given `tests/architecture/svek-driver.test.ts`, then state forks no class of this layer, and `STEP_COUNTS.state` is
  removed (T13 moves state into `ON_CORE`).

Observability: N/A. Rollback: Reversible.
