# Batch 1: a lone note over several participants gets its footprint

One task, inline. One mechanism (D1 + D2) is read by one consumer (`parallelDisjoint`), with one gate. There is
nothing independent to split, so no parallelism.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | Midpoint `Anchor`, pre-solve `posB` on the `Scan`, `NoteTile` `OVER_SEVERAL` footprint; 20 rows at 0 | inline | `src/diagrams/sequence/sequence-layout-participant-constraints.ts`, `src/diagrams/sequence/sequence-real-force.ts`, `src/diagrams/sequence/sequence-note-width.ts`, `src/diagrams/sequence/sequence-layout-parallel-disjoint.ts`, `src/diagrams/sequence/sequence-layout-participants.ts`, `src/diagrams/sequence/sequence-tile-margins.ts`, `tests/unit/sequence/note-over-several-disjoint.test.ts`, `tests/unit/sequence/participant-row-forces.test.ts`, `tests/unit/sequence/note-width.test.ts`, `tests/unit/sequence/width-terms.test.ts`, `tests/unit/sequence/group-clearance.test.ts`, `tests/fixtures/teoz-over-several-push/`, `tests/oracle/svg-conformance/teoz-over-several-push.authored.test.ts`, `docs/catalog.md` (if exports move) | T0 | [x] |

Spec: [T1-over-several-footprint.md](T1-over-several-footprint.md). Close the batch with the README gates.

Observability: N/A. Rollback: Reversible (per task, in the spec).
