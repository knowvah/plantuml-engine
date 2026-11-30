## Observation: skinparam roundCorner and the <style> cascade both wrote stateRoundCorner
- **Context**: ssq T10 retired `src/core/style-cascade-state.ts`.
- **Finding**: `skinparam roundCorner` writes `theme.colors.graph.stateRoundCorner` (`skinparam-theme-builder.ts:123`)
  and the state style cascade overwrote it when a style declared a corner. Deleting the cascade made the skinparam
  value the caller-tier value on 8 mode-5 snapshot rows (`skin rose` fixtures, `nimana-36`, `sonyxperiadev`); the
  surviving leaf cascade (`style-cascade-class-state-leaf.ts`) keeps writing it for the class engine's state leaves.
- **Impact**: Retiring that file needs class (#308) on per-element queries first; the field question is filed by T11.
- **Confidence**: High
