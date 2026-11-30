# Batch 1: AbstractEntityDiagram, DescriptionDiagram, snapshot harness

Nothing in this batch is reachable from `parseDescription`. T1 touches state and cheneer (a reparent that deletes a
copy); its close runs their suites and the DOT-parity gates instead of the survey (task contract).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-abstract-entity-diagram.md) | Port `AbstractEntityDiagram` into core; reparent state and cheneer | typescript-pro | `src/core/classdiagram/AbstractEntityDiagram.ts` + test, `StateDiagram.ts`, `ChenEerDiagram.ts` | T0 | [x] |
| [T2](T2-description-diagram.md) | Port `DescriptionDiagram.java` and its factory; the symbol-style skin param | typescript-pro | `src/diagrams/description/DescriptionDiagram.ts`, `tests/unit/description/DescriptionDiagram.test.ts` | T1 | [x] |
| [T3](T3-ast-snapshot.md) | AST snapshot script with the derived visibility section; capture the base | orchestrator | `plans/cuca-model-description/measurements/ast-snapshot.mts` | T0 | [x] |

Run them one after the other (one writer at a time). T3 captures before batch 2 starts.

## Interface contracts (consumed by batch 2)

```ts
// src/core/classdiagram/AbstractEntityDiagram.ts
export abstract class AbstractEntityDiagram extends CucaDiagram {
  protected override getDotStrings(): readonly string[];   // AbstractEntityDiagram.java:60-71
  getDescription(): DiagramDescription | string;            // :72-83 (use core's DiagramDescription if ported)
  protected packSomePackage(): void;                        // :85-107
}

// src/diagrams/description/DescriptionDiagram.ts
export class DescriptionDiagram extends AbstractEntityDiagram {
  constructor(source: UmlSource, previous: Previous | undefined, preprocessing: PreprocessingArtifact,
              skinParam: ISkinParam & SkinParamSymbolStyles & { packageStyle(): PackageStyle });
  override cleanId(id: string | undefined): string | undefined;  // DescriptionDiagram.java:56-67
  makeDiagramReady(): void;                                       // :80-89, isUsecase :69-79
  checkFinalError(): string | undefined;                          // :90-98
}
export function createDescriptionDiagram(source: UmlSource, preprocessing: PreprocessingArtifact,
                                         previous?: Previous, dispatch?: StyleDispatch): DescriptionDiagram;
```

Use the core types' real names and import paths; the block above names the shape, not the file each type lives in.

## Batch close

Task contract "Batch close", without the survey. Journal the T3 capture's input counts per cache directory.
