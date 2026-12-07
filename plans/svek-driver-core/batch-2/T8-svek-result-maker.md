# T8: `SvekResult`, the makers, `GroupMakerActivity`, `CucaDiagramSimplifierActivity`

**Upstream:** `svek/SvekResult.java` (152), `svek/CucaDiagramFileMaker.java` (71), `svek/CucaDiagramFileMakerSvek.java`
(116), `svek/GroupMakerActivity.java` (156), `dot/CucaDiagramSimplifierActivity.java` (70).

**Writes:** `src/core/svek/SvekResult.ts` (class beside the constants), `src/core/svek/{CucaDiagramFileMaker,
CucaDiagramFileMakerSvek,GroupMakerActivity}.ts`, `src/core/dot/CucaDiagramSimplifierActivity.ts`; tests one per class.

## Steps

1. `SvekResult` (`:59-152`): constructor over `DotData` and `DotStringFactory` (`:64-67`), `drawU` (`:69-102`, the draw order), `computeKal` (`:103-108`),
   `calculateDimension` with its one-time `DotStringFactory#moveDelta(6 - minX, 6 - minY)` (`:128-135`) and `delta(15, 15)`, `getBackcolor`,
   `getShapeType`, `getShield`, `isHidden`, `getOverscanX` (`:117-152`). Merge `activity-legacy/renderer-svek-result.ts` and
   `cheneer/renderer-svek-result.ts`; their "port-only: one translate" note departs from upstream's in-place
   `moveDelta`; mirror the mutation (CLAUDE.md, Translation) and keep the snapshot clean.
2. `CucaDiagramFileMaker` (bibliotekon, cluster manager) and `CucaDiagramFileMakerSvek#getTextBlock`: the simplifier
   dispatch (D5; `STATE` throws `unported:`), `DotStringFactory`, `DotData`, `GraphvizImageBuilder`, `buildImage`;
   `getOrderedLinks`/`addLinkNew` (`:90-114`, today `activity-legacy-links.ts` = `cheneer-links.ts`).
3. `GroupMakerActivity` and `CucaDiagramSimplifierActivity` move from `src/diagrams/activity-legacy/` to core, typed on
   core `CucaDiagram` (D5). The engine files are deleted in T9a, not here; until then the engine keeps calling its own,
   and core holds the moved copy with its tests. If two live copies trip the fork test, delete the engine's in this task
   and point its callers at core, journaling it.

## Acceptance

- Given links `a->b`, `c->d`, `a->b` in source order, then `getOrderedLinks` returns `a->b, a->b, c->d`
  (`addLinkNew`, `CucaDiagramFileMakerSvek.java:98-114`).
- Given a legacy activity golden with an autarkic partition, when the core maker runs, then the nested pass builds its
  own `Bibliotekon` and `DotStringFactory`, and both `DotInputGraph`s equal the snapshot's `dots`.
- Given a `SvekResult` over a solved golden, then `calculateDimension` equals the engine's `svekDimension` result and a
  second call does not shift again.
- Given a `STATE` diagram, then `getTextBlock` throws `unported: CucaDiagramSimplifierState`.

Observability: N/A. Rollback: Reversible.
