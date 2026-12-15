# Batch 2: a group reads the chain through a top/bottom wrapper

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T2 | `group-right-bottom-right` 11 → 0: the outermost wrapper's drawn extent through a `bottom`/`top` wrapper | inline | `src/diagrams/sequence/sequence-layout-group-clearance.ts`, `src/diagrams/sequence/sequence-layout-note.ts`, `src/diagrams/sequence/sequence-layout-frame-extent.ts`, `tests/unit/sequence/self-note-stack.test.ts`, `tests/fixtures/teoz-self-note-stack/`, `tests/oracle/svg-conformance/teoz-self-note-stack.authored.test.ts` | T1 | [x] |

Spec: [T2-group-through-bottom.md](T2-group-through-bottom.md). Close the batch with the README gates.

Observability: N/A. Rollback: Reversible.
