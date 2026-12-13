# T7: the degenerate leaf, and phantom groups

**Context.** 148 inputs are one root leaf, which upstream images without graphviz (gap 10, D2). Phantom groups are built
by a method core marks `protected` (D8).

**Upstream (pin):** `svek/GraphvizImageBuilder.java:208-222` (the `USymbolHexagon` exception included);
`svek/EntityImageDegenerated.java`; `net/atmp/CucaDiagram.java:325-337, 462-465`.

**Writes:** `src/core/svek/GraphvizImageBuilder.ts` (`degenerated`), `src/core/cucadiagram/CucaDiagramBase.ts:295` (visibility, or
the smallest accessor), `src/core/svek/svek-driver-seams.ts` (the `LeafImageOf` doc), and tests.

## Steps

1. `degenerated()` asks `leafImageOf` before `createEntityImageBlock`. With no seam nothing changes.
2. Make `eventuallyBuildPhantomGroups` callable by an engine, as `StateDiagram` does with its override
   (`state-ast-from-diagram.ts:191`). If core's own `getTextBlock` prefix (`CucaDiagramBase2.ts:111-118`) can serve
   both engines, use that and drop state's override.

## Acceptance
- Given a diagram with one root leaf and a seam image of 40x50, when `buildImage` runs, then the result is an
  `EntityImageDegenerated` around that image and `layoutGraph` is not called.
- Given a single hexagon leaf, then the normal path runs.
- Given a description diagram with `a.b.c` under `set separator .`, when the phantoms are built, then the groups exist
  with uids after the last link's.
- Given the five engines, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
