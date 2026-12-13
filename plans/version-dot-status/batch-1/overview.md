# Batch 1: one block, signed

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-one-dot-status.md) | `version` and `testdot` share `addDotStatus`; the row is re-pinned | inline | `PSystemVersion.ts`, `core/version.ts`, two unit tests, `authored-baseline.json`, the build tool, `docs/catalog.md` | T0 | [x] |
| [T2](T2-sign-and-document.md) | Sign `cov-version`; update `DIVERGENCES.md` | inline | `oracle/accepted-divergences.json`, `DIVERGENCES.md` | T1 | [x] |

T2 quotes T1's measured score, so the tasks are serial. Close with the README gates, tick this table and the README, and
journal the counts and the close sha.
