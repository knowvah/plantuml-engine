# Batch 3: links, hide/remove, #274

Run in order. T6 is a diagnosis task: its write-set is whatever the mechanism turns out to be.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T4](T4-links.md) | Transitions as core `Link`s through `addLink`; `getInv`; `checkFinalError` | typescript-pro | `state-link-add.ts`, `state-node-style.ts`, `state-transitions.ts`, `state-composite-pass-edges.ts`, `state-check-final.ts` (delete), `parser.ts`, `StateDiagram.ts`, `state-ast-from-diagram.ts` | T3c | [x] |
| [T5](T5-hide-remove.md) | `hide`/`show`/`remove`/`restore` through `HideOrShow`; flags from `Entity#isHidden`/`isRemoved` | typescript-pro | `state-directives.ts`, `state-hidden.ts`, `state-orphan-label.ts`, `layout.ts`, `state-ast-from-diagram.ts` | T4 | [x] |
| [T6](T6-member-274.md) | Member #274: trace the hidden composite's document size | orchestrator | unknown until traced | T5 | [x] |

All paths are under `src/diagrams/state/` unless they say otherwise.

## Interface contracts

```ts
// StateDiagram.ts (D5): the scope a link was added in, transitional, read only by the projection.
getLinkScope(link: Link): Entity;            // getCurrentGroup() at addLink time

// ast.ts
interface Transition { /* … */ link?: Link }
interface State { /* … */ hidden?: true; removed?: true }   // only if the old AST carried them; mirror its fields
```

## Batch close

Task contract "Batch close", with the survey. Journal #274's outcome, the AST snapshot total and the state fork count.
