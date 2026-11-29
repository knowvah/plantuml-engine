# T11: retire the copies, add the fitness test

**Writes:** whatever is dead in `src/diagrams/description/` after T10, `tests/architecture/cuca-model-description.test.ts`.

## Steps

1. Find dead exports in the parser files (`parse-state.ts`, `parse-state-notes.ts`, `parse-helpers.ts`,
   `namespace-groups.ts`, `element-grammar.ts`, `command-table-helpers.ts`, `link-grammar-endpoints.ts`): grep each for
   references in `src/` and `tests/` before you delete it ("looks unused" is not "is unused"). Keep
   `parse-helpers.ts#extractNodeStereotype` and the string helpers class imports (`class-multiline-element.ts:38`,
   `class-declaration-parser.ts:21`). Delete files that are empty after that.
2. Write `tests/architecture/cuca-model-description.test.ts` (model: `tests/architecture/cuca-model-state.test.ts`):
   - no entry in `cuca-fork-pin.json` under `src/diagrams/description/` names `CucaDiagram`, `Entity`, `Link`, `Quark`,
     `HideOrShow`, `Plasma` or `EntityFactory`, except entries T10 exempted with an issue number;
   - no file under `src/diagrams/description/` exports `emitNode`, `ensureEndpoint`, `effectiveHiddenIds`,
     `effectiveRemovedIds`, `resolveStillUnknown` or `countQuarksByName`, and `ParseState` has no `nodesById`,
     `qualifiedNodesById`, `parentArrayById`, `containerStack` or `uidCounter` field (assert on the names).
   Run it red first against the base pin and base tree names, then green.
3. `npm run catalog`; journal the modules that left and joined the catalog.

## Acceptance

- Given the final tree, then the fitness test passes and fails on a pin that re-adds any one of the base's 9 entries.
- Given `docs/catalog.md`, then it lists `DescriptionDiagram.ts`, `description-ast-from-diagram.ts` and
  `src/core/classdiagram/AbstractEntityDiagram.ts`, and no deleted module.

Observability: N/A. Rollback: Reversible.
