# Batch 4: hide/remove (#273), #272

Run in order. T9 is a diagnosis task: its write-set is wherever the mechanism turns out to be.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T8](T8-hide-remove.md) | `hide`/`show`/`remove`/`restore`/`hide stereotype` through core; flags from `isHidden`/`isRemoved`; #273 | typescript-pro | `command-table-directives.ts`, `element-grammar.ts`, `layout.ts`, `layout-dot-tree.ts`, `description-elk-adapter.ts`, `layout-helpers-types.ts`, `description-ast-from-diagram.ts`, the snapshot's `derivedVisibility` | T7 | [x] |
| [T9](T9-member-272.md) | Member #272: a hidden entity's `entity X` comment | orchestrator | traced (planning points at `renderer-draw-sequence.ts:193`) | T8 | [x] |

All paths are under `src/diagrams/description/` unless they say otherwise.

## Interface contracts

```ts
// ast.ts: the answers the projection now carries (mirror the field names the geometry already uses)
interface DescriptiveNode { /* … */ hidden?: true; removed?: true }
interface DescriptiveLink { /* … */ hidden?: true; removed?: true }
```

## Batch close

Task contract "Batch close", with the survey. Journal #272's and #273's rows (diffs, comments), the AST snapshot total
and the description fork count.
