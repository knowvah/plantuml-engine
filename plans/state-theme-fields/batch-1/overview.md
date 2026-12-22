# Batch 1: readers

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| [T1](T1-oracles.md) | Jar oracles for the four documents that still read the fields | inline | `tests/fixtures/state-style/`, `state-style.authored.test.ts` | T0 | [x] |
| [T2](T2-readers.md) | The state engine stops reading the fields | inline | `src/diagrams/state/*`, their tests | T1 | [x] |

Serial. After this batch nothing under `src/diagrams/` reads any of the 19 fields.

Observability: N/A. Rollback: Reversible. Each task file says the same.
