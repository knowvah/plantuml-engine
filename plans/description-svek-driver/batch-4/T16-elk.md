# T16: the ELK adapter reads the core model

**Context.** `description-elk-adapter.ts` (588 lines) is the last reader of `layout-classify.ts` and
`layout-dot-tree.ts` (D7). It is over the 500-line limit, so split it in the same commit.

**Upstream (pin):** `elk/CucaDiagramFileMakerElk.java` (`printAllSubgroups`, `printEntities`, `manageAllEdges`,
`getUnpackagedEntities`).

**Writes:** `src/diagrams/description/description-elk-adapter.ts` and a sibling for its split; retire `layout-classify.ts`,
`layout-dot-tree.ts`, `layout-types.ts`, and what is left of `layout-helpers-shape-endpoint.ts`, `layout-leaf-type.ts`
and `layout-helpers-types.ts`' forked parts. `magma.ts` stays while `class-magma.ts` imports it.

**Read:** `src/core/elk/{ElkDiagramAdapter,CucaDiagramFileMakerElk}.ts`;
`src/diagrams/class/class-elk-adapter.ts` and `src/diagrams/cheneer/cheneer-elk-adapter.ts` (adapters over an entity model);
`tests/unit/description/description-elk.test.ts`; `tests/fixtures/description-elk/`.

## Steps

1. Answer each `ElkDiagramAdapter` method from the core `Entity`/`Link`. Sizes come from `descriptionLeafImageOf`.
2. The magma links are already in the core diagram (`applySingleStrategy`), so the adapter stops adding them.
3. Move the two test files that import `layout-classify.ts` (`description-cluster-header*.test.ts`) to the core model.
4. An empty sub-group now comes after its cluster's leaves here too. Check each ELK fixture that has one against its
   oracle.

## Acceptance
- Given every `tests/fixtures/description-elk/` fixture, then its SVG equals the base's, or moves to the jar's.
- Given the retirements, then `STEP_COUNTS.description` is empty.
- Given `grep -rn "layoutGraph" src/diagrams/description`, then it finds nothing.

Observability: N/A. Rollback: Reversible.
