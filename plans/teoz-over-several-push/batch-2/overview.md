# Batch 2: a `/` group's over-several member

One task, inline. It reads T1's midpoint `Anchor` and edits the same function, so it is serial after T1.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | `NotesTile` footprint with `OVER_SEVERAL` members; 2 rows at 0 | inline | `src/diagrams/sequence/sequence-note-width.ts`, `tests/unit/sequence/note-over-several-disjoint.test.ts`, `tests/fixtures/teoz-over-several-push/`, `tests/oracle/svg-conformance/teoz-over-several-push.authored.test.ts` | T1 | [x] |

Spec: [T2-notes-group-footprint.md](T2-notes-group-footprint.md). Close the batch with the README gates.

Observability: N/A. Rollback: Reversible (per task, in the spec).
