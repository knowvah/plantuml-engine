# Batch 2: Stereogroup in the state commands (#243)

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T4](T4-stereogroup.md) | `CommandCreateState`/`CommandCreatePackageState` build a core `Stereogroup` | typescript-pro | `state-commands-declarations.ts`, `state-entity-position.ts`, `state-pseudokind.ts`, tests | batch 1 | [x] |

## Interface contracts (consumed by batches 3-5)

```ts
// After T4, for every state declared with <<…>> groups:
entity.getStereotype()   // Stereogroup#buildStereotype (Stereogroup.java), several labels in source order
entity.getColors()       // the command's colours merged with Stereogroup#getInnerColors (CommandCreateState.java:230)
```

## Batch close

Task contract "Batch close", with the survey.
