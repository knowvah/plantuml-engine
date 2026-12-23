# T15: uids from the core diagram

**Context (D7).** `renderer-uid.ts` rebuilds the uid sequence from creation order, phantoms and magma links. The core
diagram already ticks it.

**Upstream (pin):** `net/atmp/CucaDiagram.java:240, 325-343, 464, 721-760`;
`classdiagram/ClassDiagram.java:74-89` (`checkFinalError`); `plasma/Plasma.java`.

**Writes:** `src/diagrams/class/renderer-uid.ts` (keep only what formats an id), `class-svek-read.ts`, `renderer.ts`.
Retire `class-creation-order`, and `class-magma` but for ELK.

**Read:** `tests/unit/class/{renderer-uid,renderer-uid-ast-equivalence}.test.ts`; `src/diagrams/state/renderer-uid.ts`
(it cites class's); `src/diagrams/class/class-classifier-ast.ts` (an importer); dsd journal rows 29 and 30; any class
exemption in `tests/architecture/cuca-model-class.test.ts` that this ends.

## Steps

1. Author the probe first: `set separator .`, two loose root classes (so a magma link exists), one `a.b.C` class, one
   note on a link, and a `newpage`. Render its oracle, and journal every uid against ours on the base.
2. Read each `ent` and `lnk` uid from its core `Entity` or `Link`. A page starts its own sequence only if the jar's does.

## Acceptance
- Given the probe, then every `ent` and `lnk` id equals the jar's.
- Given the two `renderer-uid` test files, then their expected ids hold, read from the core model.
- Given the class snapshot, then each changed id is jar-ward, and the other engines show 0 diffs.

Observability: N/A. Rollback: Reversible.
