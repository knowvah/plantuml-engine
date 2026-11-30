# Batch 2: identity and hierarchy through the diagram

From here every task keeps the AST snapshot clean (README gates). Run the three tasks in order.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T3a](T3a-leaves-groups.md) | Leaves, groups, names and the creation counter through `StateDiagram`; the projection | typescript-pro | `parser.ts`, `state-parse-state.ts`, `state-parse-resolve.ts`, `state-parse-phantom.ts`, `state-commands-declarations.ts`, `ast.ts`, `state-ast-from-diagram.ts` (new) | T1, T2 | [x] |
| [T3b](T3b-pseudostates.md) | `[*]`, `[H]`, `[H*]`, `X[H]`, sync bars through the diagram's getters | typescript-pro | `state-pseudokind.ts`, `state-parse-resolve.ts`, `state-transitions.ts`, `state-ast-from-diagram.ts` | T3a | [x] |
| [T3c](T3c-concurrent.md) | `--`/`||` regions through `concurrentState`/`endGroup`; `checkConcurrentStateOk` | typescript-pro | `state-parse-state.ts`, `state-parse-helpers.ts`, `state-composite-concurrent.ts`, `state-ast-from-diagram.ts` | T3b | [x] |

All paths are under `src/diagrams/state/` unless they say otherwise.

## Interface contracts

```ts
// ast.ts: the projection's back-pointers (D3). Optional so hand-built test ASTs still type-check.
interface State { /* … */ entity?: Entity }
interface Transition { /* … */ link?: Link }          // from T4

// state-ast-from-diagram.ts
export function stateAstFromDiagram(diagram: StateDiagram, base: StateDiagramAST): StateDiagramAST;
// `base` carries what the diagram does not model yet (annotations, sprites, notes until T8);
// each later task moves one more field from `base` onto the diagram.

// state-parse-state.ts
interface ParseState { diagram: StateDiagram; /* the scope stack shrinks task by task, gone after T3c */ }
```

## Batch close

Task contract "Batch close", with the survey. Journal the AST snapshot total and the state fork count.
