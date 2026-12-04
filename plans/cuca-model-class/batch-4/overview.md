# Batch 4: hide/show/remove and every portion form through core (member #277)

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T8](T8-hide-remove.md) | `hideOrShow2`, `removeOrRestore`, `hideOrShow(gender, portion)`, visibility modifiers through core; layout reads core answers | typescript-pro or orchestrator | README file table, row T8 | T7 | [x] |
| [T9](T9-member-277.md) | #277: a member tip follows its own hide fold and is drawn hidden | orchestrator | README file table, row T9 | T8 | [x] |

## Interface contracts (consumed by batch 5)

```ts
// src/diagrams/class/class-visibility.ts (cmde description-visibility.ts precedent)
export function hiddenClassIds(ast: ClassDiagramAST): ReadonlySet<string>;   // Entity#isHidden through back-pointers
export function removedClassIds(ast: ClassDiagramAST): ReadonlySet<string>;  // CucaDiagram#isRemoved
export function isRelationshipRemoved(rel: Relationship): boolean;           // Link#isRemoved / stereotype removal
export function portionShown(c: Classifier, portion: EntityPortion): boolean; // CucaDiagram#showPortion
// A record without an entity (hand-built test AST): tests wrap it with tests/helpers/class-model.ts#withClassModel.
```

If the answers are read through the entity rather than written onto the projection (cmde journal 26 precedent, which
kept the AST field-identical), journal that deviation from this contract.

## Batch close

Task contract "Batch close", with the survey. Also `measure.mts` over `tests/fixtures/hidden-note-host`: every class
row unchanged except #277's two.
