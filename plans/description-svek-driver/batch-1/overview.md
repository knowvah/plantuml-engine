# Batch 1: snapshot, survey

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-snapshot.md) | Capture the five-engine snapshot; prove `jar-ward.mts` on description rows | orchestrator | `plans/state-svek-driver/measurements/jar-ward.mts` if it needs it | T0 | [x] |
| [T2](T2-survey.md) | Method survey: each description function → upstream method → core home or retirement | orchestrator | `plans/description-svek-driver/survey.md` | T1 | [x] |

Close: the task contract's batch close. No reachable `src/` code moves, so skip the survey run and journal that.
