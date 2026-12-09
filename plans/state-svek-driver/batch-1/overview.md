# Batch 1: snapshot capture, jar-ward tool, survey

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T1 | Capture the five-engine snapshot; write the jar-ward check | orchestrator | `plans/state-svek-driver/measurements/jar-ward.mts` | T0 | [x] |
| T2 | Method survey: state pipeline → upstream method → core home; leaf seam table; seam coverage | orchestrator | `plans/state-svek-driver/survey.md` | T1 | [x] |

Close: the task contract's batch close. No reachable `src/` code moves, so skip the survey and journal that.
