# T15: phantom groups and uids from the core diagram

**Context.** `renderer-uid.ts` guesses the phantoms' uids from the highest parse-time uid (D8). The issue asks to check
one tick it cannot see: the magma links of `checkFinalError`.

**Upstream (pin):** `descdiagram/DescriptionDiagram.java:90-98`; `net/atmp/CucaDiagram.java:325-337, 464, 710-740`;
`plasma/Plasma.java:57-67`.

**Writes:** `src/diagrams/description/renderer-uid.ts` (`assignPhantomUids`, `collectPhantoms`), `namespace-groups.ts`
(`buildNamespaceGroups`), `description-svek-read.ts`; `tests/architecture/cuca-model-description.test.ts` (the `Plasma`
exemption). `renderer-uid.ts` has class and state importers: only the phantom half goes.

**Read:** `tests/unit/description/phantom-group-uid.test.ts`; `tests/unit/class/renderer-uid*.test.ts`.

## Steps

1. Author the probe first: `set separator .`, two loose root leaves (so a magma link exists) and one `a.b.c` leaf.
   Render its oracle, and journal the phantoms' uids against ours on the base.
2. Read every group uid from its core `Entity`, phantoms included. Delete the emulation.
3. Remove the exemption, and the pin row `renderer-uid.ts Plasma`.

## Acceptance
- Given the probe, then every `ent` id equals the jar's.
- Given `phantom-group-uid.test.ts`, then its expected ids hold, read from the core groups.
- Given class and state, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
