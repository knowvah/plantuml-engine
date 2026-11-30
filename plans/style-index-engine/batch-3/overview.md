# Batch 3: every caller onto `StyleQuery`, then delete the old engine

The four caller tasks share one recipe ([T9](T9-callers-core-svek.md) states it); each owns a disjoint set of
directories. Run them serially. Each lists its files with a command at its start, because the count moves as earlier
tasks land:

```sh
grep -rlE "StyleSignatureBasic|getSignature\(\)|StyleSignature\b" <dirs> --include=*.ts
```

| ID | Description | Agent | Writes (directories) | Depends On | Done |
|---|---|---|---|---|---|
| [T9](T9-callers-core-svek.md) | core sub-packages | typescript-pro | `src/core/{svek,abel,decoration,descdiagram,elk,klimt,annotations,skin,cucadiagram}/**` | T8 | [x] |
| [T10](T10-callers-core-flat.md) | flat `src/core/*.ts` (theme, style-map, style-cascade, skinparam, activity-*-style, *-facts) | typescript-pro | `src/core/*.ts` | T9 | [x] |
| [T11](T11-callers-small-engines.md) | the small engines | typescript-pro | `src/diagrams/{gantt,timing,wbs,mindmap,chart,packetdiag,nwdiag,board,wire,files,json,git,salt,ebnf,regex,help,flow,crash,bpm}/**` | T10 | [x] |
| [T12](T12-callers-cuca-sequence-activity.md) | class, description, state, sequence, activity, activity-legacy, cheneer | typescript-pro | `src/diagrams/{class,description,state,sequence,activity,activity-legacy,cheneer}/**` | T11 | [x] |
| [T13](T13-delete-old-engine.md) | Tests onto the new engine; delete the old engine; the fitness test | orchestrator | `tests/**`, `src/core/style/` deletions, `tests/architecture/style-engine.test.ts` | T12 | [x] |

Every caller task leaves behaviour unchanged: after it, the survey must show no row moved (the adapter and the direct
query are the same lookup). A row that moves inside T9-T12 is a translation bug, not a finding. The batch close runs
the survey once; run it inside a task only when you suspect a move.

## Batch close

Task contract "Batch close", with the survey.
