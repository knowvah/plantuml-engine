# Batch 1: snapshot harness, method survey

Measurement and mapping only: no `src/` change. The close skips the survey (nothing reachable moved) and journals it.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | The SVG + DOT-input snapshot (D4); capture the base | orchestrator or `typescript-pro` | `plans/svek-driver-core/measurements/svek-snapshot.mts` | T0 | [x] |
| T2 | Method-by-method survey of the layer against the port | orchestrator | `plans/svek-driver-core/survey.md` | T0 | [x] |

T1 and T2 share no file, but run them one after the other (one writer at a time). T2's output is read by every task
in batch 2.

Close: README gates; journal the snapshot's input counts per engine and kind.
