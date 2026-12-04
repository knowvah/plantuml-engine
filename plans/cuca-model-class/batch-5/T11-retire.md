# T11: retire the copies; the class fitness test

## Steps

1. Dead-export sweep (`grep -rlw` per export across `src/` and `tests/`) over every class file T4-T10 touched and the
   new `ClassDiagram.ts`, `class-skin-param.ts`, `class-parse-entities.ts`, `class-ast-from-diagram.ts`,
   `class-link-entities.ts`, `class-entity-attributes.ts`, `class-note-entities.ts`, `class-visibility.ts`. Delete what
   nothing reads ("looks unused" is not "is unused"). A helper renamed because it now declares through core gets a
   name the fitness test can forbid (cmde `emitNode` -> `declareNode`).
2. `tests/architecture/cuca-model-class.test.ts`, modelled on `tests/architecture/cuca-model-description.test.ts`:
   - no pinned class fork of the seven classes except the T10 exemptions, each with its issue number;
   - a re-added base entry fails (check all 29 base entries);
   - none of `ensureClassifier`'s retired internals, `resolveReference`, `countByName`, `firstWithName`,
     `eventuallyBuildPhantomGroups`, `computeHiddenIds`, `computeRemovedIds`, `filterRemovedEntities`,
     `normalizeSameConnectionLengths`, `packSomePackage` is exported from `src/diagrams/class/`;
   - `ParseState` declares none of `classifierIndex`, `activeNamespace`, `namespaceStack`, `togetherStack`,
     `togetherEvents`, `creationCounter`, `lastEntity`, `tipGroupsSeen`, `namespaceSeparator`,
     `intermediatePackages`.
   Show it red against the base pin and base `class-parse-state.ts`, green now; journal both.
3. `npm run catalog` (join the new files, leave the deleted ones).

## Acceptance

- Given the base pin and base `class-parse-state.ts`, then every case of the new test fails; given HEAD, all pass.
- Given `docs/catalog.md`, then `npm run catalog` produces no diff.

Observability: N/A. Rollback: Reversible.
