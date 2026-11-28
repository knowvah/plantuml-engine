# T9: layout helpers call the core `Entity`

**Upstream:** `abel/Entity.java` — `isAutarkic` (`:691-708`), `getEntityPosition` (`:327-347`), `leafs`/`groups`
(`:610-657`), `overrideImage` (`:395-405`), and every other line the files below cite (`grep -n "Entity.java"`).

**Replaces:** the recomputations in `state-composite-classify.ts`, `state-composite-detect.ts`,
`state-composite-description-block.ts`, `state-entity-position.ts`, and the `Entity`/`CucaDiagram` copies left in
`ast.ts` (`cpt1`, `cpt2`, `eventuallyBuildPhantomGroups`, `isAutarkic`, `Entity.java:171`, `:395-405`).

## Steps

1. For each cited `Entity` method, read the Java and the core port, then replace the helper's computation with a call on
   `state.entity`. Where layout builds a `State` without an entity (a synthetic node), find who builds it and whether
   upstream has an entity there; journal each such case.
2. Where a helper does state-only work around the copied part (geometry, DOT attributes), keep that part and cite the
   upstream method it now calls.
3. Regenerate the fork pin: every `Entity` and `CucaDiagram` fork in `src/diagrams/state` should be gone. If one
   remains, name it in the journal with the reason and fix it before T10.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given the survey at batch close, then 0 conformant rows are lost and every DOT-parity gate is EQUAL.
- Given a composite with an inner `[*]` and an entry point (`<<entryPoint>>`), then `isAutarkic` comes from core and the
  composite is classified as in the T2-era output.

Observability: N/A. Rollback: Reversible.
