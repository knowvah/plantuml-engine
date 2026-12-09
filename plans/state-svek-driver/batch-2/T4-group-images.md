# T4: `InnerStateAutonom` and `ConcurrentStates`

**Upstream:** `svek/InnerStateAutonom.java` (215, whole), `svek/ConcurrentStates.java` (165, whole, with its
`Separator`).

**Writes:** `src/core/svek/InnerStateAutonom.ts`, `src/core/svek/ConcurrentStates.ts` (siblings if the hook needs
them); `tests/unit/core/svek/{InnerStateAutonom,ConcurrentStates}.test.ts`.

## Steps

1. Port both whole: constructor style reads through core `EntityImageStateCommon` (`getStyleStateName`,
   `getStyleState`, `getStyleStateDescription`), `calculateDimensionSlow`, `getSpaceYforURL`, `drawU`, `getShapeType`,
   `getShield`, `getOverscanX`, `isHidden`, `getBackcolor`. Where `drawU` reaches a primitive core lacks, port it.
   Throw `unported:` only for a class core does not hold, with its issue.
2. The child `im` is any `IEntityImage`: a core `SvekResult` (D4's `minMaxOf` answers its dimension) or a nested
   `ConcurrentStates`.
3. State's copies (`state-composite-sizing.ts#measureAutonomWrapper`, the concurrent stacking) are the expected
   values: for every composite in the snapshot inputs, the core dimension must equal the copy's. Feed the copy's child
   size as `im`'s dimension.

## Acceptance
- Given each autonom composite in the state goldens, with its child image's dimension taken from today's pass, then
  `InnerStateAutonom#calculateDimension` equals `measureAutonomWrapper`'s width and height.
- Given a `--` and a `||` concurrent state, then `ConcurrentStates#calculateDimension` equals today's stacking, and
  `drawU` draws the separator at the position `Separator#drawSeparator` gives.
- Given a composite with a URL, then `getSpaceYforURL` shifts the child as `InnerStateAutonom.java` does (direct
  test).

Observability: N/A. Rollback: Reversible.
