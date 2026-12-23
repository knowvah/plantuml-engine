# Batch 1: snapshot, survey

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-snapshot.md) | Capture the five-engine snapshot, object goldens included; prove `jar-ward.mts` on class rows | orchestrator | `plans/svek-driver-core/measurements/svek-snapshot.mts` | T0 | [x] |
| [T2](T2-survey.md) | Method survey: each class function → upstream method → core home or retirement | orchestrator | `plans/class-svek-driver/survey.md` | T1 | [x] |

Close: the task contract's batch close. No reachable `src/` code moves, so skip the survey run and journal that.
