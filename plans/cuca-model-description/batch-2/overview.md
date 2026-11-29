# Batch 2: identity and hierarchy through the diagram

From here every task keeps the AST snapshot clean (README gates). Run the two tasks in order; if T4a alone would need
glue T4b deletes (as cms T3a-c did, journal 8), land them as one commit and journal it.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T4a](T4a-leaves.md) | Leaves, names, `cleanId` and the creation counter through `DescriptionDiagram`; the projection | typescript-pro | `parse-state.ts`, `parser.ts`, `command-create-element-full.ts`, `element-grammar-nosymbol.ts`, `command-table-shorthand.ts`, `command-table-helpers.ts`, `namespace-groups.ts`, `ast.ts`, `description-ast-from-diagram.ts` (new) | T1-T3 | [x] |
| [T4b](T4b-groups.md) | Groups, `}`, `together`, `set separator`, phantom groups, `newpage`, `packSomePackage` | typescript-pro | `command-table-containers.ts`, `command-archimate.ts`, `together.ts`, `namespace-pack.ts` (delete), `command-table-directives.ts`, `parse-state.ts`, `description-ast-from-diagram.ts` | T4a | [x] |

All paths are under `src/diagrams/description/` unless they say otherwise.

## Interface contracts

```ts
// ast.ts: the projection's back-pointers (D4). Optional so hand-built test ASTs still type-check.
interface DescriptiveNode { /* … */ entity?: Entity }
interface DescriptiveLink { /* … */ link?: Link }          // from T5

// description-ast-from-diagram.ts
export function descriptionAstFromDiagram(diagram: DescriptionDiagram, base: DescriptionDiagramAST):
  DescriptionDiagramAST;
// `base` carries what the diagram does not model yet (annotations, sprites, scale, notes until T7, links until T5);
// each later task moves one more field from `base` onto the diagram.

// parse-state.ts
interface ParseState { diagram: DescriptionDiagram; /* the stack and indexes shrink task by task, gone after T4b */ }
```

## Batch close

Task contract "Batch close", with the survey. Journal the AST snapshot total and the description fork count.
