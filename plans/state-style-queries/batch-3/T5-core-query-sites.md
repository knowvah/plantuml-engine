# T5: the query parts of the state images, in core (decisions.md D3, D4)

**Writes:** `src/core/svek/image/EntityImageStateCommon.ts` (create, or move out of `EntityImageState.ts`),
`EntityImagePseudoState.ts`, `EntityImageDeepHistory.ts`, `src/core/svek/Cluster.ts`, the D4 helper beside
`src/core/style-element-scope.ts`, their unit tests.

## Steps

1. Read `EntityImageStateCommon.java` whole, `EntityImagePseudoState.java` whole, `EntityImageDeepHistory.java`,
   `Cluster.java:288-298`, `EntityImageCircleStart.java:56-58`, `EntityImageCircleEnd.java:57-59`,
   `EntityImageBranch.java`, `EntityImageSynchroBar.java`, `EntityImageStateBorder.java`. Note which query each uses.
2. Port the statics and query parts with `@see`. A member the port does not need yet throws `unported:` (the
   `EntityImageState.ts` convention). Check whether `src/core/svek/image/EntityImageCircleStart.ts`,
   `EntityImageCircleEnd.ts`, `EntityImageBranch.ts`, `EntityImageSynchroBar.ts` already expose their query; reuse
   them for T6.
3. The D4 helper: extract the comparison `style-element-scope.ts:404-415` makes (merged value vs the untouched default
   builder's value) so both callers share it; `style-element-scope.ts` must keep its output (the survey proves it).
   Add the caller-theme flag where state can read it without a d.ts change (a module-private symbol key on the theme,
   the `activity-box-style.ts` `BOX_STYLE_OF_KEY` precedent, set by `build-theme.ts` when `options.theme` is set).
   Check `theme.ts`/`theme-dark.ts`: a named theme sets no `state*` graph field (journal it).
4. Unit tests: each query's atoms equal upstream's (`StyleQuery#toString` or the atom list), and the merged style for
   one `<style>` source per query.

## Acceptance

- Given `<style> .history { BackGroundColor gold } </style>`, when T5's pseudostate query for a `[H]` entity merges,
  then `value('BackGroundColor')` is `#FFD700`; for `[H*]`, the deep-history query reaches `.history` only if
  `EntityImageDeepHistory.java:48` says so (assert what the Java says).
- Given `Cluster.getDefaultStyleDefinition('stateDiagram', …)`, then it equals `STATEDIAG_STATE_GROUP`.
- Given the T5 tree, then the snapshot shows 0 differences (nothing in state reads the new code yet) and
  `style-element-scope.ts` callers are unchanged (survey at batch close).

Observability: N/A. Rollback: Reversible.
