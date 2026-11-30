# T10: retire the copies, add the fitness test

**Writes:** whatever is dead in `src/diagrams/state/` after T9, `tests/architecture/cuca-model-state.test.ts`.

## Steps

1. Find dead exports in the parser files (`state-parse-state.ts`, `state-parse-resolve.ts`, `state-parse-helpers.ts`,
   `state-pseudokind.ts`, `state-link-add.ts`, `state-directives.ts`): grep each for references in `src/` and `tests/`
   before you delete it ("looks unused" is not "is unused"). Delete files that are empty after that.
2. Write `tests/architecture/cuca-model-state.test.ts`:
   - no entry in `tests/architecture/cuca-fork-pin.json` under `src/diagrams/state/` names `CucaDiagram`, `Entity`,
     `Link`, `Quark`, `HideOrShow`, `Plasma` or `EntityFactory`;
   - no file under `src/diagrams/state/` declares its own scope stack or by-name index: it does not export `makeScope`,
     `resolveOrCreateDottedPath`, `globalByName` or `markHidden` (assert on the names, so a later reintroduction fails).
   Run it red first by pointing it at the base pin (the planning pin has 19 such entries), then green.
3. Run `npm run catalog`; journal the modules that left the catalog.

## Acceptance

- Given the final tree, then `tests/architecture/cuca-model-state.test.ts` passes and fails on a pin that re-adds any
  one of the base's 19 state entries.
- Given `docs/catalog.md`, then it lists `StateDiagram.ts` and `state-ast-from-diagram.ts`, and no deleted module.

Observability: N/A. Rollback: Reversible.
