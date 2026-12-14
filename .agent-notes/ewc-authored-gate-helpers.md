## Observation: 20 authored gates carry their own `rowsOnDisk`
- **Context**: ewc T1 and its review, extracting `tests/helpers/authored-render.ts` from `unresolved-colour.authored.test.ts`.
- **Finding**: `rowsOnDisk`, `readJarSvg`, `renderRow`, `measureRow` and `renderObserved` are shared there, but only `activity-branch-colour` and `unresolved-colour` import them. `grep -rln 'function rowsOnDisk' tests/oracle` lists the 20 gates with a local copy. A gate whose rows are all at 0 diffs has `describeAuthoredRows` (`tests/helpers/authored-rows.ts`) instead.
- **Impact**: a new authored gate should import the helper. Moving the 20 over is a separate test-only cleanup: compare each local copy first, since some read other file sets or options.
- **Confidence**: High
