# T15: delete the class cascades

**Read first:** every importer of the nine files (`grep -rln "style-cascade-class\|style-cascade-visibility-icon\|style-map-theme" src
tests scripts`); `build-theme.ts:20,321`; `skin-loader.ts:10-14`; `.agent-notes/ssq-T10.md` (deleting state's cascade
changed caller-theme rows, because skinparam and the cascade wrote the same field).

**Do:**
1. Delete `style-cascade-class.ts`, `-arrow-font`, `-font`, `-generic`, `-line`, `-snames`, `-state-leaf` and
   `style-cascade-visibility-icon.ts`, one commit per green step if the snapshot moves.
2. Keep D3's shared writers in modules named for what they write (for example `style-map-round-corner.ts`,
   `style-map-arrow-font.ts`, `style-map-note.ts`). `style-map-theme.ts` keeps only what other engines read.
3. Remove `computeClassTagCascadeGenerations`, `withClassShadowing` and `object-skin-default.ts` once nothing reads them,
   and the class entries of `skinparam-supersedes-cascade.ts`.
4. `skin <name>` still layers over `plantuml.skin` for the flat theme. If a class value outside the caller tier still
   comes from there, move that reader. Other engines' use of the layered theme is not this mission's.
5. The class theme fields stay declared (D4). Tests that assert a deleted helper are rewritten against the query.

## Acceptance
- Given the T15 tree, then none of the deleted files exists and nothing imports them.
- Given a snapshot captured just before T15, then all five modes print 0, for class and for state.
- Given `npm run build`, then each `dist/*.d.ts` is byte-identical to `/tmp/csq-base-dts/`.

Observability: N/A. Rollback: Reversible (revert the commit).
