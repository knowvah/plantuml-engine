# T5: `CucaDiagramSimplifierState`, `GroupMakerState`, and the maker's `STATE` arm

**Upstream:** `dot/CucaDiagramSimplifierState.java:53-108`, `svek/GroupMakerState.java:56-173`,
`CucaDiagramFileMakerSvek.java:59-88`, `abel/Entity.java:400-411` (`overrideImage`), `:690-715` (`isAutarkic`).

**Writes:**
- `src/core/dot/CucaDiagramSimplifierState.ts`, `src/core/svek/GroupMakerState.ts` (with `InnerGroupHierarchy`).
- `src/core/svek/CucaDiagramFileMakerSvek.ts` (the `STATE` arm calls the simplifier).
- `src/core/svek/GraphvizImageBuilder.ts` (`printEntityInternal` accepts `InnerStateAutonom` and `ConcurrentStates`
  overrides).
- `tests/unit/core/dot/CucaDiagramSimplifierState.test.ts`, `tests/unit/core/svek/GroupMakerState.test.ts`.

## Steps

1. Mirror `GroupMakerActivity.ts` (step 1's port) for the frame: one `Bibliotekon`, `ClusterManager` and
   `DotStringFactory` per group pass. `getPureInnerLinks` is `EntityUtils.isPureInnerLink12`. The diagram's
   `getDotStringSkek()` is not passed (`buildImage(stringBounder, null, new String[0], false)`).
2. `getImage`'s four arms:
   - an empty group gives `EntityImageState`;
   - `CONCURRENT_STATE` gives the bare builder image;
   - `STATE` with concurrent children gives `ConcurrentStates` wrapped in `InnerStateAutonom`;
   - otherwise `InnerStateAutonom`.
   Any other group type throws `UnsupportedOperationException`.
3. The simplifier walks `getOrdered` (deepest first, reversed per level) and loops until no autarkic group remains.
   `overrideImage` mutates the leaf type to `STATE_CONCURRENT` or `STATE`, and removes the pure inner links.
4. The seams (D2, D4) pass through to every nested builder.

## Acceptance
- Given `state A { state B { [*] --> C } }`, when the simplifier runs, then `B` is overridden first, then `A`, each
  with an `InnerStateAutonom`, and the pure inner links of each are removed from `diagram.getLinks()`.
- Given each autonom-composite state golden, when `GroupMakerState` builds a group's pass, then its `DotInputGraph`
  equals the golden's matching `svek-N.dot` (`parseSvekDot` + `compareStructural`, as the DOT-parity test does). The
  goldens are pinned in firing order, so N is the group's position in `getOrdered`.
- Given a concurrent composite, then the region builders pass `filter(group.leafs())`, and `InnerGroupHierarchy`
  omits `CONCURRENT_STATE` children.

Observability: N/A. Rollback: Reversible.
