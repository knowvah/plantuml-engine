# T11: callers in the small engines

**Writes:** the files the batch command lists under `src/diagrams/{gantt,timing,wbs,mindmap,chart,packetdiag,nwdiag,
board,wire,files,json,git,salt,ebnf,regex,help,flow,crash,bpm}/` (about 70 at planning; gantt alone 13), including
each engine's `*-skin-param.ts`.

Recipe: T9. These engines are byte-identical to the jar on most rows; any survey move after this task is a
translation error to fix before the commit. Split the commit by engine group if the diff is unwieldy (one commit per
3-5 engines), all under T11.

## Acceptance
- Given the batch command over T11's directories, then it lists no file.
- Given the README gates, then all pass.

Observability: N/A. Rollback: Reversible.
