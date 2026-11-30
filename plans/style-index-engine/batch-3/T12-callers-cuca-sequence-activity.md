# T12: callers in class, description, state, sequence, activity, activity-legacy, cheneer

**Writes:** the files the batch command lists under `src/diagrams/{class,description,state,sequence,activity,
activity-legacy,cheneer}/` (about 40 at planning).

Recipe: T9. Class, description and state also read the `Theme` (T10); only their direct engine calls move here. Do not
start the per-element query work of steps 2-4: a site where upstream queries per element and the port reads the
theme stays as it is.

## Acceptance
- Given the batch command over T12's directories, then it lists no file, and over all of `src/` it lists only
  `src/core/style/StyleSignatureBasic.ts`, `StyleSignature.ts` and `StyleStorage.ts`.
- Given the README gates, then all pass.

Observability: N/A. Rollback: Reversible.
