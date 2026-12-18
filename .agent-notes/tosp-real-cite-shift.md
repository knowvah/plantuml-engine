# teoz-over-several-push (tosp), 2026-12-17

## Observation: `real/` line cites predate upstream `da5bc43bf00`
- **Context**: correcting the stale `RealMin.java:81-85` cites (tosp T3).
- **Finding**: upstream `da5bc43bf00` ("Remove debug names from Real to cut construction cost") deleted `getName` and the
  debug-name plumbing from ten `real/` classes (`Real`, `RealDelta`, `RealDeltaLive`, `RealImpl`, `RealLine`, `RealMax`,
  `RealMiddle`, `RealMiddle2`, `RealMin`, `RealMoveable`), shifting every later line. tosp re-cited `src/core/real/RealMin.ts`
  and the `RealMin`/`PlayingSpace` cites in `sequence-layout-parallel-disjoint.ts`, `sequence-layout-participant-constraints.ts`
  and `sequence-real-force.ts`. Still stale at the pin `1b659af4e`, for example: `sequence-real-line.ts#RealMiddle2` cites
  `ensureBiggerThan` `:62-64` and `move` `:67-70`, which are `:66-68` and `:71-74`. The port keeps `getName` (the solver's
  `Infinite Loop?` message names the forces), so a port method with no counterpart is expected, not a defect.
- **Impact**: a cleanup PR should re-cite `src/core/real/*.ts` and `src/diagrams/sequence/sequence-real-line.ts` against
  the pin. Comment-only; no behaviour depends on it.
- **Confidence**: High (`git show --stat da5bc43bf00`, line numbers read at the pin).

## Observation: a push on a `RealMiddle2` converges, it does not land
- **Context**: writing exact-number tests for a midpoint anchor (`participant-row-forces.test.ts`).
- **Finding**: `RealMiddle2#move` moves each end by `delta / 2` (`RealMiddle2.java:71-74`), so one `PositiveForce`
  application closes only half of the middle's shortfall. `RealLine#compile` re-applies it until the force's epsilon
  (`PositiveForce.java:91-92`), so the solved ends sit just short of the exact bound (84.99999918 for a bound of 85).
- **Impact**: assert midpoint-driven positions with `closeTo`, not `toEqual`. Hand derivations that move each end once by
  half the shortfall are wrong: each end moves by the full shortfall.
- **Confidence**: High (port solver output; the port's `RealMiddle2`/`PositiveForce` mirror the Java line for line).
