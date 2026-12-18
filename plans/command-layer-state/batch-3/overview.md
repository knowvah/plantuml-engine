# Batch 3: state commands, map leaf

Nothing in this batch is reachable from `parseState`. Its close skips the survey, unless T10 changed how an existing
kind is laid out or drawn.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T7](T7-state-field.md) | `StateRecords`, `CommandCreateState`, `CommandAddField` | typescript-pro | `src/diagrams/state/state-records.ts`, `StateDiagram.ts`, `command/*`, tests | T2 | [x] |
| [T8](T8-groups.md) | `CommandCreatePackageState`, `CommandCreatePackage2`, `CommandEndState`, `CommandConcurrentState` | typescript-pro | `src/diagrams/state/command/*`, tests | T7 | [x] |
| [T9](T9-links.md) | `CommandLinkState`, `CommandLinkStateCommon`, `CommandLinkStateReverse` | typescript-pro | `src/diagrams/state/command/*`, tests | T7 | [x] |
| [T10](T10-map-leaf.md) | Draw a `map` leaf with core `EntityImageMap` | typescript-pro | `src/diagrams/state/{ast,renderer-map,state-sizing,…}.ts`, tests | T5 | [x] |

Run them one after the other (one writer at a time).

## Interface contracts (consumed by T8 to T12)

```ts
// src/diagrams/state/state-records.ts: what layout reads and the entity does not give back (D4)
export interface StateRecords {
  readonly stateOf: Map<Entity, State>;
  readonly transitionOf: Map<Link, Transition>;
  readonly noteOf: Map<Entity, StateNote>;
}
// src/diagrams/state/StateDiagram.ts gains: readonly records: StateRecords   (port-only, retires with #303/#304)

// src/diagrams/state/command/*.ts: every class has a no-argument constructor
export class CommandCreateState extends SingleLineCommand2<StateDiagram> {}   // and the rest, named after the Java

// ast.ts
export type StateKind = /* today's kinds */ | 'map';   // the rows come from State.entity's BodierMap
```

## Batch close

Task contract "Batch close": gates, snapshot compare (0).
