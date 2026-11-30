# Batch 5: transitions (#292), retire the cascade

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T9](T9-transitions.md) | Transitions and their labels read the state arrow style (#292) | typescript-pro | `state-link-style.ts`, `state-renderer-transitions.ts`, `state-label-style.ts`, `state-transition-label-node.ts`, `state-dot-graph.ts` | batch 4 | [x] |
| [T10](T10-retire-cascade.md) | Delete the state cascade writers; fitness test | typescript-pro | `src/core/style-cascade-state.ts`, `style-map-theme.ts`, skinparam/scope writers, `state-geo-types.ts`, `tests/architecture/state-style-queries.test.ts` | T9 | [x] |

## Batch close

Task contract "Batch close", with the survey. Every DOT-parity gate must stay EQUAL (label sizes reach the graph).
