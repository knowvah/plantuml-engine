# Batch 4: switch, retire, pin

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T11](T11-factory-shadow.md) | `StateDiagramFactory`; parse every input both ways and explain each difference | orchestrator | `src/diagrams/state/StateDiagramFactory.ts`, `plans/command-layer-state/measurements/shadow-compare.mts`, tests | T3-T10 | [x] |
| [T12](T12-switch.md) | `parseState` through the factory; delete the old parser | orchestrator | `src/diagrams/state/parser.ts`, the retired files, their tests | T11 | [x] |
| [T13](T13-fitness.md) | Fork detector covers the command layer; a test keeps state on it | typescript-pro | `tests/helpers/cuca-forks.ts`, `tests/architecture/*` | T12 | [x] |

Run them one after the other.

## Interface contract (T11's output, consumed by T12)

```ts
// src/diagrams/state/StateDiagramFactory.ts
export class StateDiagramFactory extends PSystemCommandFactory<StateDiagram> {}   // StateDiagramFactory.java:69-120
/** The AST layout reads, or the refusal: createEmptyDiagram, createSystem, the projection. */
export function parseStateWithFactory(block: UmlSource, options?: ParseOptions): StateDiagramAST | ParseRefusal;
```

## Batch close

Task contract "Batch close", with the survey, `verdict-diff.mjs <base>` (0 lost in every engine), the listing probe
against `/tmp/clst-listing-base.json` and the census check.
