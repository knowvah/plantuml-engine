# Batch 1: each self note anchors on the wrapper before it

One task, inline: one mechanism (D1) read by three consumers, and one gate. There is nothing independent to split,
so no parallelism.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | Anchor, drawn extent and box margin read the wrapper chain; 17 rows at 0 | inline | `src/diagrams/sequence/sequence-note-anchor.ts`, `src/diagrams/sequence/sequence-layout-note.ts`, `src/diagrams/sequence/sequence-tile-margins.ts`, `tests/unit/sequence/self-note-stack.test.ts`, `tests/unit/sequence/sequence-tile-margins.test.ts`, `tests/fixtures/teoz-self-note-stack/`, `tests/oracle/svg-conformance/teoz-self-note-stack.authored.test.ts` | T0 | [x] |

Spec: [T1-chain-anchor.md](T1-chain-anchor.md). Close the batch with the README gates.

Observability: N/A. Rollback: Reversible (per task, in the spec).
