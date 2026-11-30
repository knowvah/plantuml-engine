# Batch 1: StateDiagram, snapshot harness

Nothing in this batch is reachable from `parseState`. Its close skips the survey (task contract).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-state-diagram.md) | Port `StateDiagram.java`; confirm core covers every method state reaches (step 1) | typescript-pro | `src/diagrams/state/StateDiagram.ts`, `tests/unit/state/StateDiagram.test.ts`, core files if a method is missing | T0 | [x] |
| [T2](T2-ast-snapshot.md) | AST snapshot script; capture the base | orchestrator | `plans/cuca-model-state/measurements/ast-snapshot.mts` | T0 | [x] |

T1 and T2 share no file, but run them one after the other (one writer at a time). T2 captures before batch 2 starts.

## Interface contracts (consumed by batch 2)

```ts
// src/diagrams/state/StateDiagram.ts
export class StateDiagram extends CucaDiagram {
  constructor(source: UmlSource, previous: Previous | undefined, preprocessing: PreprocessingArtifact,
              skinParam: ISkinParam);                         // StateDiagram.java:60-63, separator "."
  getRequiredPass(): ReadonlySet<ParserPass>;                // ONE, TWO, THREE
  checkConcurrentStateOk(code: Quark<Entity>): boolean;
  getStart(location: LineLocation | undefined): Entity;      // "*start*" or "*start*" + group name
  getEnd(location: LineLocation | undefined): Entity;
  getHistorical(location: LineLocation | undefined, idShort?: string): Entity;   // both overloads
  getDeepHistory(location: LineLocation | undefined, idShort?: string): Entity;
  concurrentState(location: LineLocation | undefined, direction: string, currentPass: ParserPass): boolean;
  override endGroup(): boolean;                               // closes a CONCURRENT_STATE first
  setHideEmptyDescription(v: boolean): void;  isHideEmptyDescriptionForState(): boolean;
  checkFinalError(): string | undefined;
  ensureParentState(location: LineLocation | undefined, current: Quark<Entity>): void;
}
```

Use the core types' real names and import paths (`LineLocation`, `ParserPass`, `Previous`); the block above names the
shape, not the file each type lives in.

## Batch close

Task contract "Batch close", without the survey. Journal the T2 capture's input count.
