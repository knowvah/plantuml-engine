# Batch 1: snapshot, gate

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-gate.md) | Capture the snapshot, add the authored gate at today's counts | orchestrator | `tests/fixtures/core-skin-param/`, `tests/oracle/svg-conformance/core-skin-param.authored.test.ts` | T0 | [x] |

Close: the task contract's batch close. No `src/` file changes.
