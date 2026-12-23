# T16: the ELK path reads the core model

**Context (D6).** `class-elk-layout.ts` and `class-elk-adapter.ts` are the last readers of the files that retire.

**Upstream (pin):** `elk/CucaDiagramFileMakerElk.java` (`printAllSubgroups`, `printEntities`, `manageAllEdges`,
`getUnpackagedEntities`).

**Writes:** `src/diagrams/class/{class-elk-adapter,class-elk-layout,class-elk-text,renderer-elk}.ts`. Retire
`class-dot-clusters`, `class-dot-edges`, `class-magma`, `class-shield-helpers`, `class-geo-builders*` leftovers and
`ast.rankdir`'s last readers. `class-arrow-grammar.ts` and `class-relationship-ast.ts` keep their parser code: move what
cites `SvekEdge` to the core call it copies.

**Read:** `src/core/elk/{ElkDiagramAdapter,CucaDiagramFileMakerElk}.ts`;
`src/diagrams/description/description-elk-adapter.ts` (the version after dsd T16);
`grep -rln "layout elk" tests/fixtures` (81 files, every engine) for the fixtures.

## Steps

1. Answer each `ElkDiagramAdapter` method from the core `Entity` and `Link`. Sizes come from `classLeafImageOf`.
2. The magma links are in the core diagram already, so the adapter stops adding them.
3. Check every ELK fixture against its base SVG first, and against its oracle where it moves.

## Acceptance
- Given every class ELK fixture, then its SVG equals the base's, or moves to the jar's.
- Given `grep -rn "layoutGraph" src/diagrams/class`, then it finds nothing.
- Given the retirements, then `STEP_COUNTS.class` is empty.

Observability: N/A. Rollback: Reversible.
