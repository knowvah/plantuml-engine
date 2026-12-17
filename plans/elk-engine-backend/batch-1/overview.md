# Batch 1: the elk-engine backend

One task, inline. Nothing switches yet: `loadElk()` still returns elkjs, so every gate measures the base behaviour
plus a new, unused backend.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | Add `@knowvah/elk-engine@1.2.3`; `createElkEngineBackend` over its object model; contract suite on it | inline | `package.json`, `package-lock.json`, `src/core/elk/elk-engine-*.ts`, `tests/unit/elk/elk-engine-backend.test.ts`, `docs/catalog.md` | T0 | [x] |

Spec: [T1-elk-engine-backend.md](T1-elk-engine-backend.md).

Close the batch with the README gates.
