# T11: the fitness test and the clean-up

**Context.** The bug came from copying. A test must stop the next copy.

**Writes:** `tests/architecture/skin-param.test.ts` (new); doc comments in `src/core/skin/SkinParamFresh.ts`,
`src/core/svek/svek-skin-param.ts`, `src/diagrams/description/description-skin-param.ts`,
`src/diagrams/sequence/sequence-skin-param.ts`, `src/diagrams/activity/activity-creole-sheet.ts`, and any other that names a
deleted file; `docs/catalog.md`; `tests/architecture/cuca-fork-pin.json`.

**Read:** `tests/architecture/svek-driver.test.ts` (how a fitness test reads the source here);
`.agent-notes/` files that name a deleted file: mark those lines superseded.

**The test's rules**
1. Only `src/core/klimt/creole/lazy-atom-ops.ts` declares `lazyAtomOps`.
2. Under `src/diagrams/`, no class named `SkinParam`, and no class that implements `ISkinParamWithSimple` without extending
   the core class. If json, sequence or another engine out of scope (D9) trips it, list that file by name with its reason.

## Acceptance
- Given a scratch copy of `lazyAtomOps` in an engine, when the test runs, then it fails and names the file. Given a scratch
  `class SkinParam` under `src/diagrams/`, the same. Remove both.
- Given the tree, when it is searched for the 14 deleted `*-skin-param` names, then only plans, notes and memory name them.
- Given `npm run catalog` and the fork pin script, then neither leaves a diff after the commit, and the pin only lost rows.

Observability: N/A. Rollback: Reversible.
