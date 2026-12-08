## Observation: `remove *` on a state diagram draws 0x0, the jar 21x21
- **Context**: ssd T10c, replacing a hand-built layout test of the retired flat pipeline.
- **Finding**: `@startuml / state A / state B / A --> B / remove * / @enduml`: the jar (pin b066ee08c31, `scripts/oracle-render.sh`) draws a 21x21 document; the port draws 0x0, because `layoutState` (`src/diagrams/state/layout.ts`) returns `{totalWidth: 0, totalHeight: 0}` when no state and no transition survive `filterRemovedEntities`. Upstream still runs the svek pass: `GraphvizImageBuilder` answers `EntityImageSimpleEmpty` / `SvekResult` sized by `LimitFinder`'s empty `MinMax` + `delta(15,15)` + the (0,5,5,0) margin. Pre-existing at d2dbfba4c.
- **Impact**: pinned as `it.fails` in `tests/unit/state/layout.test.ts` ("every entity removed"); flip it to `it` when fixed.
- **Confidence**: High (oracle probe)
